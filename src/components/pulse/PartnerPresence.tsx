import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { safeImpact } from '../../utils/haptics';
import { useAppStore } from '../../store/useAppStore';
import { useAccountStore } from '../../store/useAccountStore';
import { darkTheme, lightTheme } from '../../theme/tokens';
import { LuxuryIcon } from '../common/LuxuryIcon';
import { ReminderBellButton } from '../common/ReminderBellButton';

export const PartnerPresence: React.FC = () => {
  const router = useRouter();
  const { presence, themeMode, toggleTheme, currentRole } = useAppStore();
  const { displayName, partnerNickname, avatarUri } = useAccountStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;
  const selfName = displayName || (currentRole === 'girlfriend' ? 'Prithu' : 'Selva');
  const otherPartnerName = partnerNickname || (currentRole === 'girlfriend' ? 'Selva' : 'Prithu');

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.4,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
  }, []);

  const handlePressPill = () => {
    safeImpact();
    router.push('/(tabs)/chat');
  };

  const handleOpenAccount = () => {
    safeImpact();
    router.push('/account');
  };

  const initialChar = (displayName || 'A').trim().charAt(0).toUpperCase();

  const handleToggleTheme = () => {
    safeImpact();
    toggleTheme();
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <View style={styles.container}>
      <View style={styles.leftCol}>
        <Text style={[styles.brandKicker, { color: theme.goldBright }]}>
          PRITHIVAM
        </Text>
        <Text style={[styles.greeting, { color: theme.textMuted }]}>
          {getGreeting()},
        </Text>
        <Text style={[styles.title, { color: theme.gold }]}>{selfName}</Text>
      </View>

      <View style={styles.rightActions}>
        <TouchableOpacity
          onPress={handlePressPill}
          activeOpacity={0.8}
          style={[
            styles.presencePill,
            {
              backgroundColor:
                themeMode === 'dark'
                  ? 'rgba(20, 20, 29, 0.85)'
                  : 'rgba(255, 255, 255, 0.9)',
              borderColor: theme.borderGold,
            },
          ]}
        >
          <View style={styles.dotWrapper}>
            <Animated.View
              style={[
                styles.pulseHalo,
                {
                  transform: [{ scale: pulseAnim }],
                  backgroundColor: theme.emerald,
                },
              ]}
            />
            <View style={[styles.greenDot, { backgroundColor: theme.emerald }]} />
          </View>
          <View style={styles.presenceInfo}>
            <Text style={[styles.partnerName, { color: theme.textMain }]}>
              {otherPartnerName}
            </Text>
            <Text
              style={[styles.partnerStatus, { color: theme.gold }]}
              numberOfLines={1}
            >
              {presence.partnerStatus}
            </Text>
          </View>
        </TouchableOpacity>

        <ReminderBellButton />

        <TouchableOpacity
          style={[styles.actionBtn, { borderColor: theme.borderGold }]}
          onPress={handleToggleTheme}
        >
          <LuxuryIcon
            name="sparkle"
            size={16}
            strokeColor={themeMode === 'dark' ? '#F3D9A4' : '#A67C37'}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.avatarBtn, { borderColor: theme.gold }]}
          onPress={handleOpenAccount}
          activeOpacity={0.8}
          accessibilityLabel="Open Account Vault"
        >
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
          ) : (
            <Text style={[styles.avatarInitial, { color: theme.goldBright }]}>
              {initialChar}
            </Text>
          )}
          <View style={[styles.avatarLiveDot, { backgroundColor: theme.emerald }]} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  brandKicker: {
    fontSize: 9.5,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 2.2,
    marginBottom: 2,
  },
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 8,
  },
  leftCol: {
    flexDirection: 'column',
  },
  greeting: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 28,
    fontFamily: 'CormorantGaramond_600SemiBold',
    letterSpacing: 1.5,
    marginTop: -2,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  presencePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    gap: 8,
    maxWidth: 160,
  },
  dotWrapper: {
    width: 10,
    height: 10,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  pulseHalo: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    opacity: 0.35,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  presenceInfo: {
    flexDirection: 'column',
  },
  partnerName: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    lineHeight: 14,
  },
  partnerStatus: {
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
    lineHeight: 12,
  },
  actionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20, 20, 29, 0.6)',
  },
  avatarBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(217, 185, 120, 0.14)',
    position: 'relative',
  },
  avatarImg: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  avatarInitial: {
    fontSize: 13,
    fontFamily: 'CormorantGaramond_600SemiBold',
    fontWeight: '700',
  },
  avatarLiveDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    borderWidth: 1.5,
    borderColor: '#050508',
  },
});
