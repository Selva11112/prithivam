import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import Svg, { Polyline, Line } from 'react-native-svg';
import { AssetHolding, HoldingAssetClass } from '../../types';
import { useAppStore } from '../../store/useAppStore';
import { useAccountStore } from '../../store/useAccountStore';
import { useWealthStore } from '../../store/useWealthStore';
import { darkTheme, lightTheme, typography } from '../../theme/tokens';
import { safeImpact } from '../../utils/haptics';

interface GrowwHoldingsViewProps {
  holdings: AssetHolding[];
  ownerFilter: 'Both' | 'Me' | 'Girlfriend';
  onSelectHolding: (holding: AssetHolding) => void;
  onOpenAddModal: () => void;
}

type FilterChip = {
  key: HoldingAssetClass;
  label: string;
};

const FILTER_CHIPS: FilterChip[] = [
  { key: 'STOCKS_ETFS', label: 'STOCKS & ETFs' },
  { key: 'US_STOCKS', label: 'US STOCKS' },
  { key: 'MUTUAL_FUNDS', label: 'MUTUAL FUNDS' },
];

type SortMode = 'Value' | 'Returns' | 'Name';

const formatCurrencyExact = (val: number): string => {
  const abs = Math.abs(val);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${val < 0 ? '-' : ''}₹${formatted}`;
};

const formatSignedCurrency = (val: number): string => {
  const abs = Math.abs(val);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${val >= 0 ? '+' : '-'}₹${formatted}`;
};

