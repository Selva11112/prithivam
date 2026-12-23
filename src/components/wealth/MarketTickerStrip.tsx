import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAppStore } from '../../store/useAppStore';
import { useWealthStore } from '../../store/useWealthStore';
import { darkTheme, lightTheme, typography } from '../../theme/tokens';
import { safeImpact } from '../../utils/haptics';

export const MarketTickerStrip: React.FC = () => {
  const { themeMode } = useAppStore();
  const { quotes, isRefreshingQuotes, refreshMarketQuotes } = useWealthStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const indices = [
    { key: '^NSEI', label: 'NIFTY 50' },
    { key: '^BSESN', label: 'SENSEX' },
  ];

  const sampleQuote = quotes['^NSEI'];
  const isLive = Boolean(sampleQuote?.isLive);

  return (
    <View style={styles.container}>
      <View style={styles.topStatusRow}>
        <Text style={[styles.marketLabel, { color: theme.textMuted }]}>
          MARKET PULSE
        </Text>
        <TouchableOpacity
          onPress={() => {
            safeImpact();
            refreshMarketQuotes();
          }}
          style={[styles.statusPill, { borderColor: theme.borderGold }]}
        >
          <View
            style={[
              styles.dot,
              { backgroundColor: isLive ? theme.emerald : theme.gold },
            ]}
          />
          <Text style={[styles.statusTxt, { color: theme.textMuted }]}>
            {isRefreshingQuotes
              ? 'Updating…'
              : isLive
                ? 'Live'
                : `Cached · ${sampleQuote?.updatedAt || 'Now'}`}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.indicesRow}>
        {indices.map((idx) => {
          const q = quotes[idx.key];
          const price = q?.price ?? 0;
          const pct = q?.dayChangePct ?? 0;
          const isUp = pct >= 0;
          return (
            <View
              key={idx.key}
              style={[
                styles.tickerPill,
                {
                  borderColor: theme.borderGold,
                  backgroundColor:
                    themeMode === 'dark'
                      ? 'rgba(20, 20, 29, 0.78)'
                      : 'rgba(255, 255, 255, 0.92)',
                },
              ]}
            >
              <View style={styles.tickerTop}>
                <Text style={[styles.indexName, { color: theme.textMuted }]}>
                  {idx.label}
                </Text>
                <View
                  style={[
                    styles.changeBadge,
                    {
                      backgroundColor: isUp
                        ? 'rgba(52, 211, 153, 0.14)'
                        : 'rgba(251, 113, 133, 0.14)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.changeText,
                      { color: isUp ? theme.emerald : theme.coral },
                      typography.tabularNums,
                    ]}
                  >
                    {isUp ? '+' : ''}
                    {pct.toFixed(2)}%
                  </Text>
                </View>
              </View>
              <Text style={[styles.indexPrice, { color: theme.textMain }, typography.tabularNums]}>
                {price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 8 },
  topStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  marketLabel: { fontSize: 10.5, fontFamily: 'Inter_600SemiBold', letterSpacing: 1 },
  indicesRow: { flexDirection: 'row', gap: 8 },
  tickerPill: {
    flex: 1,
    minWidth: 0,
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  tickerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 4,
  },
  indexName: { fontSize: 10, fontFamily: 'Inter_600SemiBold', letterSpacing: 0.7 },
  indexPrice: { fontSize: 14, fontFamily: 'Inter_700Bold' },
  changeBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  changeText: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: 'rgba(20, 20, 29, 0.55)',
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statusTxt: { fontSize: 10, fontFamily: 'Inter_500Medium' },
});
