// Type definitions for Safe Check-In Kenya app

export type SubscriptionTier = 'free' | 'premium' | 'family';

export type CheckInStatus = 'completed' | 'missed' | 'late';

export type AlertType = 'missed_checkin' | 'panic' | 'low_battery' | 'fake_call';

export type AlertDeliveryStatus = 'pending' | 'sent' | 'failed';

export interface User {
  id: string;
  phone: string;
  full_name?: string;
  email?: string;
  subscription_tier: SubscriptionTier;
  check_in_frequency_hours: number;
  quiet_hours_start?: string; // HH:mm format
  quiet_hours_end?: string; // HH:mm format
  created_at: string;
  last_check_in?: string;
  missed_checkins_count: number;
}

export interface CheckIn {
  id: string;
  user_id: string;
  timestamp: string;
  status: CheckInStatus;
  location_lat?: number;
  location_lng?: number;
  notes?: string;
  created_at: string;
}

export interface EmergencyContact {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  contact_order: number;
  created_at: string;
}

export interface Alert {
  id: string;
  user_id: string;
  alert_type: AlertType;
  message: string;
  recipients: EmergencyContact[];
  sent_at: string;
  delivery_status: AlertDeliveryStatus;
  location_lat?: number;
  location_lng?: number;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan: SubscriptionTier;
  status: 'active' | 'cancelled' | 'expired' | 'pending';
  m_pesa_transaction_id?: string;
  start_date: string;
  end_date: string;
  created_at: string;
}

export interface LocationHistory {
  id: string;
  user_id: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: string;
}

export interface CheckInHistoryItem {
  date: string;
  check_ins: CheckIn[];
  status: 'success' | 'warning' | 'danger';
}

export interface Feedback {
  id: string;
  user_id: string;
  message: string;
  created_at: string;
}

export type RootStackParamList = {
  Auth: undefined;
  Onboarding: undefined;
  MainApp: undefined;
  PanicConfirm: { location?: { latitude: number; longitude: number } };
};

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Signup: undefined;
  OTPVerification: { phoneNumber: string; fullName?: string };
  ProfileSetup: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  History: undefined;
  Contacts: undefined;
  Settings: undefined;
};

/** Stack inside the Dashboard (Home) tab: Dashboard + Profile */
export type HomeStackParamList = {
  Dashboard: undefined;
  Profile: undefined;
};

export interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
  error: string | null;
}
