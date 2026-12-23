import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Platform,
  Alert,
} from 'react-native';
import { safeImpact, safeNotification } from '../../src/utils/haptics';
import { useAppStore } from '../../src/store/useAppStore';
import { LogSpendModal } from '../../src/components/spend/LogSpendModal';
import { GlassCard } from '../../src/components/common/GlassCard';
import { BrandLogo, BrandAppKey, BRAND_REGISTRY } from '../../src/components/common/BrandLogos';
import { LuxuryIcon } from '../../src/components/common/LuxuryIcon';
import { darkTheme, lightTheme, formatINR } from '../../src/theme/tokens';
import { SpendCategory, SpendPersonFilter, ExpenseItem } from '../../src/types';

interface BigCategoryDef {
  category: SpendCategory;
  title: string;
  apps: BrandAppKey[];
  tagline: string;
}

const BIG_CATEGORIES: BigCategoryDef[] = [
  {
    category: 'Travel',
    title: 'Travel & Commute',
    apps: ['rapido', 'uber', 'ola', 'irctc', 'metro', 'redbus'],
    tagline: 'Uber, Rapido, Metro, Trains & Buses',
  },
  {
    category: 'Online Food',
    title: 'Online Food & Cafes',
    apps: ['swiggy', 'zomato', 'toing'],
    tagline: 'Swiggy, Zomato & Gourmet Dining',
  },
  {
    category: 'Quick Groceries',
    title: 'Quick Groceries & Fresh',
    apps: ['instamart', 'blinkit', 'zepto', 'flipkart_min', 'amazon_now'],
    tagline: 'Blinkit, Zepto, Instamart & Amazon',
  },
  {
    category: 'Outings & Dining',
    title: 'Outings & Fine Dining',
    apps: ['movies', 'dining_out'],
    tagline: 'Director’s Cut, Rooftops & Wine',
  },
];

