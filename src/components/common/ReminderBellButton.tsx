import React, { useEffect, useRef } from 'react';
import { TouchableOpacity, View, StyleSheet, Animated } from 'react-native';
import { useAppStore } from '../../store/useAppStore';
import { useReminderStore } from '../../store/useReminderStore';
import { darkTheme, lightTheme } from '../../theme/tokens';
import { LuxuryIcon } from './LuxuryIcon';
import { safeImpact } from '../../utils/haptics';

export const ReminderBellButton: React.FC = () => {
  const { themeMode } = useAppStore();
  const { setModalOpen } = useReminderStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.5, duration: 1100, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1100, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <TouchableOpacity
      onPress={() => {
        safeImpact();
        setModalOpen(true);
      }}
      activeOpacity={0.8}
      accessibilityLabel="Open Reminders"
      style={[
        styles.bellBtn,
        {
          borderColor: theme.borderGold,
          backgroundColor:
            themeMode === 'dark' ? 'rgba(20, 20, 29, 0.78)' : 'rgba(255, 255, 255, 0.9)',
        },
      ]}
    >
      <LuxuryIcon name="bell" size={16} strokeColor={theme.gold} />
      <View style={styles.dotWrap}>
        <Animated.View
          style={[
            styles.dotHalo,
            { backgroundColor: theme.rose, transform: [{ scale: pulseAnim }] },
          ]}
        />
        <View style={[styles.dotCore, { backgroundColor: theme.rose }]} />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  bellBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dotWrap: {
    position: 'absolute',
    top: 5,
    right: 6,
    width: 7,
    height: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotHalo: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    opacity: 0.45,
  },
  dotCore: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
});
