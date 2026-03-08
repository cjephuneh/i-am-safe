# Quick Start Guide - Safe Check-In Kenya

## Step 1: Set Up Supabase Database

### A. Create Tables
1. Log in to your Supabase dashboard: https://supabase.com/dashboard
2. Select your project: `uixdgeszjjzpbxkjrwwg`
3. Go to **SQL Editor** (left sidebar)
4. Click **New Query**
5. Copy and paste the entire contents of `supabase-schema.sql`
6. Click **Run** or press `Ctrl/Cmd + Enter`

This will create:
- ✅ profiles table
- ✅ check_ins table  
- ✅ emergency_contacts table
- ✅ alerts table
- ✅ subscriptions table
- ✅ location_history table
- ✅ All necessary indexes and RLS policies
- ✅ Triggers for automatic profile creation

### B. Verify Setup
Run this query to verify tables were created:
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;
```

You should see all 6 tables listed.

## Step 2: Configure Environment Variables

Your `.env` file is already configured with:
```env
SUPABASE_PROJECT_URL=https://uixdgeszjjzpbxkjrwwg.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_TZVEkgieB_OAgVunE-WRXA_dClWDbwz
```

Additional variables to add later:
```env
AFRICAS_TALKING_USERNAME=your_username
AFRICAS_TALKING_API_KEY=your_api_key
MPESA_CONSUMER_KEY=your_consumer_key
MPESA_CONSUMER_SECRET=your_consumer_secret
MPESA_SHORTCODE=your_shortcode
MPESA_PASSKEY=your_passkey
```

## Step 3: Install Dependencies

Already done! ✅ All packages are installed.

If you need to reinstall:
```bash
npm install
```

## Step 4: Run the App

### Option A: Development Server
```bash
npm start
```

This will:
- Start Expo DevTools
- Show a QR code
- Display options to run on iOS/Android

### Option B: Run on iOS Simulator
```bash
npm run ios
```

Requirements:
- macOS only
- Xcode installed
- iOS Simulator installed

### Option C: Run on Android Emulator
```bash
npm run android
```

Requirements:
- Android Studio installed
- Android emulator set up

### Option D: Run on Physical Device
1. Install **Expo Go** app from:
   - iOS: App Store
   - Android: Google Play Store
2. Run `npm start`
3. Scan the QR code with Expo Go app

## Step 5: Test the App

### Create a Test Account

1. Launch the app
2. Tap "Create Account"
3. Enter test details:
   - Name: Test User
   - Phone: +254700000000 (or any valid Kenyan format)
   - Password: test123
4. Tap "Create Account"

### Test Login

1. After creating account or tapping "Log In"
2. Enter phone and password
3. Should navigate to Dashboard

### Test Check-In

1. On Dashboard, tap the big "I'm Alive" button
2. Should show success message
3. Timer should reset
4. Status should change to "You're all set!"

## Troubleshooting

### Error: Module not found
```bash
npm install
```

### Error: Supabase connection failed
- Check your internet connection
- Verify SUPABASE_PROJECT_URL in .env
- Ensure Supabase project is active

### Error: TypeScript errors
These are expected during development. The app should still run. To fix type errors:
- Make sure all imports use correct paths
- Install missing type definitions: `npm install --save-dev @types/react-native`

### Metro bundler issues
Clear cache:
```bash
npx expo start -c
```

## Next Steps

### Immediate Tasks
1. ✅ Basic navigation working
2. ✅ Authentication screens created
3. ✅ Dashboard with check-in functionality
4. 🚧 Emergency contacts screen
5. 🚧 History screen
6. 🚧 Settings screen

### Integration Tasks
1. SMS gateway (Africa's Talking)
2. M-Pesa payment integration
3. Push notifications
4. Background location tracking

### Testing Tasks
1. Unit tests for utilities
2. Integration tests for API calls
3. E2E tests for user flows
4. Beta testing with real users

## Database Queries for Testing

### Check if user was created
```sql
SELECT * FROM auth.users 
ORDER BY created_at DESC 
LIMIT 5;
```

### View user profiles
```sql
SELECT * FROM public.profiles 
ORDER BY created_at DESC;
```

### View check-ins
```sql
SELECT * FROM public.check_ins 
ORDER BY timestamp DESC;
```

### Clear test data (use carefully!)
```sql
-- Delete test check-ins
DELETE FROM public.check_ins WHERE user_id = 'YOUR_TEST_USER_ID';

-- Delete test profile (will cascade delete related data)
DELETE FROM public.profiles WHERE id = 'YOUR_TEST_USER_ID';
```

## Useful Commands

```bash
# Start development server
npm start

# Clear cache and start
npx expo start -c

# Run on iOS
npm run ios

# Run on Android
npm run android

# Install new package
npm install package-name

# Type check
npx tsc --noEmit

# Build for production (later)
eas build --platform ios
```

## Project Resources

- **Supabase Dashboard**: https://supabase.com/dashboard/project/uixdgeszjjzpbxkjrwwg
- **Expo Documentation**: https://docs.expo.dev/
- **React Native Docs**: https://reactnative.dev/
- **Supabase JS Client**: https://supabase.com/docs/reference/javascript/introduction

## Support

For issues or questions:
- Check the main README.md
- Review Supabase logs in dashboard
- Check terminal for error messages
- Search React Native/Expo documentation

---

**Ready to build! 🚀**
