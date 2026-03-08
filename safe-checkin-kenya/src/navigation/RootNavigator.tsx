import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { RootStackParamList } from '../types';

import AuthNavigator from './AuthNavigator';
import MainTabNavigator from './MainTabNavigator';
import { useAuthStore } from '../store';
import { registerForPushNotificationsAsync, savePushTokenToBackend } from '../services/notifications';

const Stack = createNativeStackNavigator<RootStackParamList>();
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export default function RootNavigator() {
  const { isAuthenticated, user, sessionExpiresAt, setLoading, setSessionExpiresAt, isLoading, logout } = useAuthStore();
  const [initializing, setInitializing] = useState(true);

  // Wait for persisted auth to rehydrate (or timeout so app never hangs)
  useEffect(() => {
    const stopLoading = () => {
      setLoading(false);
      setInitializing(false);
    };

    const unbind = useAuthStore.persist.onFinishHydration(stopLoading);
    const timeout = setTimeout(stopLoading, 2500);

    return () => {
      unbind();
      clearTimeout(timeout);
    };
  }, [setLoading]);

  // After rehydration: keep session 1 year; if no expiry set (e.g. old install), set it now; else log out only if expired
  useEffect(() => {
    if (initializing) return;
    if (!user) return;
    if (sessionExpiresAt == null) {
      setSessionExpiresAt(Date.now() + ONE_YEAR_MS);
      return;
    }
    if (Date.now() > sessionExpiresAt) {
      logout();
    }
  }, [initializing, user, sessionExpiresAt, logout, setSessionExpiresAt]);

  // Expo push: register when authenticated and save token to backend
  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;
    let cancelled = false;
    (async () => {
      const token = await registerForPushNotificationsAsync();
      if (!cancelled && token) await savePushTokenToBackend(user.id, token);
    })();
    return () => { cancelled = true; };
  }, [isAuthenticated, user?.id]);

  // Listen for notification tap (e.g. open app to check-in); no-op in Expo Go
  const lastNotificationResponse = useRef<Notifications.NotificationResponse | null>(null);
  useEffect(() => {
    let sub: { remove: () => void } | null = null;
    try {
      sub = Notifications.addNotificationResponseReceivedListener((response) => {
        lastNotificationResponse.current = response;
      });
    } catch {
      // Expo Go or unsupported
    }
    return () => { sub?.remove(); };
  }, []);

  if (isLoading || initializing) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0D9488" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <Stack.Screen name="MainApp" component={MainTabNavigator} />
        ) : (
          <Stack.Screen name="Auth" component={AuthNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
