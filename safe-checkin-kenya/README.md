# Safe Check-In Kenya 🇰🇪

A safety check-in mobile app inspired by China's "Are You Dead?" app, adapted for the Kenyan market. Built with React Native and Supabase.

## Overview

Safe Check-In Kenya helps users stay safe through daily check-ins. If a user misses two consecutive check-ins, the app automatically sends alerts to their emergency contacts via SMS. The app also includes a panic button for immediate emergencies.

## Features

### Free Tier
- ✅ Daily check-in system (24-hour cycle)
- ✅ Countdown timer showing time remaining
- ✅ Alert system after 2 missed check-ins
- ✅ Up to 3 emergency contacts
- ✅ Panic button with location sharing
- ✅ 30-day check-in history

### Premium Tier (KES 299/month)
- ✅ Customizable check-in frequency (6h, 12h, 24h, 48h)
- ✅ Up to 10 emergency contacts
- ✅ Real-time location tracking during emergencies
- ✅ Location history (24 hours)
- ✅ Fake call feature
- ✅ Sound alarm
- ✅ Shake-to-alert
- ✅ Auto-alert on low battery
- ✅ Unlimited check-in history
- ✅ Family dashboard (monitor multiple members)

## Tech Stack

### Frontend
- **React Native** - Mobile framework
- **Expo** - Development platform
- **TypeScript** - Type safety
- **React Navigation** - Navigation
- **Zustand** - State management
- **date-fns** - Date manipulation

### Backend
- **Supabase** - Database and authentication
- **PostgreSQL** - Database
- **Row Level Security (RLS)** - Data security

### Integrations (To be implemented)
- **Africa's Talking** - SMS gateway for Kenya
- **M-Pesa Daraja API** - Payment processing
- **expo-location** - GPS location services

## Project Structure

```
safe-checkin-kenya/
├── src/
│   ├── components/       # Reusable UI components
│   ├── screens/
│   │   ├── auth/         # Authentication screens
│   │   └── main/         # Main app screens
│   ├── navigation/       # Navigation configuration
│   ├── services/
│   │   ├── supabase.ts   # Supabase client
│   │   └── api.ts        # API service layer
│   ├── store/            # Zustand stores
│   ├── hooks/            # Custom React hooks
│   ├── utils/            # Utility functions
│   ├── types/            # TypeScript type definitions
│   └── config/           # Configuration files
├── assets/               # Images, fonts, etc.
├── supabase-schema.sql   # Database schema
├── App.tsx              # Main app entry point
└── package.json         # Dependencies
```

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Expo CLI
- Supabase account

### Installation

1. **Clone the repository**
   ```bash
   cd safe-checkin-kenya
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Create a `.env` file in the root directory:
   ```env
   SUPABASE_PROJECT_URL=your_supabase_project_url
   SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
   AFRICAS_TALKING_USERNAME=your_africas_talking_username
   AFRICAS_TALKING_API_KEY=your_africas_talking_api_key
   MPESA_CONSUMER_KEY=your_mpesa_consumer_key
   MPESA_CONSUMER_SECRET=your_mpesa_consumer_secret
   ```

4. **Set up Supabase database**
   
   - Go to your Supabase project dashboard
   - Open the SQL Editor
   - Run the contents of `supabase-schema.sql` to create all tables and policies

5. **Start the development server**
   ```bash
   npm start
   ```

6. **Run on device**
   - Scan the QR code with Expo Go app (iOS/Android)
   - Or press `i` for iOS simulator, `a` for Android emulator

## Configuration

### Supabase Setup

The database schema includes:
- `profiles` - User profiles with subscription tiers
- `check_ins` - Daily check-in records
- `emergency_contacts` - Emergency contact information
- `alerts` - Alert history (panic, missed check-ins)
- `subscriptions` - Subscription/payment records
- `location_history` - Location tracking (premium feature)

All tables have Row Level Security (RLS) policies enabled to ensure users can only access their own data.

### SMS Integration (Future)

For production, integrate with Africa's Talking:
```typescript
// Example SMS sending function
async function sendSMS(phone: string, message: string) {
  const response = await fetch('https://api.africastalking.com/version1/messaging', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'apikey': AFRICAS_TALKING_API_KEY,
    },
    body: `username=${AFRICAS_TALKING_USERNAME}&to=${phone}&message=${encodeURIComponent(message)}`,
  });
  return response.json();
}
```

### M-Pesa Integration (Future)

Implement STK Push for premium subscriptions using Daraja API.

## Usage

### User Flow

1. **Sign Up**
   - User registers with phone number
   - Receives OTP verification
   - Sets up profile and password

2. **Add Emergency Contacts**
   - Add up to 3 contacts (free tier)
   - Enter name and phone number
   - Set contact priority order

3. **Daily Check-In**
   - Tap "I'm Alive" button on dashboard
   - See countdown timer until next check-in
   - View status (checked in / due soon / overdue)

4. **Missed Check-In**
   - After 1st miss: Counter increments
   - After 2nd miss: Automatic SMS alerts sent to all emergency contacts

5. **Panic Button** (Coming soon)
   - Long-press panic button
   - Confirm emergency
   - Immediate SMS blast to all contacts with location

## Development Status

### Completed ✅
- Project structure and configuration
- Supabase database schema
- Authentication service layer
- State management (Zustand)
- Welcome, Login, Signup screens
- Dashboard with check-in functionality
- Navigation structure

### In Progress 🚧
- Emergency contacts management screen
- Check-in history screen
- Settings screen
- Panic button implementation

### TODO 📋
- OTP verification flow
- SMS integration with Africa's Talking
- M-Pesa payment integration
- Premium features implementation
- Push notifications
- Background location tracking
- Family dashboard
- Swahili language support
- Testing and QA

## Pricing

- **Free**: KES 0 - Core features
- **Premium**: KES 299/month (~$2.30) - All advanced features
- **Family**: KES 599/month - Up to 5 family members

## Target Market

Primary: Kenya
- Phone-first population
- High M-Pesa adoption
- Safety and security concerns
- Strong family/community ties

## Compliance

- Kenyan Data Protection Act, 2019
- GDPR compliance for international users
- Secure storage of personal data
- User consent for location tracking

## Contributing

This is currently a private project. Contact the maintainers for contribution guidelines.

## License

Proprietary - All rights reserved.

## Support

- Email: support@safecheckinkenya.com
- Phone: +254 700 000 000

---

**Built with ❤️ for Kenya**