export default function SpendScreen() {
  const { expenses, deleteExpense, themeMode, currentRole } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const [activePersonFilter, setActivePersonFilter] = useState<SpendPersonFilter>('Both');
  const [activeCategory, setActiveCategory] = useState<SpendCategory | null>(null);
  const [isLogModalOpen, setIsLogModalOpen] = useState<boolean>(false);

  // 1. Calculate Me vs Girlfriend Split for active filter
  let totalSpentOnMe = 0;
  let totalSpentOnGirlfriend = 0;

  expenses.forEach((e) => {
    if (e.spentOn === 'Me') {
      totalSpentOnMe += e.amount;
    } else if (e.spentOn === 'Girlfriend') {
      totalSpentOnGirlfriend += e.amount;
    } else {
      totalSpentOnMe += e.amount / 2;
      totalSpentOnGirlfriend += e.amount / 2;
    }
  });

  const totalAll = totalSpentOnMe + totalSpentOnGirlfriend;

  let activeTotal = totalAll;
  if (activePersonFilter === 'Me') {
    activeTotal = totalSpentOnMe;
  } else if (activePersonFilter === 'Girlfriend') {
    activeTotal = totalSpentOnGirlfriend;
  }

  const mePercent = totalAll > 0 ? Math.round((totalSpentOnMe / totalAll) * 100) : 50;
  const gfPercent = 100 - mePercent;

  // Filter expenses by person for category sums
  const matchesPersonFilter = (e: ExpenseItem) => {
    if (activePersonFilter === 'Both') return true;
    if (activePersonFilter === 'Me') return e.spentOn === 'Me' || e.spentOn === 'Both';
    if (activePersonFilter === 'Girlfriend') return e.spentOn === 'Girlfriend' || e.spentOn === 'Both';
    return true;
  };

  const getCategorySpend = (cat: SpendCategory) => {
    return expenses
      .filter((e) => e.category === cat && matchesPersonFilter(e))
      .reduce((sum, e) => {
        if (activePersonFilter === 'Both') return sum + e.amount;
        if (activePersonFilter === 'Me') {
          return sum + (e.spentOn === 'Both' ? e.amount / 2 : e.spentOn === 'Me' ? e.amount : 0);
        }
        if (activePersonFilter === 'Girlfriend') {
          return sum + (e.spentOn === 'Both' ? e.amount / 2 : e.spentOn === 'Girlfriend' ? e.amount : 0);
        }
        return sum + e.amount;
      }, 0);
  };

  const handleDeleteExpense = (id: string, title: string) => {
    safeImpact();
    Alert.alert(
      'Delete Expense',
      `Are you sure you want to delete "${title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteExpense(id);
            safeNotification();
          },
        },
      ]
    );
  };

  // Drill-Down Specific Metrics
  const activeCategoryDef = BIG_CATEGORIES.find((c) => c.category === activeCategory);
  const categoryExpenses = expenses.filter(
    (e) => e.category === activeCategory && matchesPersonFilter(e)
  );
  const categoryTotal = activeCategory ? getCategorySpend(activeCategory) : 0;

  // Compute spend per app in active category
  const appSpendMap: Record<string, number> = {};
  categoryExpenses.forEach((e) => {
    appSpendMap[e.appKey] = (appSpendMap[e.appKey] || 0) + e.amount;
  });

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
        {/* Top Controls: Person Switch & + Log Spend */}
        <View style={styles.topControlRow}>
          <View style={styles.personSwitch}>
            {(['Both', 'Me', 'Girlfriend'] as SpendPersonFilter[]).map((filter) => {
              const isSel = activePersonFilter === filter;
              return (
                <TouchableOpacity
                  key={filter}
                  onPress={() => {
                    safeImpact();
                    setActivePersonFilter(filter);
                  }}
                  style={[
                    styles.switchTab,
                    isSel && [
                      styles.switchTabActive,
                      {
                        backgroundColor:
                          filter === 'Girlfriend'
                            ? theme.rose
                            : theme.gold,
                      },
                    ],
                  ]}
                >
                  <Text
                    style={[
                      styles.switchText,
                      {
                        color: isSel
                          ? '#050508'
                          : theme.textMuted,
                        fontFamily: isSel ? 'Inter_600SemiBold' : 'Inter_400Regular',
                      },
                    ]}
                  >
                    {filter === 'Both'
                      ? 'Both (All)'
                      : currentRole === 'girlfriend'
                        ? filter === 'Girlfriend'
                          ? 'On Me'
                          : 'On Partner'
                        : filter === 'Me'
                          ? 'On Me'
                          : 'On Partner'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            onPress={() => setIsLogModalOpen(true)}
            style={[styles.logSpendBtn, { backgroundColor: theme.gold }]}
          >
            <LuxuryIcon name="plus" size={15} strokeColor="#050508" />
            <Text style={styles.logSpendBtnText}>Log Spend</Text>
          </TouchableOpacity>
        </View>

        {/* Hero Split Card (Always visible on top) */}
        <View style={styles.heroOuter}>
          <GlassCard
            borderRadius={24}
            borderColor={theme.borderGold}
            style={styles.heroCard}
          >
            <View style={styles.heroInner}>
              <View style={styles.heroHeader}>
                <View style={styles.heroTag}>
                  <LuxuryIcon name="spend" size={16} focused />
                  <Text style={[styles.heroSubtitle, { color: theme.textMuted }]}>
                    {activePersonFilter === 'Both'
                      ? 'COUPLE SPEND TOTAL'
                      : activePersonFilter === 'Me'
                      ? 'TOTAL SPENT ON ME'
                      : 'TOTAL SPENT ON GIRLFRIEND'}
                  </Text>
                </View>
                <Text style={[styles.heroPeriod, { color: theme.gold }]}>
                  November 2026
                </Text>
              </View>

              {/* Total Figure */}
              <View style={styles.amountDisplay}>
                <Text style={[styles.heroCurrency, { color: theme.gold }]}>₹</Text>
                <Text style={[styles.heroAmount, { color: theme.textMain }]}>
                  {Math.round(activeTotal).toLocaleString('en-IN')}
                </Text>
              </View>

              {/* Visual Dual-Color Progress Bar */}
              <View style={styles.barOuter}>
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

              {/* Attribution Labels */}
              <View style={styles.splitLabels}>
                <View style={styles.labelCol}>
                  <View style={styles.legendDotRow}>
                    <View style={[styles.dot, { backgroundColor: theme.gold }]} />
                    <Text style={[styles.legendLabel, { color: theme.textMuted }]}>
                      Spent on Me ({mePercent}%)
                    </Text>
                  </View>
                  <Text style={[styles.legendAmount, { color: theme.textMain }]}>
                    {formatINR(Math.round(totalSpentOnMe))}
                  </Text>
                </View>

                <View style={[styles.labelCol, { alignItems: 'flex-end' }]}>
                  <View style={styles.legendDotRow}>
                    <View style={[styles.dot, { backgroundColor: theme.rose }]} />
                    <Text style={[styles.legendLabel, { color: theme.textMuted }]}>
                      Girlfriend ({gfPercent}%)
                    </Text>
                  </View>
                  <Text style={[styles.legendAmount, { color: theme.textMain }]}>
                    {formatINR(Math.round(totalSpentOnGirlfriend))}
                  </Text>
                </View>
              </View>
            </View>
          </GlassCard>
        </View>

        {/* CONDITIONAL RENDERING: DEFAULT OUTER VIEW vs DRILL-DOWN DETAIL VIEW */}
        {activeCategory === null ? (
          /* ======================================================== */
          /* DEFAULT OUTER VIEW (Strict Rule: ONLY 4 Big Categories)   */
          /* ======================================================== */
          <View style={styles.outerCategoriesWrapper}>
            <Text style={[styles.sectionHeading, { color: theme.gold }]}>
              SPEND CATEGORIES
            </Text>
            <Text style={[styles.sectionHelper, { color: theme.textMuted }]}>
              Tap any category card to drill down into app-level analytics & transactions.
            </Text>

            <View style={styles.categoryCardsList}>
              {BIG_CATEGORIES.map((def) => {
                const catSpend = getCategorySpend(def.category);
                const percentOfTotal =
                  activeTotal > 0 ? Math.round((catSpend / activeTotal) * 100) : 0;

                return (
                  <TouchableOpacity
                    key={def.category}
                    activeOpacity={0.88}
                    onPress={() => {
                      safeImpact();
                      setActiveCategory(def.category);
                    }}
                  >
                    <GlassCard
                      borderRadius={22}
                      borderColor={theme.borderGold}
                      style={styles.bigCatCard}
                    >
                      <View style={styles.bigCatInner}>
                        <View style={styles.bigCatTop}>
                          <View>
                            <Text
                              style={[styles.bigCatTitle, { color: theme.textMain }]}
                            >
                              {def.title}
                            </Text>
                            <Text
                              style={[styles.bigCatTagline, { color: theme.textMuted }]}
                            >
                              {def.tagline}
                            </Text>
                          </View>

                          <View style={styles.catAmountBlock}>
                            <Text
                              style={[styles.catAmountText, { color: theme.goldBright }]}
                            >
                              {formatINR(Math.round(catSpend))}
                            </Text>
                            <Text
                              style={[styles.catPercentText, { color: theme.textMuted }]}
                            >
                              {percentOfTotal}% of total
                            </Text>
                          </View>
                        </View>

                        {/* App Logos Row Preview */}
                        <View style={styles.bigCatBottomRow}>
                          <View style={styles.logosPreview}>
                            {def.apps.map((appKey) => (
                              <BrandLogo
                                key={appKey}
                                appKey={appKey}
                                size={28}
                              />
                            ))}
                          </View>
                          <View style={styles.drillCta}>
                            <Text style={[styles.drillText, { color: theme.gold }]}>
                              Drill Down
                            </Text>
                            <LuxuryIcon
                              name="chevron-right"
                              size={14}
                              strokeColor={theme.gold}
                            />
                          </View>
                        </View>
                      </View>
                    </GlassCard>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ) : (
          /* ======================================================== */
          /* DRILL-DOWN DETAIL VIEW                                    */
          /* ======================================================== */
          <View style={styles.drillDownWrapper}>
            {/* Back Button */}
            <TouchableOpacity
              onPress={() => {
                safeImpact();
                setActiveCategory(null);
              }}
              style={[
                styles.backButton,
                {
                  backgroundColor:
                    themeMode === 'dark'
                      ? 'rgba(20, 20, 29, 0.7)'
                      : 'rgba(255, 255, 255, 0.85)',
                  borderColor: theme.borderGold,
                },
              ]}
            >
              <LuxuryIcon name="arrow-left" size={16} strokeColor={theme.gold} />
              <Text style={[styles.backText, { color: theme.gold }]}>
                ← All Categories
              </Text>
            </TouchableOpacity>

            {/* Drill-Down Category Header */}
            <View style={styles.drillHeader}>
              <Text style={[styles.drillCatName, { color: theme.textMain }]}>
                {activeCategoryDef?.title}
              </Text>
              <Text style={[styles.drillCatTotal, { color: theme.goldBright }]}>
                {formatINR(Math.round(categoryTotal))}
              </Text>
            </View>

            {/* App-by-App Breakdown with Vector Brand Logos & Bars */}
            <Text style={[styles.breakdownTitle, { color: theme.textMuted }]}>
              APP-BY-APP SPEND BREAKDOWN
            </Text>
            <View style={styles.appBreakdownList}>
              {activeCategoryDef?.apps.map((appKey) => {
                const meta = BRAND_REGISTRY[appKey];
                const appSpent = appSpendMap[appKey] || 0;
                const ratio = categoryTotal > 0 ? (appSpent / categoryTotal) : 0;
                const percent = Math.round(ratio * 100);

                return (
                  <View
                    key={appKey}
                    style={[
                      styles.appSpendRow,
                      {
                        backgroundColor:
                          themeMode === 'dark'
                            ? 'rgba(20, 20, 29, 0.6)'
                            : 'rgba(255, 255, 255, 0.9)',
                        borderColor: theme.borderGold,
                      },
                    ]}
                  >
                    <BrandLogo appKey={appKey} size={36} />

                    <View style={styles.appBarCol}>
                      <View style={styles.appBarTop}>
                        <Text style={[styles.appName, { color: theme.textMain }]}>
                          {meta.name}
                        </Text>
                        <Text style={[styles.appAmt, { color: theme.goldBright }]}>
                          {formatINR(Math.round(appSpent))}
                        </Text>
                      </View>

                      {/* App Progress Bar */}
                      <View style={styles.appProgressTrack}>
                        <View
                          style={[
                            styles.appProgressFill,
                            {
                              width: `${Math.max(2, percent)}%`,
                              backgroundColor: theme.gold,
                            },
                          ]}
                        />
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Category Transactions List */}
            <Text style={[styles.breakdownTitle, { color: theme.textMuted, marginTop: 24 }]}>
              TRANSACTIONS IN {activeCategory.toUpperCase()} ({categoryExpenses.length})
            </Text>

            {categoryExpenses.length === 0 ? (
              <View style={styles.emptyCatTxns}>
                <Text style={[styles.emptyTxnText, { color: theme.textMuted }]}>
                  No expenses recorded in this category yet.
                </Text>
              </View>
            ) : (
              <View style={styles.txnsList}>
                {categoryExpenses.map((expense) => (
                  <View
                    key={expense.id}
                    style={[
                      styles.txnItem,
                      {
                        backgroundColor:
                          themeMode === 'dark'
                            ? 'rgba(20, 20, 29, 0.7)'
                            : 'rgba(255, 255, 255, 0.9)',
                        borderColor: theme.borderGold,
                      },
                    ]}
                  >
                    <BrandLogo appKey={expense.appKey} size={32} />

                    <View style={styles.txnCenter}>
                      <Text style={[styles.txnTitle, { color: theme.textMain }]}>
                        {expense.title}
                      </Text>
                      <Text style={[styles.txnSub, { color: theme.textMuted }]}>
                        {expense.date} · Paid by {expense.paidBy} · For {expense.spentOn}
                      </Text>
                      {expense.note ? (
                        <Text style={[styles.txnNote, { color: theme.gold }]}>
                          "{expense.note}"
                        </Text>
                      ) : null}
                    </View>

                    <View style={styles.txnRight}>
                      <Text style={[styles.txnAmount, { color: theme.textMain }]}>
                        {formatINR(expense.amount)}
                      </Text>
                      <TouchableOpacity
                        onPress={() => handleDeleteExpense(expense.id, expense.title)}
                        style={styles.txnDelBtn}
                      >
                        <LuxuryIcon name="trash" size={13} strokeColor={theme.coral} />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Shared Log Spend Modal */}
      <LogSpendModal
        visible={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        defaultCategory={activeCategory || 'Online Food'}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
  topControlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 8,
  },
  personSwitch: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(20, 20, 29, 0.65)',
    borderRadius: 20,
    padding: 3,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.2)',
  },
  switchTab: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchTabActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  switchText: {
    fontSize: 11,
  },
  logSpendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 18,
  },
  logSpendBtnText: {
    color: '#050508',
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  heroOuter: {
    paddingHorizontal: 20,
    marginVertical: 10,
  },
  heroCard: {
    width: '100%',
  },
  heroInner: {
    padding: 20,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroSubtitle: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.5,
  },
  heroPeriod: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  amountDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginVertical: 8,
  },
  heroCurrency: {
    fontSize: 24,
    fontFamily: 'CormorantGaramond_600SemiBold',
    marginRight: 4,
  },
  heroAmount: {
    fontSize: 34,
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
  },
  barOuter: {
    height: 8,
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 6,
    overflow: 'hidden',
    marginTop: 8,
    marginBottom: 12,
  },
  barSegment: {
    height: '100%',
  },
  splitLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  labelCol: {
    flexDirection: 'column',
    gap: 2,
  },
  legendDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
  },
  legendAmount: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    fontVariant: ['tabular-nums'],
  },
  outerCategoriesWrapper: {
    paddingHorizontal: 20,
    marginTop: 10,
  },
  sectionHeading: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.5,
    marginBottom: 2,
  },
  sectionHelper: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginBottom: 14,
  },
  categoryCardsList: {
    gap: 12,
  },
  bigCatCard: {
    width: '100%',
  },
  bigCatInner: {
    padding: 16,
    gap: 12,
  },
  bigCatTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  bigCatTitle: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
  },
  bigCatTagline: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  catAmountBlock: {
    alignItems: 'flex-end',
  },
  catAmountText: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
  },
  catPercentText: {
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
  },
  bigCatBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(217, 185, 120, 0.12)',
    paddingTop: 10,
  },
  logosPreview: {
    flexDirection: 'row',
    gap: 6,
  },
  drillCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  drillText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  drillDownWrapper: {
    paddingHorizontal: 20,
    marginTop: 10,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  backText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  drillHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  drillCatName: {
    fontSize: 22,
    fontFamily: 'CormorantGaramond_600SemiBold',
  },
  drillCatTotal: {
    fontSize: 24,
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
  },
  breakdownTitle: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  appBreakdownList: {
    gap: 8,
  },
  appSpendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  appBarCol: {
    flex: 1,
    gap: 6,
  },
  appBarTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  appName: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  appAmt: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    fontVariant: ['tabular-nums'],
  },
  appProgressTrack: {
    height: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  appProgressFill: {
    height: '100%',
    borderRadius: 3,
  },
  emptyCatTxns: {
    padding: 24,
    alignItems: 'center',
  },
  emptyTxnText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  txnsList: {
    gap: 8,
  },
  txnItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  txnCenter: {
    flex: 1,
  },
  txnTitle: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  txnSub: {
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  txnNote: {
    fontSize: 10,
    fontStyle: 'italic',
    marginTop: 2,
  },
  txnRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  txnAmount: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
  },
  txnDelBtn: {
    padding: 3,
  },
});
