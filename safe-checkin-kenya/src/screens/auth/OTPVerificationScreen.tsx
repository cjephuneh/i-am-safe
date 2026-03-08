import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../types';
import { verifyOTP, resendOTP } from '../../services/vonage';
import { useAuthStore } from '../../store';
import { userService } from '../../services/api';
import { PLACEHOLDER_USER_ID } from '../../config/constants';

type Props = NativeStackScreenProps<AuthStackParamList, 'OTPVerification'>;

export default function OTPVerificationScreen({ navigation, route }: Props) {
  const { phoneNumber, fullName } = route.params;
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const setUser = useAuthStore((state) => state.setUser);
  
  const inputRefs = useRef<Array<TextInput | null>>([]);

  const handleOtpChange = (value: string, index: number) => {
    if (isNaN(Number(value))) return;

    const newOtp = [...otp];
    newOtp[index] = value.substring(value.length - 1);
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOTP = async () => {
    const otpCode = otp.join('');
    
    if (otpCode.length !== 6) {
      Alert.alert('Error', 'Please enter all 6 digits of the OTP code');
      return;
    }

    setLoading(true);

    try {
      const result = verifyOTP(phoneNumber, otpCode);

      if (result.valid) {
        const nameToSave = (fullName && fullName.trim()) || undefined;
        // Store in app state so the dashboard uses their real name.
        setUser({
          id: PLACEHOLDER_USER_ID,
          phone: phoneNumber,
          full_name: nameToSave,
          subscription_tier: 'free',
          check_in_frequency_hours: 24,
          created_at: new Date().toISOString(),
          missed_checkins_count: 0,
        });

        // Persist name and phone to Supabase at registration (signup flow sends fullName).
        await userService.upsertProfile(PLACEHOLDER_USER_ID, {
          phone: phoneNumber,
          full_name: nameToSave,
          subscription_tier: 'free',
          check_in_frequency_hours: 24,
          missed_checkins_count: 0,
        });

        Alert.alert(
          'Success!',
          'Your phone number has been verified.',
          [
            {
              text: 'Continue',
              onPress: () => {
                // Navigate to profile setup or dashboard based on context
                navigation.navigate('ProfileSetup');
              },
            },
          ]
        );
      } else {
        Alert.alert('Verification Failed', result.error || 'Invalid OTP code');
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setResending(true);

    try {
      const result = await resendOTP(phoneNumber);

      if (result.success) {
        Alert.alert('OTP Sent', 'A new verification code has been sent to your phone');
        setOtp(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      } else {
        Alert.alert('Error', result.error || 'Failed to resend OTP');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to resend OTP. Please try again.');
      console.error(error);
    } finally {
      setResending(false);
    }
  };

  return (
    <ScreenContainer style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.headerContainer}>
          <Text style={styles.title}>Verify Phone Number</Text>
          <Text style={styles.subtitle}>
            Enter the 6-digit code sent to {phoneNumber}
          </Text>
        </View>

        <View style={styles.otpContainer}>
          {otp.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => { inputRefs.current[index] = ref; }}
              style={[styles.otpInput, digit && styles.otpInputFilled]}
              keyboardType="number-pad"
              maxLength={1}
              value={digit}
              onChangeText={(value) => handleOtpChange(value, index)}
              onKeyPress={(e) => handleKeyPress(e, index)}
              selectTextOnFocus
              autoFocus={index === 0}
            />
          ))}
        </View>

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleVerifyOTP}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Verify & Continue</Text>
          )}
        </TouchableOpacity>

        <View style={styles.resendContainer}>
          <Text style={styles.resendText}>Didn't receive the code?</Text>
          <TouchableOpacity
            onPress={handleResendOTP}
            disabled={resending}
          >
            <Text style={[styles.resendLink, resending && styles.resendLinkDisabled]}>
              {resending ? 'Resending...' : 'Resend Code'}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.changeNumberButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.changeNumberText}>Change Phone Number</Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    padding: 24,
    paddingTop: 20,
  },
  headerContainer: {
    marginBottom: 40,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    lineHeight: 22,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 32,
    gap: 8,
  },
  otpInput: {
    flex: 1,
    height: 60,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#e9ecef',
    backgroundColor: '#f8f9fa',
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    color: '#1a1a1a',
  },
  otpInputFilled: {
    borderColor: '#0D9488',
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: '#0D9488',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5,
    marginBottom: 24,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  resendText: {
    fontSize: 15,
    color: '#666',
  },
  resendLink: {
    fontSize: 15,
    color: '#0D9488',
    fontWeight: '700',
  },
  resendLinkDisabled: {
    opacity: 0.5,
  },
  changeNumberButton: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  changeNumberText: {
    fontSize: 15,
    color: '#999',
    fontWeight: '500',
  },
});
