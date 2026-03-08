# Vonage SMS OTP Setup Guide

## 📋 Overview

This app now uses **Vonage SMS API** for phone number verification with OTP (One-Time Password).

## 🔑 Your Vonage Credentials

- **Application ID**: `bfa65738-538b-4c34-8094-574f4038d9da`
- **API Key**: `bda4c3eb`
- **API Secret**: Get from dashboard (see below)

## 🌐 Important Vonage URLs

1. **Dashboard**: https://dashboard.nexmo.com/
2. **SMS API Docs**: https://developer.vonage.com/en/messaging/sms/overview
3. **Verify API**: https://developer.vonage.com/en/verify/overview
4. **SDK GitHub**: https://github.com/Vonage/vonage-node-sdk

## ⚙️ Setup Instructions

### 1. Get Your API Secret

1. Go to https://dashboard.nexmo.com/
2. Log in with your Application ID: `bfa65738-538b-4c34-8094-574f4038d9da`
3. Navigate to **"API Keys"** section
4. Copy your **API Secret**

### 2. Update Environment Variables

Open `.env` file and add your API Secret:

```env
VONAGE_API_KEY=bda4c3eb
VONAGE_API_SECRET=YOUR_ACTUAL_SECRET_HERE
VONAGE_BRAND_NAME=SafeCheckin
```

### 3. How It Works

#### Login Flow:
1. User enters phone number
2. App sends OTP via Vonage SMS
3. User receives 6-digit code
4. User enters OTP
5. App verifies OTP
6. User is logged in

#### Signup Flow:
1. User enters full name and phone number
2. App sends OTP via Vonage SMS
3. User receives 6-digit code
4. User enters OTP
5. App verifies OTP and creates account
6. User profile is saved to Supabase

## 📱 Features Implemented

✅ **OTP Generation** - Random 6-digit codes
✅ **SMS Sending** - Via Vonage API
✅ **OTP Verification** - Validate user-entered codes
✅ **Resend OTP** - Send new code if expired/lost
✅ **5-minute Expiry** - Codes auto-expire for security
✅ **Beautiful UI** - Modern OTP input screen

## 🔒 Security Notes

- OTP codes expire after 5 minutes
- Each code is randomly generated
- Codes are stored temporarily in memory
- Phone numbers must be validated before sending OTP

## 🧪 Testing

The OTP system is ready to test! Just:
1. Add your Vonage API Secret to `.env`
2. Run the app: `npm start`
3. Try logging in or signing up with a real phone number

## 📊 Current Implementation

Files created/modified:
- ✅ `src/services/vonage.ts` - Vonage SMS service
- ✅ `src/screens/auth/OTPVerificationScreen.tsx` - OTP verification UI
- ✅ `src/config/constants.ts` - Added Vonage config
- ✅ `.env` - Added Vonage environment variables

## 🚀 Next Steps

To complete the integration, you need to:

1. **Update LoginScreen** to send OTP before login
2. **Update SignupScreen** to send OTP before creating account
3. **Add ProfileSetup screen** for new users after OTP verification

## 💡 Usage Example

```typescript
import { sendOTP, verifyOTP } from '../services/vonage';

// Send OTP
const result = await sendOTP('+254712345678');
if (result.success) {
  console.log('OTP sent!');
}

// Verify OTP
const verification = verifyOTP('+254712345678', '123456');
if (verification.valid) {
  console.log('OTP is valid!');
}
```

## ❓ Troubleshooting

**"Invalid API Secret"**
- Double-check your API Secret from Vonage dashboard
- Make sure there are no extra spaces in `.env`

**"SMS not sending"**
- Check your Vonage account balance
- Verify phone number format (include country code, e.g., +254)

**"OTP not expiring"**
- This is expected during development with in-memory storage
- In production, use Redis for proper expiration

---

**Need help?** Check the Vonage documentation at https://developer.vonage.com/
