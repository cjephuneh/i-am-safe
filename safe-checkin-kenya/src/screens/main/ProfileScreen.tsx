import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { HomeStackParamList } from '../../types';
import { useAuthStore } from '../../store';
import { userService, feedbackService } from '../../services/api';
import { formatPhoneNumber, isValidKenyanPhone } from '../../utils/helpers';

type Props = NativeStackScreenProps<HomeStackParamList, 'Profile'>;

function displayPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('254') && digits.length >= 12) return `0${digits.slice(3, 12)}`;
  return phone;
}

export default function ProfileScreen({ navigation }: Props) {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const [phone, setPhone] = useState(user?.phone ? displayPhone(user.phone) : '');
  const [saving, setSaving] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSending, setFeedbackSending] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);

  const handleSave = async () => {
    if (!user) return;
    if (!isValidKenyanPhone(phone)) {
      Alert.alert('Invalid number', 'Please enter a valid Kenyan phone number (e.g. 0712345678).');
      return;
    }

    const formatted = formatPhoneNumber(phone);
    if (formatted === user.phone) {
      Alert.alert('No change', 'Phone number is the same.');
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await userService.updateProfile(user.id, { phone: formatted });
      if (error) throw error;
      setUser({ ...user, phone: formatted });
      Alert.alert('Saved', 'Your phone number has been updated.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Could not update phone number. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendFeedback = async () => {
    if (!user) return;
    const trimmed = feedbackText.trim();
    if (!trimmed) {
      Alert.alert('Missing feedback', 'Please enter your message before sending.');
      return;
    }
    setFeedbackSending(true);
    setFeedbackSent(false);
    try {
      const { data, error } = await feedbackService.submitFeedback(user.id, trimmed);
      if (error) throw error;
      setFeedbackText('');
      setFeedbackSent(true);
      Alert.alert('Thank you', 'Your feedback has been saved. We appreciate it.');
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Could not send feedback. Please try again.');
    } finally {
      setFeedbackSending(false);
    }
  };

  if (!user) {
    return (
      <ScreenContainer style={styles.safeArea} topOnly>
        <View style={styles.center}>
          <Text style={styles.muted}>Please log in to view profile.</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer style={styles.safeArea} topOnly>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            accessibilityLabel="Go back"
          >
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>My profile</Text>
          <Text style={styles.subtitle}>Update your phone number</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Phone number</Text>
          <TextInput
            style={styles.input}
            placeholder="0712 345 678"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholderTextColor="#94A3B8"
            editable={!saving}
            accessibilityLabel="Phone number"
          />
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={saving}
            accessibilityLabel="Save phone number"
          >
            {saving ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.saveBtnText}>Save</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.info}>
          <Text style={styles.infoText}>
            This number is used for login and for M-Pesa payment prompts.
          </Text>
        </View>

        <View style={styles.feedbackCard}>
          <Text style={styles.feedbackTitle}>Send feedback</Text>
          <Text style={styles.feedbackSubtitle}>
            Suggestions, bugs, or anything you'd like us to know.
          </Text>
          <TextInput
            style={styles.feedbackInput}
            placeholder="Type your message here..."
            placeholderTextColor="#94A3B8"
            value={feedbackText}
            onChangeText={(t) => { setFeedbackText(t); setFeedbackSent(false); }}
            multiline
            numberOfLines={4}
            maxLength={2000}
            editable={!feedbackSending}
            accessibilityLabel="Feedback message"
          />
          <Text style={styles.feedbackCount}>{feedbackText.length} / 2000</Text>
          <TouchableOpacity
            style={[styles.feedbackBtn, feedbackSending && styles.saveBtnDisabled]}
            onPress={handleSendFeedback}
            disabled={feedbackSending}
            accessibilityLabel="Send feedback"
          >
            {feedbackSending ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.feedbackBtnText}>{feedbackSent ? 'Sent ✓' : 'Send feedback'}</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F0FDFA' },
  scrollContent: { flexGrow: 1, paddingBottom: 32 },
  container: { padding: 24 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  muted: { fontSize: 16, color: '#64748B' },
  header: { marginBottom: 24 },
  backBtn: { marginBottom: 12 },
  backText: { fontSize: 16, color: '#0D9488', fontWeight: '600' },
  title: { fontSize: 26, fontWeight: '800', color: '#134E4A', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#64748B', fontWeight: '500' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  label: { fontSize: 13, fontWeight: '700', color: '#134E4A', marginBottom: 8 },
  input: {
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    backgroundColor: '#F8FAFC',
    marginBottom: 16,
    color: '#134E4A',
  },
  saveBtn: {
    backgroundColor: '#0D9488',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveBtnDisabled: { opacity: 0.7 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  info: { paddingHorizontal: 4 },
  infoText: { fontSize: 13, color: '#64748B', lineHeight: 18 },
  feedbackCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  feedbackTitle: { fontSize: 18, fontWeight: '800', color: '#134E4A', marginBottom: 4 },
  feedbackSubtitle: { fontSize: 13, color: '#64748B', marginBottom: 12 },
  feedbackInput: {
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    backgroundColor: '#F8FAFC',
    color: '#134E4A',
    minHeight: 100,
    textAlignVertical: 'top',
  },
  feedbackCount: { fontSize: 12, color: '#94A3B8', marginTop: 4, marginBottom: 12 },
  feedbackBtn: {
    backgroundColor: '#0D9488',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  feedbackBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
