import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { safeImpact } from '../../utils/haptics';
import { useAppStore } from '../../store/useAppStore';
import { useAccountStore } from '../../store/useAccountStore';
import { GlassCard } from '../common/GlassCard';
import { BrandLogo, BrandAppKey } from '../common/BrandLogos';
import { LuxuryIcon } from '../common/LuxuryIcon';
import { formatINR, darkTheme, lightTheme } from '../../theme/tokens';

export const SpendSnapshot: React.FC = () => {
  const router = useRouter();
  const { expenses, themeMode, currentRole } = useAppStore();
  const { hideBalances } = useAccountStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  // Calculate Spend on Me vs Spend on Girlfriend
  let spentOnMe = 0;
  let spentOnGirlfriend = 0;
  const appCounts: Record<BrandAppKey, number> = {} as any;

  expenses.forEach((e) => {
    if (e.spentOn === 'Me') {
      spentOnMe += e.amount;
    } else if (e.spentOn === 'Girlfriend') {
      spentOnGirlfriend += e.amount;
    } else {
      spentOnMe += e.amount / 2;
      spentOnGirlfriend += e.amount / 2;
    }

    appCounts[e.appKey] = (appCounts[e.appKey] || 0) + e.amount;
  });

  const totalSpend = spentOnMe + spentOnGirlfriend;
  const mySpend = currentRole === 'girlfriend' ? spentOnGirlfriend : spentOnMe;
  const partnerSpend = currentRole === 'girlfriend' ? spentOnMe : spentOnGirlfriend;
  const mePercent = totalSpend > 0 ? Math.round((mySpend / totalSpend) * 100) : 50;
  const gfPercent = 100 - mePercent;

  // Top 4 apps
  const sortedApps = (Object.keys(appCounts) as BrandAppKey[])
    .sort((a, b) => appCounts[b] - appCounts[a])
    .slice(0, 4);

  const fallbackTopApps: BrandAppKey[] = ['swiggy', 'uber', 'blinkit', 'movies'];
  const displayApps = sortedApps.length >= 4 ? sortedApps : fallbackTopApps;

  const handleNavigateSpend = () => {
    safeImpact();
    router.push('/(tabs)/spend');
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
          onPress={handleNavigateSpend}
          style={styles.innerContent}
        >
          {/* Header */}
          <View style={styles.topRow}>
            <View style={styles.headerLeft}>
              <LuxuryIcon name="spend" size={16} focused />
              <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>
                MONTHLY SPEND SNAPSHOT
              </Text>
            </View>
            <View style={styles.seeAll}>
              <Text style={[styles.seeAllText, { color: theme.gold }]}>
                Full Ledger
              </Text>
              <LuxuryIcon
                name="chevron-right"
                size={14}
                strokeColor={theme.gold}
              />
            </View>
          </View>

          {/* Total Spend Figure */}
          <View style={styles.totalRow}>
            <Text style={[styles.currency, { color: theme.gold }]}>₹</Text>
            <Text style={[styles.totalAmount, { color: theme.textMain }]}>
              {hideBalances ? '••,•••' : Math.round(totalSpend).toLocaleString('en-IN')}
            </Text>
            <Text style={[styles.monthLabel, { color: theme.textMuted }]}>
              this month
            </Text>
          </View>

          {/* Progress Bar comparing Me vs Girlfriend */}
          <View style={styles.barContainer}>
            <View
              style={[
                styles.barSegment,
                {
                  width: `${mePercent}%`,
                  backgroundColor: theme.gold,
                  borderTopLeftRadius: 6,
                  borderBottomLeftRadius: 6,
                },
              ]}
            />
            <View
              style={[
                styles.barSegment,
                {
                  width: `${gfPercent}%`,
                  backgroundColor: theme.rose,
                  borderTopRightRadius: 6,
                  borderBottomRightRadius: 6,
                },
              ]}
            />
          </View>

          {/* Split Totals */}
          <View style={styles.splitLabels}>
            <View style={styles.splitItem}>
              <View
                style={[styles.legendDot, { backgroundColor: theme.gold }]}
              />
              <Text style={[styles.splitText, { color: theme.textMuted }]}>
                On Me ({mePercent}%):{' '}
                <Text style={{ color: theme.textMain, fontFamily: 'Inter_600SemiBold' }}>
                  {hideBalances ? '₹ •,•••' : formatINR(Math.round(mySpend))}
                </Text>
              </Text>
            </View>

            <View style={styles.splitItem}>
              <View
                style={[styles.legendDot, { backgroundColor: theme.rose }]}
              />
              <Text style={[styles.splitText, { color: theme.textMuted }]}>
                On Partner ({gfPercent}%):{' '}
                <Text style={{ color: theme.textMain, fontFamily: 'Inter_600SemiBold' }}>
                  {hideBalances ? '₹ •,•••' : formatINR(Math.round(partnerSpend))}
                </Text>
              </Text>
            </View>
          </View>

          {/* Top 4 Brand Logos */}
          <View style={styles.topAppsRow}>
            <Text style={[styles.topAppsTitle, { color: theme.textMuted }]}>
              TOP APPS:
            </Text>
            <View style={styles.logosList}>
              {displayApps.map((appKey) => (
                <BrandLogo key={appKey} appKey={appKey} size={28} />
              ))}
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
    marginBottom: 100, // accommodate floating tab dock
  },
  card: {
    width: '100%',
  },
  innerContent: {
    padding: 20,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.5,
  },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginVertical: 4,
  },
  currency: {
    fontSize: 22,
    fontFamily: 'CormorantGaramond_600SemiBold',
    marginRight: 4,
  },
  totalAmount: {
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  monthLabel: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginLeft: 8,
  },
  barContainer: {
    height: 8,
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 6,
    overflow: 'hidden',
    marginTop: 10,
    marginBottom: 12,
  },
  barSegment: {
    height: '100%',
  },
  splitLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  splitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  splitText: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    fontVariant: ['tabular-nums'],
  },
  topAppsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(217, 185, 120, 0.12)',
    paddingTop: 12,
  },
  topAppsTitle: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1,
  },
  logosList: {
    flexDirection: 'row',
    gap: 10,
  },
});
