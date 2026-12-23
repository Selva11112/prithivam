import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { useAppStore } from '../../store/useAppStore';
import {
  computeDailyTotals,
  getLogKey,
  getTodayLocalStr,
  useDietStore,
} from '../../store/useDietStore';
import { darkTheme, lightTheme, typography } from '../../theme/tokens';
import { GlassCard } from '../common/GlassCard';
import { safeImpact } from '../../utils/haptics';

export const DietPulseCard: React.FC = () => {
  const router = useRouter();
  const { themeMode } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const { activePartner, profiles, dailyLogs, mealPlans } = useDietStore();
  const profile = profiles[activePartner];
  const todayStr = getTodayLocalStr();
  const log = dailyLogs[getLogKey(activePartner, todayStr)];
  const totals = computeDailyTotals(activePartner, log, mealPlans);

  const proteinTarget = Math.round(profile.weightKg * profile.proteinMultiplier);
  const pct = proteinTarget > 0 ? Math.min(1, totals.proteinG / proteinTarget) : 0;

  const r = 24;
  const circ = 2 * Math.PI * r;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => {
        safeImpact();
        router.push('/diet');
      }}
      style={styles.wrapper}
    >
      <GlassCard borderRadius={22} borderColor={theme.borderGold} style={styles.card}>
        <View style={styles.row}>
          <View style={styles.ringWrap}>
            <Svg width={60} height={60} viewBox="0 0 60 60">
              <Circle
                cx={30}
                cy={30}
                r={r}
                stroke="rgba(217, 185, 120, 0.18)"
                strokeWidth={5}
                fill="none"
              />
              <Circle
                cx={30}
                cy={30}
                r={r}
                stroke={pct >= 1 ? theme.emerald : theme.gold}
                strokeWidth={5}
                strokeDasharray={`${circ} ${circ}`}
                strokeDashoffset={circ * (1 - pct)}
                strokeLinecap="round"
                fill="none"
                rotation="-90"
                origin="30, 30"
              />
            </Svg>
            <Text style={[styles.ringPct, { color: theme.goldBright }, typography.tabularNums]}>
              {Math.round(pct * 100)}%
            </Text>
          </View>

          <View style={styles.info}>
            <Text style={[styles.kicker, { color: theme.textMuted }]}>
              DIET & PROTEIN PULSE · {activePartner.toUpperCase()}
            </Text>
            <Text style={[styles.title, { color: theme.textMain }, typography.tabularNums]}>
              {totals.proteinG} g / {proteinTarget} g Protein
            </Text>
            <Text style={[styles.sub, { color: '#93C5FD' }, typography.tabularNums]}>
              Water: {(totals.waterMl / 1000).toFixed(2)} L / {(profile.waterTargetMl / 1000).toFixed(1)} L
            </Text>
          </View>

          <Text style={[styles.arrow, { color: theme.gold }]}>→</Text>
        </View>
      </GlassCard>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginHorizontal: 16,
    marginTop: 10,
  },
  card: {
    padding: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ringWrap: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringPct: {
    position: 'absolute',
    fontSize: 12,
    fontFamily: 'Inter_700Bold',
  },
  info: {
    flex: 1,
  },
  kicker: {
    fontSize: 9,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.2,
  },
  title: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    marginTop: 2,
  },
  sub: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    marginTop: 2,
  },
  arrow: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
  },
});
