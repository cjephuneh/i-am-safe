import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../types';
import { useCheckInStore } from '../../store';
import { checkInService } from '../../services/api';
import { useAuthStore } from '../../store';
import { getTimeRemaining, getCheckInStatus, calculateNextCheckIn } from '../../utils/helpers';

// Normalize stored value to Date (persist rehydration can leave it as string)
function toLastCheckInDate(value: Date | string | null): Date | null {
  if (value == null) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  const d = new Date(value as string);
  return isNaN(d.getTime()) ? null : d;
}

export default function DashboardScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList, 'Dashboard'>>();
  const user = useAuthStore((state) => state.user);
  const { lastCheckIn, setLastCheckIn, setNextCheckInDue, missedCount, setMissedCount } = useCheckInStore();
  const [checkingIn, setCheckingIn] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState('');
  const [status, setStatus] = useState<'checked_in' | 'due_soon' | 'overdue'>('overdue');
  const [totalCheckIns, setTotalCheckIns] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);

  const lastCheckInDate = toLastCheckInDate(lastCheckIn);

  // Sync last check-in from server on mount so we have one source of truth
  useEffect(() => {
    const syncFromServer = async () => {
      if (!user) return;
      try {
        const { data, error } = await checkInService.getCheckIns(user.id, 1);
        if (error || !data?.length) return;
        const latest = data[0];
        if (latest?.timestamp) {
          const serverDate = new Date(latest.timestamp);
          if (!isNaN(serverDate.getTime())) setLastCheckIn(serverDate);
        }
      } catch (_) {}
    };
    syncFromServer();
  }, [user?.id, setLastCheckIn]);

  // Update countdown timer every second
  useEffect(() => {
    const updateTimer = () => {
      if (lastCheckInDate && user?.check_in_frequency_hours) {
        const nextCheckIn = calculateNextCheckIn(lastCheckInDate, user.check_in_frequency_hours);
        setNextCheckInDue(nextCheckIn);
        setTimeRemaining(getTimeRemaining(nextCheckIn));

        const newStatus = getCheckInStatus(lastCheckInDate, user.check_in_frequency_hours);
        setStatus(newStatus);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [lastCheckInDate, user?.check_in_frequency_hours, setNextCheckInDue]);

  // Load basic stats: total check-ins and simple streak
  useEffect(() => {
    const loadStats = async () => {
      if (!user) return;
      try {
        const { data, error } = await checkInService.getCheckIns(user.id, 60);
        if (error || !data) return;

        setTotalCheckIns(data.length);

        // Very simple streak: consecutive completed check-ins with gaps <= frequencyHours
        let streak = 0;
        let lastTimestamp: Date | null = null;
        const freqHours = user.check_in_frequency_hours || 24;

        data.forEach((checkIn) => {
          if (checkIn.status !== 'completed') return;
          const ts = new Date(checkIn.timestamp);
          if (!lastTimestamp) {
            streak = 1;
            lastTimestamp = ts;
            return;
          }
          const diffMs = Math.abs(lastTimestamp.getTime() - ts.getTime());
          const diffHours = diffMs / (1000 * 60 * 60);
          if (diffHours <= freqHours + 6) {
            streak += 1;
            lastTimestamp = ts;
          }
        });

        setCurrentStreak(streak);
      } catch (err) {
        console.error('Error loading dashboard stats:', err);
      }
    };

    loadStats();
  }, [user]);

  const handleCheckIn = async () => {
    if (!user) return;

    setCheckingIn(true);

    try {
      const { data, error } = await checkInService.createCheckIn(
        user.id,
        'completed',
        undefined // Location can be added here if needed
      );

      if (error) throw error;

      // Update local state
      setLastCheckIn(new Date());
      setMissedCount(0);

      Alert.alert('Success', 'You have successfully checked in! Stay safe.');
    } catch (err) {
      Alert.alert('Error', 'Failed to check in. Please try again.');
      console.error(err);
    } finally {
      setCheckingIn(false);
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'checked_in':
        return '#0D9488'; // Teal (matches Contacts/app)
      case 'due_soon':
        return '#FF9800'; // Orange
      case 'overdue':
        return '#F44336'; // Red
      default:
        return '#666';
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'checked_in':
        return 'You\'re all set!';
      case 'due_soon':
        return 'Check-in due soon';
      case 'overdue':
        return 'Time to check in!';
      default:
        return '';
    }
  };

  return (
    <ScreenContainer style={styles.safeArea} topOnly>
      {/* Sticky header: stays at top when scrolling */}
      <View style={styles.stickyHeader}>
        <View style={styles.headerRow}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.greeting}>
              Hello, {user?.full_name || user?.phone || 'there'}!
            </Text>
            <Text style={styles.date}>{new Date().toLocaleDateString()}</Text>
          </View>
          <TouchableOpacity
            style={styles.profileIconBtn}
            onPress={() => navigation.navigate('Profile')}
            accessibilityLabel="Open my profile"
          >
            <Text style={styles.profileIcon}>👤</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
        {/* Status Card */}
        <View style={[styles.statusCard, { borderColor: getStatusColor() }]}>
          <Text style={[styles.statusText, { color: getStatusColor() }]}>
            {getStatusText()}
          </Text>
          <Text style={styles.timer}>{timeRemaining}</Text>
          <Text style={styles.missedCount}>
            Missed check-ins: {missedCount} / 2
          </Text>
        </View>

        {/* Main Check-in Button */}
        <View style={styles.checkinContainer}>
          <TouchableOpacity
            style={[
              styles.checkinButton,
              { backgroundColor: getStatusColor() },
              checkingIn && styles.buttonDisabled,
            ]}
            onPress={handleCheckIn}
            disabled={checkingIn || status === 'checked_in'}
          >
            {checkingIn ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.checkinEmoji}>👍</Text>
                <Text style={styles.checkinButtonText}>
                  {status === 'checked_in' ? 'Checked In!' : "I'm Alive"}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Quick Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.stat}>
            <Text style={styles.statNumber}>{currentStreak}</Text>
            <Text style={styles.statLabel}>Current Streak</Text>
            <Text style={styles.statValue}>
              {currentStreak === 1 ? '1 day in a row' : `${currentStreak} days in a row`}
            </Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statNumber}>{totalCheckIns}</Text>
            <Text style={styles.statLabel}>Total Check-ins</Text>
            <Text style={styles.statValue}>
              {totalCheckIns === 1 ? '1 lifetime check-in' : `${totalCheckIns} lifetime check-ins`}
            </Text>
          </View>
        </View>

        {/* Info Text */}
        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>
            {user?.subscription_tier === 'free' 
              ? 'Free Plan: Daily check-in at 24-hour intervals'
              : 'Premium Plan: More contacts and flexible check-ins'}
          </Text>
          {user?.subscription_tier !== 'premium' && (
            <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
              <Text style={styles.upgradeLink}>Upgrade to Premium</Text>
            </TouchableOpacity>
          )}
        </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  container: {
    padding: 20,
    paddingTop: 12,
  },
  stickyHeader: {
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#e0e0e0',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  headerTextWrap: {
    flex: 1,
  },
  profileIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileIcon: {
    fontSize: 24,
  },
  greeting: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1a1a1a',
    letterSpacing: -0.5,
  },
  date: {
    fontSize: 15,
    color: '#666',
    marginTop: 6,
    fontWeight: '500',
  },
  statusCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    borderWidth: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
  },
  statusText: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 16,
  },
  timer: {
    fontSize: 42,
    fontWeight: '800',
    textAlign: 'center',
    color: '#333',
    marginBottom: 12,
    letterSpacing: -1,
  },
  missedCount: {
    fontSize: 15,
    textAlign: 'center',
    color: '#666',
    fontWeight: '500',
  },
  checkinContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  checkinButton: {
    width: 220,
    height: 220,
    borderRadius: 110,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  checkinEmoji: {
    fontSize: 56,
    marginBottom: 12,
  },
  checkinButtonText: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 24,
    gap: 16,
  },
  stat: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    flex: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
  statNumber: {
    fontSize: 36,
    marginBottom: 10,
  },
  statLabel: {
    fontSize: 13,
    color: '#666',
    marginBottom: 6,
    fontWeight: '500',
    textAlign: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  infoContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 10,
    lineHeight: 20,
  },
  upgradeLink: {
    fontSize: 15,
    color: '#0D9488',
    fontWeight: '700',
    marginTop: 4,
  },
});
