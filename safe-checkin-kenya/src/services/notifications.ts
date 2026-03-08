/**
 * Expo Push Notifications: permission, token, and registration with backend.
 * In Expo Go (SDK 53+), remote push is not supported — we skip registration and return null.
 */
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { supabase } from './supabase';

// Show notifications when app is in foreground (skip in Expo Go to avoid errors)
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
} catch {
  // Expo Go or unsupported environment
}

/** True when running inside Expo Go (push not supported on Android from SDK 53). */
function isExpoGo(): boolean {
  return Constants.appOwnership === 'expo';
}

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (isExpoGo()) return null;
  if (!Device.isDevice) return null;

  try {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let final = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      final = status;
    }
    if (final !== 'granted') return null;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
      });
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const tokenResult = await Notifications.getExpoPushTokenAsync({
      projectId: projectId ?? undefined,
    });
    return tokenResult?.data ?? null;
  } catch {
    // Expo Go or dev build without push support
    return null;
  }
}

export async function savePushTokenToBackend(userId: string, pushToken: string): Promise<void> {
  try {
    await supabase
      .from('profiles')
      .update({ push_token: pushToken })
      .eq('id', userId);
  } catch (_) {
    // Column may not exist yet; non-blocking
  }
}
