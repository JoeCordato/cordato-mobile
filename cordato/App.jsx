import React, { useEffect, useCallback } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClerkProvider, useAuth } from '@clerk/clerk-expo';
import * as SecureStore from 'expo-secure-store';
import * as SplashScreen from 'expo-splash-screen';
import Constants from 'expo-constants';

import MainNavigator from './src/navigation/MainNavigator';
import { setSupabaseSessionFromClerk } from './src/lib/supabase';

// Keep splash screen visible while app boots
SplashScreen.preventAutoHideAsync();

// Clerk token cache using SecureStore
const tokenCache = {
  async getToken(key) {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async saveToken(key, value) {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      // silently fail
    }
  },
};

// ─── Inner app: handles Clerk→Supabase session bridging ──────────────────────
function AppInner() {
  const { isLoaded, isSignedIn, getToken } = useAuth();

  // Bridge Clerk session into Supabase on sign-in
  useEffect(() => {
    if (isSignedIn) {
      setSupabaseSessionFromClerk(getToken);
    }
  }, [isSignedIn, getToken]);

  // Hide splash once Clerk is ready
  const onLayoutRootView = useCallback(async () => {
    if (isLoaded) {
      await SplashScreen.hideAsync();
    }
  }, [isLoaded]);

  if (!isLoaded) return null;

  return (
    <GestureHandlerRootView style={styles.root} onLayout={onLayoutRootView}>
      <SafeAreaProvider>
        <MainNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

// ─── Root App component ───────────────────────────────────────────────────────
export default function App() {
  const publishableKey =
    Constants.expoConfig?.extra?.clerkPublishableKey ||
    'YOUR_CLERK_PUBLISHABLE_KEY'; // Replace with your key

  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <AppInner />
    </ClerkProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
