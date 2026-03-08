import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../../types';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

const ACCENT = '#0D9488';
const ACCENT_SOFT = '#CCFBF1';
const DARK = '#134E4A';
const MUTED = '#64748B';

export default function WelcomeScreen({ navigation }: Props) {
  return (
    <ScreenContainer style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <View style={styles.logoRing}>
            <View style={styles.logoInner}>
              <Text style={styles.logoEmoji}>✋</Text>
            </View>
          </View>
          <Text style={styles.title}>Still Alive?</Text>
          <Text style={styles.tagline}>
            Check in daily. Your contacts get alerted if you don’t. Simple peace of mind.
          </Text>
        </View>

        <View style={styles.features}>
          <View style={styles.featureRow}>
            <View style={styles.featureBullet} />
            <Text style={styles.featureText}>Daily check-in so someone always knows you’re okay</Text>
          </View>
          <View style={styles.featureRow}>
            <View style={styles.featureBullet} />
            <Text style={styles.featureText}>SMS alerts to emergency contacts if you miss check-ins</Text>
          </View>
          <View style={styles.featureRow}>
            <View style={styles.featureBullet} />
            <Text style={styles.featureText}>Optional Premium: more contacts, flexible schedule</Text>
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => navigation.navigate('Signup')}
            activeOpacity={0.85}
            accessibilityLabel="Create account"
          >
            <Text style={styles.primaryButtonText}>Create account</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => navigation.navigate('Login')}
            activeOpacity={0.85}
            accessibilityLabel="Log in"
          >
            <Text style={styles.secondaryButtonText}>I already have an account</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F0FDFA',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingTop: 48,
    paddingBottom: 40,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: ACCENT_SOFT,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 28,
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8,
  },
  logoInner: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoEmoji: {
    fontSize: 44,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: DARK,
    marginBottom: 14,
    textAlign: 'center',
    letterSpacing: -0.8,
  },
  tagline: {
    fontSize: 16,
    color: MUTED,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 8,
    fontWeight: '500',
  },
  features: {
    marginBottom: 40,
    gap: 16,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  featureBullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: ACCENT,
  },
  featureText: {
    flex: 1,
    fontSize: 15,
    color: DARK,
    lineHeight: 22,
    fontWeight: '500',
  },
  actions: {
    gap: 14,
    marginTop: 'auto',
  },
  primaryButton: {
    backgroundColor: ACCENT,
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: ACCENT,
  },
  secondaryButtonText: {
    color: ACCENT,
    fontSize: 16,
    fontWeight: '700',
  },
});
