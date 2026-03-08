import Constants from 'expo-constants';

// Supabase: load from app.config extra (.env) so you can use the real anon JWT for Edge Functions.
// Get it from Dashboard → Project Settings → API → "anon" "public" (long key starting with eyJ...).
const extra = Constants.expoConfig?.extra ?? {};
export const SUPABASE_URL = extra.SUPABASE_URL || process.env.SUPABASE_URL || 'https://uixdgeszjjzpbxkjrwwg.supabase.co';
export const SUPABASE_ANON_KEY = extra.SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || 'sb_publishable_TZVEkgieB_OAgVunE-WRXA_dClWDbwz';

// Vonage SMS API configuration for OTP (from app.config.js extra so .env reaches the app)
export const VONAGE_API_KEY = extra.VONAGE_API_KEY || process.env.VONAGE_API_KEY || 'bda4c3eb';
export const VONAGE_API_SECRET = extra.VONAGE_API_SECRET || process.env.VONAGE_API_SECRET || '';

// SMS Gateway configuration (Africa's Talking for Kenya)
export const AFRICAS_TALKING_USERNAME = 'YOUR_AFRICAS_TALKING_USERNAME';
export const AFRICAS_TALKING_API_KEY = 'YOUR_AFRICAS_TALKING_API_KEY';
export const AFRICAS_TALKING_SHORTCODE = 'YOUR_SHORTCODE'; // or use regular phone number

// M-Pesa Daraja API configuration
export const MPESA_CONSUMER_KEY = 'YOUR_MPESA_CONSUMER_KEY';
export const MPESA_CONSUMER_SECRET = 'YOUR_MPESA_CONSUMER_SECRET';
export const MPESA_SHORTCODE = 'YOUR_MPESA_SHORTCODE'; // 6-digit paybill/till number
export const MPESA_PASSKEY = 'YOUR_MPESA_PASSKEY';
export const MPESA_ENVIRONMENT = 'sandbox'; // 'sandbox' or 'production'

// Placeholder user ID when using OTP-only auth (no Supabase Auth). Must be a valid UUID.
// Run the one-time SQL in project docs to insert this id into public.profiles.
export const PLACEHOLDER_USER_ID = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

// App download link — used in "not alive" SMS to contacts. Replace with your store/landing URL.
export const APP_DOWNLOAD_LINK = 'https://play.google.com/store/apps/details?id=com.safecheckinkenya.app';

// Message sent to emergency contacts when user misses 2 check-ins (used by backend/Edge Function).
export function getNotAliveSmsText(userDisplayName: string): string {
  const name = userDisplayName?.trim() || 'Someone you care about';
  return `You need to check up on ${name} right now. They haven't checked in with Still Alive? and may need you. Download the app: ${APP_DOWNLOAD_LINK}`;
}

// App configuration
export const APP_CONFIG = {
  DEFAULT_CHECK_IN_FREQUENCY_HOURS: 24,
  MISSED_CHECKINS_BEFORE_ALERT: 2,
  PREMIUM_PRICE_KES: 299,
  FAMILY_PRICE_KES: 599,
  SUPPORT_EMAIL: 'support@safecheckinkenya.com',
  SUPPORT_PHONE: '+254700000000',
};
