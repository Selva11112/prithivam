import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts, CormorantGaramond_600SemiBold } from '@expo-google-fonts/cormorant-garamond';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import { useAppStore } from '../src/store/useAppStore';
import { useDietStore } from '../src/store/useDietStore';
import { SecurityLock } from '../src/components/common/SecurityLock';
import { AuthGate } from '../src/components/common/AuthGate';
import { AppErrorBoundary } from '../src/components/common/AppErrorBoundary';
import { RemindersModal } from '../src/components/common/RemindersModal';
import { CuteReminderToast } from '../src/components/common/CuteReminderToast';
import { useReminderStore } from '../src/store/useReminderStore';
import { useAccountStore } from '../src/store/useAccountStore';
import { useWealthStore } from '../src/store/useWealthStore';
import { darkTheme } from '../src/theme/tokens';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    CormorantGaramond_600SemiBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const { initializeStore, isInitialized, themeMode, cleanupRealtime } = useAppStore();
  const [readyFallback, setReadyFallback] = useState(false);

  useEffect(() => {
    initializeStore();
    useDietStore.getState().initializeDietStore();
    useReminderStore.getState().initializeReminders();
    useAccountStore.getState().initializeAccountStore();
    useWealthStore.getState().initializeWealthStore();

    // Web safeguard: Ensure app never hangs on font loading or store init
    const timer = setTimeout(() => {
      setReadyFallback(true);
    }, 3000);

    // Apply dark background to body on web & register PWA service worker
    if (Platform.OS === 'web') {
      if (typeof document !== 'undefined') {
        document.body.style.backgroundColor = darkTheme.bgOuter;
        document.body.style.margin = '0';
        document.body.style.overflow = 'auto';
      }
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch((err) => {
          console.warn('Service worker registration failed:', err);
        });
      }
    }

    return () => {
      clearTimeout(timer);
      cleanupRealtime();
    };
  }, []);

  const isReady = (fontsLoaded || fontError || readyFallback) && (isInitialized || readyFallback);

  if (!isReady) {
    return (
      <View
        style={[
          styles.loadingContainer,
          Platform.OS === 'web' && { minHeight: '100dvh' as any },
        ]}
      >
        <StatusBar style="light" />
        <View style={styles.spinnerBox}>
          <ActivityIndicator size="large" color={darkTheme.gold} />
        </View>
      </View>
    );
  }

  return (
    <AppErrorBoundary>
      <View
        style={[
          styles.root,
          {
            backgroundColor:
              themeMode === 'dark' ? darkTheme.bgOuter : '#FAF7F2',
          },
          Platform.OS === 'web' && { minHeight: '100dvh' as any },
        ]}
      >
        <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
        <AuthGate>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: {
                backgroundColor:
                  themeMode === 'dark' ? darkTheme.bgOuter : '#FAF7F2',
              },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="diet" options={{ headerShown: false }} />
            <Stack.Screen name="account" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ headerShown: false }} />
          </Stack>
          <SecurityLock />
          <RemindersModal />
          <CuteReminderToast />
        </AuthGate>
      </View>
    </AppErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 480 : undefined,
    alignSelf: Platform.OS === 'web' ? 'center' : undefined,
    overflow: Platform.OS === 'web' ? 'hidden' : undefined,
  },
  loadingContainer: {
    flex: 1,
    width: '100%',
    backgroundColor: darkTheme.bgOuter,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinnerBox: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
