import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
} from 'react-native';
import { safeImpact } from '../../src/utils/haptics';
import { useAppStore } from '../../src/store/useAppStore';
import { useWealthStore } from '../../src/store/useWealthStore';
import { GlassCard } from '../../src/components/common/GlassCard';
import { LuxuryIcon } from '../../src/components/common/LuxuryIcon';
import { MarketTickerStrip } from '../../src/components/wealth/MarketTickerStrip';
import { GrowwHoldingsView } from '../../src/components/wealth/GrowwHoldingsView';
import { ActiveSipsView } from '../../src/components/wealth/ActiveSipsView';
import { WatchlistView } from '../../src/components/wealth/WatchlistView';
import { HoldingDetailModal } from '../../src/components/wealth/HoldingDetailModal';
import { AddHoldingModal } from '../../src/components/wealth/AddHoldingModal';
import { darkTheme, lightTheme, formatINR } from '../../src/theme/tokens';
import { AssetHolding, SalaryBuckets, WealthOwner } from '../../src/types';

export default function WealthScreen() {
  const {
    holdings,
    salary,
    updateTakeHomeSalary,
    updateSalaryBucket,
    themeMode,
    currentRole,
  } = useAppStore();
  const { initializeWealthStore, startQuotePolling } = useWealthStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const [activeMainTab, setActiveMainTab] = useState<'Portfolio' | 'Salary'>('Portfolio');
  const [portfolioSubTab, setPortfolioSubTab] = useState<
    'Holdings' | 'Active SIPs' | 'Watchlist'
  >('Holdings');
  const [activeOwnerFilter, setActiveOwnerFilter] = useState<WealthOwner>(
    currentRole === 'girlfriend' ? 'Girlfriend' : 'Mine'
  );
  const [selectedHolding, setSelectedHolding] = useState<AssetHolding | null>(null);
  const [isAddHoldingOpen, setIsAddHoldingOpen] = useState(false);
  const [addHoldingPrefill, setAddHoldingPrefill] = useState<{
    name: string;
    ticker: string;
  } | null>(null);

  useEffect(() => {
    initializeWealthStore();
    const stopPolling = startQuotePolling();
    return () => {
      stopPolling();
    };
  }, [initializeWealthStore, startQuotePolling]);

  useEffect(() => {
    setActiveOwnerFilter(currentRole === 'girlfriend' ? 'Girlfriend' : 'Mine');
  }, [currentRole]);

  const filteredHoldings = useMemo(() => {
    return holdings.filter((h) => {
      if (activeOwnerFilter === 'Both') return true;
      if (activeOwnerFilter === 'Mine') return h.owner === 'Mine';
      return h.owner === 'Girlfriend';
    });
  }, [holdings, activeOwnerFilter]);

  const ownerFilterForSips: 'Both' | 'Me' | 'Girlfriend' =
    activeOwnerFilter === 'Both'
      ? 'Both'
      : activeOwnerFilter === 'Mine'
      ? 'Me'
      : 'Girlfriend';

  // Salary calculations
  const totalAllocationPercent =
    salary.buckets.sips +
    salary.buckets.bills +
    salary.buckets.couplePool +
    salary.buckets.travel +
    salary.buckets.luxury;

  const getBucketAmount = (pct: number) => {
    return Math.round((salary.monthlyTakeHome * pct) / 100);
  };

  const handleStepBucket = (bucketKey: keyof SalaryBuckets, delta: number) => {
    safeImpact();
    const current = salary.buckets[bucketKey];
    updateSalaryBucket(bucketKey, current + delta);
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: themeMode === 'dark' ? theme.bgOuter : theme.bgApp },
      ]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* Main Tab Toggle: Portfolio vs Salary */}
        <View style={styles.tabToggleRow}>
          <View
            style={[
              styles.tabSwitchWrapper,
              {
                backgroundColor:
                  themeMode === 'dark'
                    ? 'rgba(20, 20, 29, 0.7)'
                    : 'rgba(255, 255, 255, 0.9)',
                borderColor: theme.borderGold,
              },
            ]}
          >
            {(['Portfolio', 'Salary'] as const).map((tab) => {
              const isSel = activeMainTab === tab;
              return (
                <TouchableOpacity
                  key={tab}
                  onPress={() => {
                    safeImpact();
                    setActiveMainTab(tab);
                  }}
                  style={[
                    styles.tabSwitchBtn,
                    isSel && {
                      backgroundColor: theme.gold,
                      shadowColor: theme.gold,
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.3,
                      shadowRadius: 4,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tabSwitchText,
                      {
                        color: isSel ? '#050508' : theme.textMuted,
                        fontFamily: isSel ? 'Inter_600SemiBold' : 'Inter_400Regular',
                      },
                    ]}
                  >
                    {tab === 'Portfolio' ? '💎 Wealth Portfolio' : '📑 Salary Allocation'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {activeMainTab === 'Portfolio' ? (
          /* ======================================================== */
          /* PORTFOLIO SUB-TAB                                        */
          /* ======================================================== */
          <View style={styles.portfolioContainer}>
            {/* Owner Switch: Both | Mine | Girlfriend */}
            <View style={styles.ownerSwitchRow}>
              {(['Both', 'Mine', 'Girlfriend'] as WealthOwner[]).map((owner) => {
                const isSel = activeOwnerFilter === owner;
                return (
                  <TouchableOpacity
                    key={owner}
                    onPress={() => {
                      safeImpact();
                      setActiveOwnerFilter(owner);
                    }}
                    style={[
                      styles.ownerPill,
                      isSel && {
                        backgroundColor:
                          owner === 'Girlfriend' ? theme.rose : theme.gold,
                        borderColor:
                          owner === 'Girlfriend' ? theme.rose : theme.gold,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.ownerText,
                        {
                          color: isSel ? '#050508' : theme.textMuted,
                          fontFamily: isSel ? 'Inter_600SemiBold' : 'Inter_400Regular',
                        },
                      ]}
                    >
                      {owner === 'Both' ? 'Both (Us)' : owner === 'Mine' ? 'Mine' : 'Girlfriend'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Live Market Ticker Strip (NIFTY 50 & SENSEX) */}
            <MarketTickerStrip />

            {/* Sub-Tabs: Holdings | Active SIPs | Watchlist */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.subTabsScroll}
            >
              {(['Holdings', 'Active SIPs', 'Watchlist'] as const).map((sub) => {
                const active = portfolioSubTab === sub;
                return (
                  <TouchableOpacity
                    key={sub}
                    activeOpacity={0.8}
                    onPress={() => {
                      safeImpact();
                      setPortfolioSubTab(sub);
                    }}
                    style={[
                      styles.subTabPill,
                      {
                        borderColor: active ? theme.gold : theme.borderGold,
                        backgroundColor: active
                          ? 'rgba(217, 185, 120, 0.16)'
                          : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.subTabText,
                        { color: active ? theme.gold : theme.textMuted },
                      ]}
                    >
                      {sub}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {portfolioSubTab === 'Holdings' && (
              <GrowwHoldingsView
                holdings={filteredHoldings}
                ownerFilter={ownerFilterForSips}
                onSelectHolding={(h) => setSelectedHolding(h)}
                onOpenAddModal={() => {
                  setAddHoldingPrefill(null);
                  setIsAddHoldingOpen(true);
                }}
              />
            )}

            {portfolioSubTab === 'Active SIPs' && (
              <ActiveSipsView
                ownerFilter={ownerFilterForSips}
                onOpenAddHoldingPrefill={(prefill) => {
                  setAddHoldingPrefill(prefill);
                  setIsAddHoldingOpen(true);
                }}
              />
            )}

            {portfolioSubTab === 'Watchlist' && (
              <WatchlistView
                onOpenAddHoldingPrefill={(prefill) => {
                  setAddHoldingPrefill(prefill);
                  setIsAddHoldingOpen(true);
                }}
              />
            )}
          </View>
        ) : (
          /* ======================================================== */
          /* SALARY SUB-TAB                                           */
          /* ======================================================== */
          <View style={styles.salaryContainer}>
            {/* Take-Home Salary Hero Input */}
            <GlassCard
              borderRadius={24}
              borderColor={theme.borderGold}
              style={styles.salaryHeroCard}
            >
              <View style={styles.salaryHeroInner}>
                <Text style={[styles.salaryHeroLabel, { color: theme.textMuted }]}>
                  MONTHLY TAKE-HOME COUPLE SALARY (₹)
                </Text>

                <View style={styles.salaryInputRow}>
                  <Text style={[styles.salarySymbol, { color: theme.gold }]}>₹</Text>
                  <TextInput
                    value={salary.monthlyTakeHome.toString()}
                    onChangeText={(txt) => {
                      const num = parseInt(txt, 10);
                      updateTakeHomeSalary(isNaN(num) ? 0 : num);
                    }}
                    keyboardType="numeric"
                    style={[styles.salaryInput, { color: theme.textMain }]}
                  />
                </View>

                {/* Allocation % Badge */}
                <View style={styles.allocationBadgeRow}>
                  <View
                    style={[
                      styles.allocBadge,
                      {
                        backgroundColor:
                          totalAllocationPercent === 100
                            ? 'rgba(52, 211, 153, 0.2)'
                            : totalAllocationPercent > 100
                            ? 'rgba(251, 113, 133, 0.2)'
                            : 'rgba(217, 185, 120, 0.2)',
                        borderColor:
                          totalAllocationPercent === 100
                            ? theme.emerald
                            : totalAllocationPercent > 100
                            ? theme.coral
                            : theme.gold,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.allocBadgeText,
                        {
                          color:
                            totalAllocationPercent === 100
                              ? theme.emerald
                              : totalAllocationPercent > 100
                              ? theme.coral
                              : theme.goldBright,
                        },
                      ]}
                    >
                      {totalAllocationPercent}% Allocated{' '}
                      {totalAllocationPercent === 100
                        ? '✨ Perfect 100%'
                        : totalAllocationPercent > 100
                        ? `(Over by ${totalAllocationPercent - 100}%)`
                        : `(Under by ${100 - totalAllocationPercent}%)`}
                    </Text>
                  </View>
                </View>
              </View>
            </GlassCard>

            {/* 5 Interactive Range Slider Buckets */}
            <Text style={[styles.bucketListHeading, { color: theme.gold }]}>
              5 ALLOCATION BUCKETS
            </Text>

            <View style={styles.bucketsList}>
              {[
                {
                  key: 'sips' as keyof SalaryBuckets,
                  title: 'Investments & SIPs',
                  icon: 'wealth',
                  color: theme.gold,
                  tagline: 'Compounding couple wealth & mutual funds',
                },
                {
                  key: 'bills' as keyof SalaryBuckets,
                  title: 'Fixed Bills & Living',
                  icon: 'clock',
                  color: theme.goldBright,
                  tagline: 'Rent, maintenance, utilities & groceries',
                },
                {
                  key: 'couplePool' as keyof SalaryBuckets,
                  title: 'Shared Couple Pool',
                  icon: 'heart',
                  color: theme.rose,
                  tagline: 'Romantic dining, dates & joint fun',
                },
                {
                  key: 'travel' as keyof SalaryBuckets,
                  title: 'Travel & Getaways',
                  icon: 'sparkle',
                  color: theme.emerald,
                  tagline: 'Luxury retreats, flights & vacations',
                },
                {
                  key: 'luxury' as keyof SalaryBuckets,
                  title: 'Personal Luxury',
                  icon: 'spend',
                  color: theme.coral,
                  tagline: 'Gifts, wardrobe & guilt-free desires',
                },
              ].map((bucket) => {
                const percent = salary.buckets[bucket.key];
                const amount = getBucketAmount(percent);

                return (
                  <GlassCard
                    key={bucket.key}
                    borderRadius={20}
                    borderColor={theme.borderGold}
                    style={styles.bucketCard}
                  >
                    <View style={styles.bucketInner}>
                      <View style={styles.bucketTopRow}>
                        <View style={styles.bucketTitleGroup}>
                          <LuxuryIcon
                            name={bucket.icon as any}
                            size={16}
                            strokeColor={bucket.color}
                          />
                          <View>
                            <Text
                              style={[
                                styles.bucketTitle,
                                { color: theme.textMain },
                              ]}
                            >
                              {bucket.title}
                            </Text>
                            <Text
                              style={[
                                styles.bucketTagline,
                                { color: theme.textMuted },
                              ]}
                            >
                              {bucket.tagline}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.bucketAmountGroup}>
                          <Text
                            style={[
                              styles.bucketAmount,
                              { color: theme.goldBright },
                            ]}
                          >
                            {formatINR(amount)}
                          </Text>
                          <Text
                            style={[
                              styles.bucketPercentText,
                              { color: theme.textMuted },
                            ]}
                          >
                            {percent}%
                          </Text>
                        </View>
                      </View>

                      {/* Interactive Visual Bar */}
                      <View style={styles.sliderTrack}>
                        <View
                          style={[
                            styles.sliderFill,
                            {
                              width: `${Math.min(100, Math.max(1, percent))}%`,
                              backgroundColor: bucket.color,
                            },
                          ]}
                        />
                      </View>

                      {/* Stepper Buttons (-5%, -1%, +1%, +5%) */}
                      <View style={styles.stepperRow}>
                        <TouchableOpacity
                          onPress={() => handleStepBucket(bucket.key, -5)}
                          style={[styles.stepBtn, { borderColor: theme.borderGold }]}
                        >
                          <Text style={[styles.stepBtnText, { color: theme.textMuted }]}>
                            -5%
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => handleStepBucket(bucket.key, -1)}
                          style={[styles.stepBtn, { borderColor: theme.borderGold }]}
                        >
                          <Text style={[styles.stepBtnText, { color: theme.textMuted }]}>
                            -1%
                          </Text>
                        </TouchableOpacity>

                        <Text style={[styles.currentPctPill, { color: theme.textMain }]}>
                          {percent}%
                        </Text>

                        <TouchableOpacity
                          onPress={() => handleStepBucket(bucket.key, 1)}
                          style={[styles.stepBtn, { borderColor: theme.borderGold }]}
                        >
                          <Text style={[styles.stepBtnText, { color: theme.gold }]}>
                            +1%
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => handleStepBucket(bucket.key, 5)}
                          style={[styles.stepBtn, { borderColor: theme.borderGold }]}
                        >
                          <Text style={[styles.stepBtnText, { color: theme.gold }]}>
                            +5%
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </GlassCard>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Holding Detail Bottom Sheet */}
      <HoldingDetailModal
        visible={selectedHolding !== null}
        holding={selectedHolding}
        onClose={() => setSelectedHolding(null)}
      />

      {/* Add Stock / ETF / MF Modal */}
      <AddHoldingModal
        visible={isAddHoldingOpen}
        prefill={addHoldingPrefill}
        onClose={() => {
          setIsAddHoldingOpen(false);
          setAddHoldingPrefill(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  subTabsScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  subTabPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  subTabText: {
    fontSize: 13,
    fontWeight: '600',
  },
  safeArea: {
    flex: 1,
    paddingTop:
      Platform.OS === 'web'
        ? ('env(safe-area-inset-top, 0px)' as any)
        : Platform.OS === 'android'
          ? 30
          : 0,
  },
  scroll: {
    paddingBottom: 110, // above floating tab dock
  },
  tabToggleRow: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  tabSwitchWrapper: {
    flexDirection: 'row',
    borderRadius: 22,
    padding: 4,
    borderWidth: 1,
  },
  tabSwitchBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabSwitchText: {
    fontSize: 13,
  },
  portfolioContainer: {
    paddingTop: 4,
  },
  ownerSwitchRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginVertical: 8,
  },
  ownerPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.2)',
    backgroundColor: 'rgba(20, 20, 29, 0.5)',
    alignItems: 'center',
  },
  ownerText: {
    fontSize: 12,
  },
  sideBySideRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginVertical: 6,
  },
  halfCol: {
    flex: 1,
  },
  awarenessCard: {
    width: '100%',
  },
  awarenessInner: {
    padding: 14,
    gap: 4,
  },
  cardHeaderSmall: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ownerTag: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.2,
  },
  awarenessTotal: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  sipSubline: {
    marginTop: 2,
  },
  sipLabel: {
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
  },
  bannerOuter: {
    paddingHorizontal: 20,
    marginVertical: 10,
  },
  bannerCard: {
    width: '100%',
  },
  bannerInner: {
    padding: 18,
  },
  bannerTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  bannerSubtitle: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.5,
  },
  heroValRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 4,
  },
  heroValCurrency: {
    fontSize: 22,
    fontFamily: 'CormorantGaramond_600SemiBold',
    marginRight: 4,
  },
  heroValText: {
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
  },
  addAssetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  addAssetBtnText: {
    color: '#050508',
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  sipFocusStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginVertical: 12,
  },
  sipStripLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sipStripTitle: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  sipStripAmount: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
  },
  categoryGridOuter: {
    paddingHorizontal: 20,
    marginVertical: 10,
  },
  catGridHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  catGridTitle: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.5,
  },
  resetFilterText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  cards2x2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  grid2Col: {
    width: '48.5%',
  },
  catTile: {
    width: '100%',
  },
  tileContent: {
    padding: 12,
    gap: 3,
  },
  tileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tileCatName: {
    fontSize: 13,
  },
  primaryBadge: {
    backgroundColor: 'rgba(217, 185, 120, 0.2)',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 8,
  },
  primaryBadgeText: {
    color: '#F3D9A4',
    fontSize: 9,
    fontFamily: 'Inter_600SemiBold',
  },
  tileVal: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  tileSub: {
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
  },
  holdingsSection: {
    paddingHorizontal: 20,
    marginTop: 10,
  },
  holdingsHeader: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  holdingsList: {
    gap: 10,
  },
  holdingCard: {
    width: '100%',
  },
  holdingInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
  },
  holdingLeft: {
    flex: 1,
    gap: 3,
  },
  holdingTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  platformBadge: {
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  platformBadgeText: {
    fontSize: 9,
    fontFamily: 'Inter_600SemiBold',
  },
  ownerBadge: {
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  ownerBadgeText: {
    fontSize: 9,
    fontFamily: 'Inter_600SemiBold',
  },
  sipPill: {
    fontSize: 10,
    fontFamily: 'Inter_500Medium',
  },
  holdingName: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    marginTop: 2,
  },
  holdingUnits: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
  },
  holdingRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  holdingTotal: {
    fontSize: 15,
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
  },
  dayChangeText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  delHoldingBtn: {
    padding: 2,
  },
  salaryContainer: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  salaryHeroCard: {
    width: '100%',
  },
  salaryHeroInner: {
    padding: 20,
    alignItems: 'center',
  },
  salaryHeroLabel: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  salaryInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  salarySymbol: {
    fontSize: 32,
    fontFamily: 'CormorantGaramond_600SemiBold',
    marginRight: 6,
  },
  salaryInput: {
    fontSize: 36,
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
    minWidth: 160,
    textAlign: 'center',
  },
  allocationBadgeRow: {
    marginTop: 12,
  },
  allocBadge: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  allocBadgeText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  bucketListHeading: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.5,
    marginTop: 20,
    marginBottom: 10,
  },
  bucketsList: {
    gap: 12,
  },
  bucketCard: {
    width: '100%',
  },
  bucketInner: {
    padding: 16,
    gap: 10,
  },
  bucketTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  bucketTitleGroup: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    flex: 1,
  },
  bucketTitle: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  bucketTagline: {
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  bucketAmountGroup: {
    alignItems: 'flex-end',
  },
  bucketAmount: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
  },
  bucketPercentText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  sliderTrack: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    borderRadius: 3,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
  },
  stepBtn: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: 'rgba(20, 20, 29, 0.5)',
  },
  stepBtnText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  currentPctPill: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
    marginHorizontal: 4,
    fontVariant: ['tabular-nums'],
  },
});
