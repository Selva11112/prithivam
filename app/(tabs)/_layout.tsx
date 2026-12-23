import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { LuxuryIcon } from '../../src/components/common/LuxuryIcon';
import { useAppStore } from '../../src/store/useAppStore';
import { darkTheme, lightTheme } from '../../src/theme/tokens';
import { safeImpact } from '../../src/utils/haptics';

export default function TabsLayout() {
  const { themeMode } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: theme.gold,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarLabelStyle: {
          fontSize: 10,
          fontFamily: 'Inter_500Medium',
          marginTop: -2,
          marginBottom: 4,
          letterSpacing: 0.5,
        },
        tabBarStyle: {
          position: 'absolute',
          bottom:
            Platform.OS === 'web'
              ? ('max(10px, env(safe-area-inset-bottom, 10px))' as any)
              : Platform.OS === 'ios'
                ? 18
                : 12,
          left: 16,
          right: 16,
          height: 62,
          paddingTop: 0,
          paddingBottom: 0,
          borderRadius: 31,
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 20,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.45,
          shadowRadius: 20,
          maxWidth: Platform.OS === 'web' ? 448 : undefined,
          marginHorizontal: Platform.OS === 'web' ? 'auto' : undefined,
        },
        tabBarBackground: () => (
          <View
            style={[
              styles.tabBarBackgroundContainer,
              Platform.OS === 'web'
                ? ({ backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' } as any)
                : null,
            ]}
          >
            {Platform.OS !== 'web' ? (
              <BlurView
                intensity={themeMode === 'dark' ? 55 : 65}
                tint={themeMode === 'dark' ? 'dark' : 'light'}
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            <LinearGradient
              colors={
                themeMode === 'dark'
                  ? ['rgba(20, 20, 30, 0.96)', 'rgba(10, 10, 16, 0.98)']
                  : ['rgba(255, 255, 255, 0.96)', 'rgba(244, 238, 229, 0.98)']
              }
              style={StyleSheet.absoluteFill}
            />
            <View
              style={[
                styles.tabBarBorder,
                {
                  borderColor:
                    themeMode === 'dark'
                      ? 'rgba(217, 185, 120, 0.3)'
                      : 'rgba(166, 124, 55, 0.3)',
                },
              ]}
            />
          </View>
        ),
      }}
      screenListeners={{
        tabPress: () => {
          safeImpact();
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Pulse',
          tabBarIcon: ({ focused }) => (
            <LuxuryIcon name="pulse" size={22} focused={focused} hasHalo={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: 'Chat',
          tabBarIcon: ({ focused }) => (
            <LuxuryIcon name="chat" size={22} focused={focused} hasHalo={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendar',
          tabBarIcon: ({ focused }) => (
            <LuxuryIcon
              name="calendar"
              size={22}
              focused={focused}
              hasHalo={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="spend"
        options={{
          title: 'Spend',
          tabBarIcon: ({ focused }) => (
            <LuxuryIcon name="spend" size={22} focused={focused} hasHalo={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="wealth"
        options={{
          title: 'Wealth',
          tabBarIcon: ({ focused }) => (
            <LuxuryIcon
              name="wealth"
              size={22}
              focused={focused}
              hasHalo={focused}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarBackgroundContainer: {
    ...StyleSheet.absoluteFill,
    borderRadius: 31,
    overflow: 'hidden',
  },
  tabBarBorder: {
    ...StyleSheet.absoluteFill,
    borderRadius: 31,
    borderWidth: 1.2,
  },
});
