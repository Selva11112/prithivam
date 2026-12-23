import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { safeImpact } from '../../utils/haptics';
import { useAppStore } from '../../store/useAppStore';
import { useAccountStore } from '../../store/useAccountStore';
import { GlassCard } from '../common/GlassCard';
import { LuxuryIcon } from '../common/LuxuryIcon';
import { formatINR, darkTheme, lightTheme } from '../../theme/tokens';

export const WealthPulseCard: React.FC = () => {
  const router = useRouter();
  const {
    holdings,
    marketTickOffset,
    isMarketLive,
    toggleMarketLive,
    incrementMarketTick,
    themeMode,
  } = useAppStore();
  const { hideBalances } = useAccountStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  // 3-second simulated live market ticker
  useEffect(() => {
    if (!isMarketLive) return;
    const interval = setInterval(() => {
      incrementMarketTick();
    }, 3000);
    return () => clearInterval(interval);
  }, [isMarketLive]);

  // Compute total portfolio value
  const baseNetWorth = holdings.reduce(
    (acc, h) => acc + h.units * h.currentPrice,
    0
  );
  const liveNetWorth = baseNetWorth + marketTickOffset;

  // Day P&L
  const baseInvested = holdings.reduce((acc, h) => acc + h.investedAmount, 0);
  const dayGain = Math.round(liveNetWorth * 0.0124 + marketTickOffset);
  const dayGainPercent = ((dayGain / (liveNetWorth || 1)) * 100).toFixed(2);

  const handleCardPress = () => {
    safeImpact();
    router.push('/(tabs)/wealth');
  };

  const handleToggleMarket = () => {
    safeImpact();
    toggleMarketLive();
  };

  return (
    <View style={styles.outerWrapper}>
      <GlassCard
        borderRadius={24}
        borderColor={theme.borderGold}
        style={styles.card}
      >
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={handleCardPress}
          style={styles.cardInner}
        >
          {/* Card Top Row */}
          <View style={styles.topRow}>
            <View style={styles.tagGroup}>
              <LuxuryIcon name="wealth" size={16} focused />
              <Text style={[styles.cardTitle, { color: theme.textMuted }]}>
                COMBINED NET WORTH
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleToggleMarket}
              style={[
                styles.liveBadge,
                {
                  backgroundColor: isMarketLive
                    ? 'rgba(52, 211, 153, 0.15)'
                    : 'rgba(154, 152, 166, 0.15)',
                  borderColor: isMarketLive
                    ? 'rgba(52, 211, 153, 0.4)'
                    : 'rgba(154, 152, 166, 0.3)',
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: isMarketLive ? theme.emerald : theme.textMuted,
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  {
                    color: isMarketLive ? theme.emerald : theme.textMuted,
                  },
                ]}
              >
                {isMarketLive ? 'Live Ticker' : 'Paused'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Amount Display */}
          <View style={styles.amountContainer}>
            <Text style={[styles.currencySymbol, { color: theme.gold }]}>₹</Text>
            <Text style={[styles.netWorthAmount, { color: theme.textMain }]}>
              {hideBalances ? '••,••,•••' : Math.round(liveNetWorth).toLocaleString('en-IN')}
            </Text>
          </View>

          {/* Sparkline & Day P&L Row */}
          <View style={styles.bottomRow}>
            <View style={styles.pnlContainer}>
              <View style={styles.pnlBadge}>
                <LuxuryIcon name="trending" size={14} strokeColor={theme.emerald} />
                <Text style={[styles.pnlText, { color: theme.emerald }]}>
                  {hideBalances ? '+₹ •,••• (••%)' : `+${formatINR(dayGain)} (${dayGainPercent}%)`}
                </Text>
              </View>
              <Text style={[styles.todayLabel, { color: theme.textMuted }]}>
                Today's Couple Gain
              </Text>
            </View>

            {/* Mini Sparkline SVG */}
            <View style={styles.sparklineContainer}>
              <Svg width={100} height={36} viewBox="0 0 100 36">
                <Defs>
                  <LinearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor="#34D399" stopOpacity="0.4" />
                    <Stop offset="100%" stopColor="#34D399" stopOpacity="0.0" />
                  </LinearGradient>
                </Defs>
                <Path
                  d="M0 28 Q 18 32, 28 22 T 52 18 T 76 10 T 100 4 L 100 36 L 0 36 Z"
                  fill="url(#sparkGrad)"
                />
                <Path
                  d="M0 28 Q 18 32, 28 22 T 52 18 T 76 10 T 100 4"
                  stroke="#34D399"
                  strokeWidth="2"
                  fill="none"
                />
              </Svg>
            </View>
          </View>
        </TouchableOpacity>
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
  cardInner: {
    padding: 20,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tagGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.5,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    fontFamily: 'Inter_500Medium',
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginVertical: 6,
  },
  currencySymbol: {
    fontSize: 26,
    fontFamily: 'CormorantGaramond_600SemiBold',
    marginRight: 4,
  },
  netWorthAmount: {
    fontSize: 34,
    fontFamily: 'Inter_700Bold',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 8,
  },
  pnlContainer: {
    flexDirection: 'column',
    gap: 4,
  },
  pnlBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pnlText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    fontVariant: ['tabular-nums'],
  },
  todayLabel: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
  },
  sparklineContainer: {
    alignItems: 'flex-end',
  },
});
