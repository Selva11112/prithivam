import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { safeNotification } from '../../utils/haptics';
import { useAppStore } from '../../store/useAppStore';
import { GlassCard } from '../common/GlassCard';
import { LuxuryIcon } from '../common/LuxuryIcon';
import { darkTheme, lightTheme } from '../../theme/tokens';

export const MilestoneRing: React.FC = () => {
  const { plans, themeMode } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalSeconds: 0,
  });

  // Find next upcoming plan
  const now = new Date();
  const upcomingPlans = plans
    .map((p) => ({ ...p, targetDate: new Date(`${p.date}T19:00:00`) }))
    .filter((p) => p.targetDate.getTime() > now.getTime())
    .sort((a, b) => a.targetDate.getTime() - b.targetDate.getTime());

  const nextMilestone = upcomingPlans[0] || {
    title: 'Our Next Dream Escape',
    date: '2026-12-31',
    category: 'Trip',
    targetDate: new Date(Date.now() + 10 * 86400000),
  };

  useEffect(() => {
    const updateCountdown = () => {
      const diff = nextMilestone.targetDate.getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, totalSeconds: 0 });
        return;
      }
      const totalSec = Math.floor(diff / 1000);
      const days = Math.floor(totalSec / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const minutes = Math.floor((totalSec % 3600) / 60);
      const seconds = totalSec % 60;
      setTimeLeft({ days, hours, minutes, seconds, totalSeconds: totalSec });
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [nextMilestone.date]);

  const handleCelebrate = () => {
    safeNotification();
    Alert.alert(
      '✨ Celebrating Us',
      `Counting every moment until "${nextMilestone.title}"! ❤️🥂`,
      [{ text: 'Cherish' }]
    );
  };

  // SVG Ring dimensions
  const size = 110;
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  // Map 30 days progress to 100%
  const progressRatio = Math.max(0, Math.min(1, 1 - (timeLeft.days / 30)));
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <View style={styles.outerWrapper}>
      <GlassCard
        borderRadius={24}
        borderColor={theme.borderGold}
        style={styles.card}
      >
        <View style={styles.content}>
          <View style={styles.ringWrapper}>
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
              <Defs>
                <LinearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#F3D9A4" />
                  <Stop offset="50%" stopColor="#D9B978" />
                  <Stop offset="100%" stopColor="#E5A5A5" />
                </LinearGradient>
              </Defs>
              {/* Background Track */}
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={themeMode === 'dark' ? 'rgba(217, 185, 120, 0.12)' : 'rgba(166, 124, 55, 0.12)'}
                strokeWidth={strokeWidth}
                fill="none"
              />
              {/* Animated Progress Ring */}
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke="url(#ringGrad)"
                strokeWidth={strokeWidth}
                strokeDasharray={`${circumference} ${circumference}`}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="none"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            </Svg>

            <View style={styles.ringInnerLabel}>
              <Text style={[styles.daysNumber, { color: theme.goldBright }]}>
                {timeLeft.days}
              </Text>
              <Text style={[styles.daysUnit, { color: theme.textMuted }]}>
                DAYS
              </Text>
            </View>
          </View>

          {/* Details & Timer */}
          <View style={styles.detailsCol}>
            <View style={styles.tagLine}>
              <Text style={[styles.badgeText, { color: theme.rose }]}>
                {nextMilestone.category.toUpperCase()}
              </Text>
              <TouchableOpacity
                onPress={handleCelebrate}
                style={[styles.sparkleBtn, { borderColor: theme.borderGold }]}
              >
                <LuxuryIcon name="sparkle" size={14} strokeColor="#F3D9A4" />
              </TouchableOpacity>
            </View>

            <Text
              style={[styles.milestoneTitle, { color: theme.textMain }]}
              numberOfLines={2}
            >
              {nextMilestone.title}
            </Text>

            {/* Live Timer string DDd · HHh · MMm · SSs */}
            <View style={styles.timerPill}>
              <LuxuryIcon name="clock" size={12} strokeColor={theme.gold} />
              <Text style={[styles.timerString, { color: theme.textMain }]}>
                {timeLeft.days}d · {timeLeft.hours}h · {timeLeft.minutes}m · {timeLeft.seconds}s
              </Text>
            </View>
          </View>
        </View>
      </GlassCard>
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrapper: {
    paddingHorizontal: 20,
    marginVertical: 10,
  },
  card: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    gap: 16,
  },
  ringWrapper: {
    width: 110,
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ringInnerLabel: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  daysNumber: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    lineHeight: 28,
    fontVariant: ['tabular-nums'],
  },
  daysUnit: {
    fontSize: 9,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.5,
  },
  detailsCol: {
    flex: 1,
    flexDirection: 'column',
    gap: 6,
  },
  tagLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.2,
  },
  sparkleBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(217, 185, 120, 0.1)',
  },
  milestoneTitle: {
    fontSize: 15,
    fontFamily: 'CormorantGaramond_600SemiBold',
    letterSpacing: 0.3,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(20, 20, 29, 0.5)',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 12,
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 2,
  },
  timerString: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
  },
});
