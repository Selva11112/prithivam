import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useDietStore } from '../../store/useDietStore';
import { useReminderStore } from '../../store/useReminderStore';
import { darkTheme } from '../../theme/tokens';
import { safeImpact, safeNotification } from '../../utils/haptics';

export const CuteReminderToast: React.FC = () => {
  const router = useRouter();
  const { activeBanner, dismissBanner, snoozeBanner } = useReminderStore();
  const { activePartner, adjustWater, selectedDate } = useDietStore();
  const slideAnim = useRef(new Animated.Value(-140)).current;

  useEffect(() => {
    if (activeBanner) {
      slideAnim.setValue(-140);
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 65,
        friction: 10,
        useNativeDriver: true,
      }).start();
    }
  }, [activeBanner]);

  if (!activeBanner) return null;

  const handlePrimaryAction = () => {
    safeNotification();
    if (activeBanner.actionType === 'water') {
      adjustWater(activePartner, 250, selectedDate);
    } else if (activeBanner.route) {
      router.push(activeBanner.route as any);
    }
    dismissBanner();
  };

  return (
    <Animated.View
      style={[
        styles.wrapper,
        { transform: [{ translateY: slideAnim }] },
      ]}
    >
      <View style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.emojiBadge}>
            <Text style={styles.emoji}>{activeBanner.emoji}</Text>
          </View>
          <View style={styles.textCol}>
            <Text style={styles.title} numberOfLines={1}>
              {activeBanner.title}
            </Text>
            <Text style={styles.message} numberOfLines={2}>
              {activeBanner.message}
            </Text>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity onPress={handlePrimaryAction} style={styles.primaryPill}>
            <Text style={styles.primaryPillTxt}>{activeBanner.actionLabel}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              safeImpact();
              snoozeBanner();
            }}
            style={styles.secondaryPill}
          >
            <Text style={styles.secondaryPillTxt}>Snooze 10m</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              safeImpact();
              dismissBanner();
            }}
            style={styles.secondaryPill}
          >
            <Text style={styles.secondaryPillTxt}>Dismiss</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top:
      Platform.OS === 'web'
        ? ('calc(10px + env(safe-area-inset-top, 0px))' as any)
        : 52,
    left: 12,
    right: 12,
    maxWidth: 456,
    alignSelf: 'center',
    zIndex: 9999,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.45)',
    backgroundColor: 'rgba(18, 18, 26, 0.96)',
    padding: 14,
    shadowColor: '#D9B978',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  emojiBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: 'rgba(229, 165, 165, 0.45)',
    backgroundColor: 'rgba(217, 185, 120, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 18,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: darkTheme.goldBright,
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  message: {
    color: darkTheme.textMain,
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
    lineHeight: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  primaryPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: darkTheme.gold,
  },
  primaryPillTxt: {
    color: '#050508',
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  secondaryPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.25)',
    backgroundColor: 'rgba(29, 29, 41, 0.7)',
  },
  secondaryPillTxt: {
    color: darkTheme.textMuted,
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
});
