// Vonage SMS OTP Service using Fetch API (React Native compatible)
// Note: We cannot use @vonage/server-sdk in React Native as it requires Node.js modules

import { VONAGE_API_KEY, VONAGE_API_SECRET } from '../config/constants';

// Generate random 6-digit OTP
export const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Store OTP temporarily (in production, use Redis or database)
const otpStore = new Map<string, { code: string; expiresAt: number; phoneNumber: string }>();

// Send OTP via SMS using Vonage Messages API
export const sendOTP = async (phoneNumber: string): Promise<{ success: boolean; error?: string }> => {
  try {
    const otp = generateOTP();
    
    // Store OTP with 5-minute expiration
    otpStore.set(phoneNumber, {
      code: otp,
      expiresAt: Date.now() + 5 * 60 * 1000, // 5 minutes
      phoneNumber,
    });

    console.log('📤 Attempting to send OTP to:', phoneNumber);
    console.log('🔑 Using API Key:', VONAGE_API_KEY);

    if (!VONAGE_API_SECRET) {
      return { success: false, error: 'Vonage API secret is missing' };
    }

    // Vonage SMS API expects x-www-form-urlencoded (not JSON)
    const formBody = new URLSearchParams({
      api_key: VONAGE_API_KEY,
      api_secret: VONAGE_API_SECRET,
      to: phoneNumber.replace('+', ''), // Remove + sign for Vonage
      from: 'Vonage',
      text: `Your Still Alive? verification code is: ${otp}. Valid for 5 minutes.`,
    }).toString();

    const response = await fetch('https://rest.nexmo.com/sms/json', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
      },
      body: formBody,
    });

    const data = await response.json();
    console.log('📥 Vonage SMS API Response:', data);

    // Check if message was sent successfully
    if (data.messages && data.messages[0]) {
      const message = data.messages[0];
      if (message.status === '0') {
        console.log('✅ OTP sent successfully to:', phoneNumber);
        return { success: true };
      } else {
        console.error('❌ Vonage SMS Error:', message);
        return { 
          success: false, 
          error: message['error-text'] || 'Failed to send OTP' 
        };
      }
    } else {
      console.error('❌ Unexpected API Response:', data);
      return { 
        success: false, 
        error: 'Unexpected response from Vonage' 
      };
    }
  } catch (error) {
    console.error('❌ Error sending OTP:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to send OTP' 
    };
  }
};

// Verify OTP code
export const verifyOTP = (phoneNumber: string, otp: string): { valid: boolean; error?: string } => {
  const storedOTP = otpStore.get(phoneNumber);

  if (!storedOTP) {
    return { valid: false, error: 'No OTP found for this phone number' };
  }

  if (Date.now() > storedOTP.expiresAt) {
    otpStore.delete(phoneNumber);
    return { valid: false, error: 'OTP has expired. Please request a new one.' };
  }

  if (storedOTP.code !== otp) {
    return { valid: false, error: 'Invalid OTP code' };
  }

  // OTP is valid, remove it from store
  otpStore.delete(phoneNumber);
  return { valid: true };
};

// Resend OTP (can be called again to send a new code)
export const resendOTP = async (phoneNumber: string): Promise<{ success: boolean; error?: string }> => {
  // Invalidate previous OTP if exists
  otpStore.delete(phoneNumber);
  return sendOTP(phoneNumber);
};