const MiniSparkline: React.FC<{ points: number[]; isUp: boolean }> = ({
  points,
  isUp,
}) => {
  const width = 56;
  const height = 24;
  const safePoints = points.length >= 2 ? points : [100, 100.5, 99.8, 101, 101.4];
  const min = Math.min(...safePoints);
  const max = Math.max(...safePoints);
  const span = max - min || 1;

  const coords = safePoints
    .map((p, i) => {
      const x = (i / (safePoints.length - 1)) * width;
      const y = height - 3 - ((p - min) / span) * (height - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const baselineY = (
    height -
    3 -
    ((safePoints[0] - min) / span) * (height - 6)
  ).toFixed(1);
  const stroke = isUp ? '#34D399' : '#FB7185';

  return (
    <Svg width={width} height={height}>
      <Line
        x1="0"
        y1={baselineY}
        x2={width}
        y2={baselineY}
        stroke="rgba(161, 161, 170, 0.35)"
        strokeWidth="1"
        strokeDasharray="2,2"
      />
      <Polyline
        fill="none"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
    </Svg>
  );
};

const HoldingRow = React.memo<{
  holding: AssetHolding;
  shares: number;
  invested: number;
  currentVal: number;
  dayPnl: number;
  dayPnlPct: number;
  totalPnl: number;
  sparkline: number[];
  ownerFilter: 'Both' | 'Me' | 'Girlfriend';
  hideBalances: boolean;
  rightMode: 'current' | 'pnl';
  isLast: boolean;
  textMain: string;
  textMuted: string;
  onSelect: (holding: AssetHolding) => void;
}>(({
  holding,
  shares,
  invested,
  currentVal,
  dayPnl,
  dayPnlPct,
  totalPnl,
  sparkline,
  ownerFilter,
  hideBalances,
  rightMode,
  isLast,
  textMain,
  textMuted,
  onSelect,
}) => {
  const isUp = totalPnl >= 0;
  const dayUp = dayPnl >= 0;

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={() => {
        safeImpact();
        onSelect(holding);
      }}
      style={[
        styles.holdingRow,
        !isLast && {
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(217, 185, 120, 0.14)',
        },
      ]}
    >
      <View style={styles.rowLeft}>
        <Text numberOfLines={1} style={[styles.holdingName, { color: textMain }]}>
          {holding.name}
        </Text>
        <Text style={[styles.holdingShares, { color: textMuted }]}>
          {Number.isInteger(shares) ? shares : shares.toFixed(2)} shares
          {ownerFilter === 'Both'
            ? ` · ${holding.owner === 'Mine' ? 'Mine' : 'Partner'}`
            : ''}
        </Text>
      </View>

      <View style={styles.rowCenter}>
        <MiniSparkline points={sparkline} isUp={dayUp} />
      </View>

      <View style={styles.rowRight}>
        {rightMode === 'current' ? (
          <>
            <Text
              style={[
                styles.rowPrimaryVal,
                { color: isUp ? '#34D399' : '#FB7185' },
                typography.tabularNums,
              ]}
            >
              {hideBalances ? '₹ ••••' : formatCurrencyExact(currentVal)}
            </Text>
            <Text
              style={[
                styles.rowSubVal,
                { color: textMuted },
                typography.tabularNums,
              ]}
            >
              {hideBalances ? '(••••)' : `(${formatCurrencyExact(invested)})`}
            </Text>
          </>
        ) : (
          <>
            <Text
              style={[
                styles.rowPrimaryVal,
                { color: isUp ? '#34D399' : '#FB7185' },
                typography.tabularNums,
              ]}
            >
              {hideBalances ? '••••' : formatSignedCurrency(totalPnl)}
            </Text>
            <Text
              style={[
                styles.rowSubVal,
                { color: dayUp ? '#34D399' : '#FB7185' },
                typography.tabularNums,
              ]}
            >
              {hideBalances
                ? '(••%)'
                : `${dayUp ? '+' : ''}${dayPnlPct.toFixed(2)}% 1D`}
            </Text>
          </>
        )}
      </View>
    </TouchableOpacity>
  );
});

export const GrowwHoldingsView: React.FC<GrowwHoldingsViewProps> = ({
  holdings,
  ownerFilter,
  onSelectHolding,
  onOpenAddModal,
}) => {
  const { themeMode } = useAppStore();
  const { hideBalances, updateAccountPrefs } = useAccountStore();
  const { quotes, isRefreshingQuotes, refreshMarketQuotes } = useWealthStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const [assetFilter, setAssetFilter] = useState<HoldingAssetClass>('STOCKS_ETFS');
  const [sortMode, setSortMode] = useState<SortMode>('Value');
  const [rightMode, setRightMode] = useState<'current' | 'pnl'>('current');

  const classifyHolding = (h: AssetHolding): HoldingAssetClass => {
    if (h.assetClass) return h.assetClass;
    if (h.category === 'SIPs') return 'MUTUAL_FUNDS';
    return 'STOCKS_ETFS';
  };

  const filtered = useMemo(() => {
    return holdings.filter((h) => classifyHolding(h) === assetFilter);
  }, [holdings, assetFilter]);

  const enriched = useMemo(() => {
    return filtered.map((h) => {
      const shares = h.shares ?? h.units;
      const invested = h.investedAmount;
      const quote = h.ticker ? quotes[h.ticker] : undefined;
      const mktPrice = quote?.price ?? h.lastPrice ?? h.currentPrice;
      const prevClose = quote?.prevClose ?? h.prevClose ?? mktPrice;
      const currentVal = shares * mktPrice;
      const dayPnl = shares * (mktPrice - prevClose);
      const dayPnlPct = prevClose > 0 ? ((mktPrice - prevClose) / prevClose) * 100 : 0;
      const totalPnl = currentVal - invested;
      const totalPnlPct = invested > 0 ? (totalPnl / invested) * 100 : 0;
      const sparkline = quote?.sparkline?.length ? quote.sparkline : h.sparkline || [];

      return {
        holding: h,
        shares,
        invested,
        mktPrice,
        currentVal,
        dayPnl,
        dayPnlPct,
        totalPnl,
        totalPnlPct,
        sparkline,
      };
    });
  }, [filtered, quotes]);

  const sorted = useMemo(() => {
    const copy = [...enriched];
    if (sortMode === 'Value') {
      copy.sort((a, b) => b.currentVal - a.currentVal);
    } else if (sortMode === 'Returns') {
      copy.sort((a, b) => b.totalPnl - a.totalPnl);
    } else {
      copy.sort((a, b) => a.holding.name.localeCompare(b.holding.name));
    }
    return copy;
  }, [enriched, sortMode]);

  const summary = useMemo(() => {
    let totalInvested = 0;
    let totalCurrent = 0;
    let totalDayPnl = 0;
    let totalPrevVal = 0;

    for (const item of enriched) {
      totalInvested += item.invested;
      totalCurrent += item.currentVal;
      totalDayPnl += item.dayPnl;
      totalPrevVal += item.currentVal - item.dayPnl;
    }

    const totalReturns = totalCurrent - totalInvested;
    const totalReturnsPct = totalInvested > 0 ? (totalReturns / totalInvested) * 100 : 0;
    const dayReturnsPct = totalPrevVal > 0 ? (totalDayPnl / totalPrevVal) * 100 : 0;

    return {
      totalInvested,
      totalCurrent,
      totalReturns,
      totalReturnsPct,
      totalDayPnl,
      dayReturnsPct,
    };
  }, [enriched]);

  const cycleSort = () => {
    safeImpact();
    setSortMode((prev) =>
      prev === 'Value' ? 'Returns' : prev === 'Returns' ? 'Name' : 'Value'
    );
  };

  const dayPositive = summary.totalDayPnl >= 0;
  const totalPositive = summary.totalReturns >= 0;

  return (
    <View style={styles.container}>
      {/* Asset Class Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipScroll}
      >
        {FILTER_CHIPS.map((chip) => {
          const active = assetFilter === chip.key;
          return (
            <TouchableOpacity
              key={chip.key}
              activeOpacity={0.8}
              onPress={() => {
                safeImpact();
                setAssetFilter(chip.key);
              }}
              style={[
                styles.filterChip,
                {
                  borderColor: active ? theme.gold : theme.borderGold,
                  backgroundColor: active
                    ? 'rgba(217, 185, 120, 0.16)'
                    : 'rgba(20, 20, 29, 0.55)',
                },
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  { color: active ? theme.gold : theme.textMuted },
                ]}
              >
                {chip.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Hero Summary Card */}
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor:
              themeMode === 'dark'
                ? 'rgba(20, 20, 29, 0.88)'
                : 'rgba(255, 255, 255, 0.94)',
            borderColor: theme.borderGold,
          },
        ]}
      >
        <View style={styles.heroTopRow}>
          <View style={styles.heroValueCol}>
            <Text style={[styles.holdingsCountLabel, { color: theme.textMuted }]}>
              HOLDINGS ({sorted.length})
            </Text>
            <Text
              style={[
                styles.heroValueText,
                { color: theme.textMain },
                typography.tabularNums,
              ]}
            >
              {hideBalances ? '₹ ••,•••.••' : formatCurrencyExact(summary.totalCurrent)}
            </Text>
          </View>

          <View style={styles.heroActionRow}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                safeImpact();
                updateAccountPrefs({ hideBalances: !hideBalances });
              }}
              style={[styles.iconBtn, { borderColor: theme.borderGold }]}
              accessibilityLabel="Toggle balance visibility"
            >
              <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                {hideBalances ? '🙈' : '👁'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                safeImpact();
                refreshMarketQuotes();
              }}
              style={[styles.iconBtn, { borderColor: theme.borderGold }]}
              accessibilityLabel="Refresh live prices"
            >
              <Text style={{ color: theme.gold, fontSize: 14, fontWeight: '700' }}>
                {isRefreshingQuotes ? '…' : '↻'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                safeImpact();
                onOpenAddModal();
              }}
              style={[styles.addBtn, { backgroundColor: theme.gold }]}
            >
              <Text style={styles.addBtnText}>+ Add</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View
          style={[
            styles.dashedDivider,
            { borderColor: 'rgba(217, 185, 120, 0.22)' },
          ]}
        />

        <View style={styles.metricsStack}>
          <View style={styles.metricRow}>
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>
              1D returns
            </Text>
            <Text
              style={[
                styles.metricVal,
                { color: dayPositive ? '#34D399' : '#FB7185' },
                typography.tabularNums,
              ]}
            >
              {hideBalances
                ? '••••'
                : `${formatSignedCurrency(summary.totalDayPnl)} (${
                    summary.dayReturnsPct >= 0 ? '+' : ''
                  }${summary.dayReturnsPct.toFixed(2)}%)`}
            </Text>
          </View>

          <View style={styles.metricRow}>
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>
              Total returns
            </Text>
            <Text
              style={[
                styles.metricVal,
                { color: totalPositive ? '#34D399' : '#FB7185' },
                typography.tabularNums,
              ]}
            >
              {hideBalances
                ? '••••'
                : `${formatSignedCurrency(summary.totalReturns)} (${
                    summary.totalReturnsPct >= 0 ? '+' : ''
                  }${summary.totalReturnsPct.toFixed(2)}%)`}
            </Text>
          </View>

          <View style={styles.metricRow}>
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>
              Invested
            </Text>
            <Text
              style={[
                styles.metricVal,
                { color: theme.textMain },
                typography.tabularNums,
              ]}
            >
              {hideBalances ? '₹ ••,•••' : formatCurrencyExact(summary.totalInvested)}
            </Text>
          </View>
        </View>
      </View>

      {/* Row Header Bar: Sort ≡ & Current (Invested) */}
      <View style={styles.listHeaderBar}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={cycleSort}
          style={styles.sortPill}
        >
          <Text style={[styles.sortText, { color: theme.textMuted }]}>
            Sort: {sortMode} ≡
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => {
            safeImpact();
            setRightMode((prev) => (prev === 'current' ? 'pnl' : 'current'));
          }}
        >
          <Text style={[styles.headerRightText, { color: theme.textMuted }]}>
            {rightMode === 'current' ? 'Current (Invested)' : 'Total P&L (1D)'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Holdings List */}
      {sorted.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            {
              borderColor: theme.borderGold,
              backgroundColor: 'rgba(20, 20, 29, 0.55)',
            },
          ]}
        >
          <Text style={[styles.emptyTitle, { color: theme.textMain }]}>
            No holdings in {FILTER_CHIPS.find((c) => c.key === assetFilter)?.label}
          </Text>
          <Text style={[styles.emptySub, { color: theme.textMuted }]}>
            Tap + Add above to log your first stock, ETF, or mutual fund.
          </Text>
        </View>
      ) : (
        <View
          style={[
            styles.listCard,
            {
              borderColor: theme.borderGold,
              backgroundColor:
                themeMode === 'dark'
                  ? 'rgba(20, 20, 29, 0.78)'
                  : 'rgba(255, 255, 255, 0.92)',
            },
          ]}
        >
          {sorted.map((item, idx) => (
            <HoldingRow
              key={item.holding.id}
              holding={item.holding}
              shares={item.shares}
              invested={item.invested}
              currentVal={item.currentVal}
              dayPnl={item.dayPnl}
              dayPnlPct={item.dayPnlPct}
              totalPnl={item.totalPnl}
              sparkline={item.sparkline}
              ownerFilter={ownerFilter}
              hideBalances={hideBalances}
              rightMode={rightMode}
              isLast={idx === sorted.length - 1}
              textMain={theme.textMain}
              textMuted={theme.textMuted}
              onSelect={onSelectHolding}
            />
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  chipScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  heroValueCol: {
    flex: 1,
    minWidth: 0,
  },
  holdingsCountLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  heroValueText: {
    fontSize: 28,
    fontWeight: '700',
    marginTop: 4,
  },
  heroActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    color: '#0A0A0F',
    fontSize: 12,
    fontWeight: '700',
  },
  dashedDivider: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
  },
  metricsStack: {
    gap: 6,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 12.5,
  },
  metricVal: {
    fontSize: 13,
    fontWeight: '600',
  },
  listHeaderBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  sortPill: {
    paddingVertical: 4,
  },
  sortText: {
    fontSize: 12,
    fontWeight: '600',
  },
  headerRightText: {
    fontSize: 12,
    fontWeight: '600',
  },
  listCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  holdingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 8,
  },
  rowLeft: {
    flex: 1,
    minWidth: 0,
  },
  holdingName: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  holdingShares: {
    fontSize: 12,
    marginTop: 3,
  },
  rowCenter: {
    width: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowRight: {
    alignItems: 'flex-end',
    minWidth: 88,
  },
  rowPrimaryVal: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  rowSubVal: {
    fontSize: 12,
    marginTop: 2,
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: 'center',
  },
});
