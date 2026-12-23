import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { DayOfWeek, DietMealItem } from '../../data/dietSeed';
import {
  computeDailyTotals,
  getLogKey,
  getTodayLocalStr,
  useDietStore,
} from '../../store/useDietStore';
import { darkTheme, lightTheme, typography } from '../../theme/tokens';
import { GlassCard } from '../common/GlassCard';
import { LuxuryIcon } from '../common/LuxuryIcon';
import { MealSwapModal } from './MealSwapModal';
import { EditCalendarMealModal } from './EditCalendarMealModal';
import { safeImpact } from '../../utils/haptics';

interface DietCalendarTabProps {
  themeMode: 'dark' | 'light';
  onOpenCalculator: () => void;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function getWeekdayFromDateStr(dateStr: string): DayOfWeek {
  const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10));
  const dt = new Date(y, m - 1, d);
  const map: DayOfWeek[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return map[dt.getDay()];
}

export const DietCalendarTab: React.FC<DietCalendarTabProps> = ({
  themeMode,
  onOpenCalculator,
}) => {
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;
  const {
    activePartner,
    profiles,
    dailyLogs,
    mealPlans,
    selectedDate,
    setSelectedDate,
    toggleMealCheck,
    saveMealSwap,
    restoreMealSwap,
    saveMealOverrideForDate,
    clearMealOverrideForDate,
    deleteMealForDate,
    saveMealItem,
    deleteMealItem,
    adjustWater,
  } = useDietStore();

  const [swapTargetMeal, setSwapTargetMeal] = useState<DietMealItem | null>(null);
  const [editTargetMeal, setEditTargetMeal] = useState<DietMealItem | null>(null);

  const todayStr = getTodayLocalStr();
  const [viewDate, setViewDate] = useState<Date>(() => {
    const [y, m] = selectedDate.split('-').map((n) => parseInt(n, 10));
    return !isNaN(y) && !isNaN(m) ? new Date(y, m - 1, 1) : new Date();
  });

  const profile = profiles[activePartner];
  const proteinTarget = Number((profile.weightKg * profile.proteinMultiplier).toFixed(1));

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const gridCells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) gridCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) gridCells.push(d);

  // Selected date details
  const selectedLogKey = getLogKey(activePartner, selectedDate);
  const selectedLog = dailyLogs[selectedLogKey] || {
    foodCounts: {},
    checkedMeals: {},
    waterMl: 0,
  };
  const selectedTotals = computeDailyTotals(activePartner, selectedLog, mealPlans);
  const selectedWeekday = getWeekdayFromDateStr(selectedDate);
  const dayMeals = (mealPlans[activePartner][selectedWeekday] || [])
    .filter((m) => !selectedLog.deletedMealIds?.[m.id])
    .map((m) => {
      const ov = selectedLog.mealOverrides?.[m.id];
      return ov ? { ...m, ...ov } : m;
    });
  const mealsCompleted = dayMeals.filter((m) => selectedLog.checkedMeals[m.id]).length;

  // Monthly streak & consistency stats
  const monthStats = useMemo(() => {
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
    let daysLogged = 0;
    let totalMonthProtein = 0;

    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${prefix}${String(d).padStart(2, '0')}`;
      const log = dailyLogs[getLogKey(activePartner, ds)];
      if (log) {
        const totals = computeDailyTotals(activePartner, log, mealPlans);
        if (totals.proteinG > 0 || totals.waterMl > 0) {
          daysLogged++;
          totalMonthProtein += totals.proteinG;
        }
      }
    }

    // Current streak ending today (or yesterday if today not yet complete)
    let streak = 0;
    const cursor = new Date();
    for (let i = 0; i < 60; i++) {
      const ds = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
      const log = dailyLogs[getLogKey(activePartner, ds)];
      const totals = computeDailyTotals(activePartner, log, mealPlans);
      if (totals.proteinG >= proteinTarget && proteinTarget > 0) {
        streak++;
      } else if (i > 0) {
        break;
      }
      cursor.setDate(cursor.getDate() - 1);
    }

    return {
      streak,
      daysLogged,
      avgProtein: daysLogged > 0 ? Math.round(totalMonthProtein / daysLogged) : 0,
    };
  }, [year, month, daysInMonth, dailyLogs, activePartner, mealPlans, proteinTarget]);

  const handleJumpToday = () => {
    safeImpact();
    const now = new Date();
    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(todayStr);
  };

  return (
    <View style={styles.container}>
      {/* Monthly Streak & Consistency Bar */}
      <GlassCard borderRadius={20} borderColor={theme.borderGold} style={styles.streakCard}>
        <View style={styles.streakRow}>
          <View style={styles.streakItem}>
            <Text style={[styles.streakValue, { color: theme.emerald }, typography.tabularNums]}>
              {monthStats.streak}d
            </Text>
            <Text style={[styles.streakLabel, { color: theme.textMuted }]}>
              CURRENT STREAK
            </Text>
          </View>
          <View style={[styles.streakDivider, { backgroundColor: theme.borderGold }]} />
          <View style={styles.streakItem}>
            <Text style={[styles.streakValue, { color: theme.gold }, typography.tabularNums]}>
              {monthStats.daysLogged}
            </Text>
            <Text style={[styles.streakLabel, { color: theme.textMuted }]}>
              DAYS LOGGED
            </Text>
          </View>
          <View style={[styles.streakDivider, { backgroundColor: theme.borderGold }]} />
          <View style={styles.streakItem}>
            <Text style={[styles.streakValue, { color: theme.goldBright }, typography.tabularNums]}>
              {monthStats.avgProtein} g
            </Text>
            <Text style={[styles.streakLabel, { color: theme.textMuted }]}>
              AVG PROTEIN
            </Text>
          </View>
        </View>
      </GlassCard>

      {/* Month Grid with Mini SVG Completion Rings */}
      <GlassCard borderRadius={24} borderColor={theme.borderGold} style={styles.gridCard}>
        <View style={styles.monthHeader}>
          <TouchableOpacity
            onPress={() => {
              safeImpact();
              setViewDate(new Date(year, month - 1, 1));
            }}
            style={[styles.navBtn, { borderColor: theme.borderGold }]}
          >
            <LuxuryIcon name="arrow-left" size={14} strokeColor={theme.gold} />
          </TouchableOpacity>

          <View style={styles.monthTitleGroup}>
            <Text style={[styles.monthTitle, { color: theme.textMain }]}>
              {MONTH_NAMES[month]} {year}
            </Text>
            <TouchableOpacity
              onPress={handleJumpToday}
              style={[styles.todayPill, { borderColor: theme.borderGold }]}
            >
              <Text style={[styles.todayPillText, { color: theme.gold }]}>Today</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => {
              safeImpact();
              setViewDate(new Date(year, month + 1, 1));
            }}
            style={[styles.navBtn, { borderColor: theme.borderGold }]}
          >
            <LuxuryIcon name="chevron-right" size={14} strokeColor={theme.gold} />
          </TouchableOpacity>
        </View>

        <View style={styles.weekRow}>
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((wd, i) => (
            <Text key={i} style={[styles.weekLabel, { color: theme.textMuted }]}>
              {wd}
            </Text>
          ))}
        </View>

        <View style={styles.matrix}>
          {gridCells.map((dayNum, idx) => {
            if (dayNum === null) return <View key={idx} style={styles.dayCell} />;

            const cellDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const isSelected = selectedDate === cellDate;
            const log = dailyLogs[getLogKey(activePartner, cellDate)];
            const totals = computeDailyTotals(activePartner, log, mealPlans);
            const pct = proteinTarget > 0 ? Math.min(1, totals.proteinG / proteinTarget) : 0;
            const waterHit = totals.waterMl >= Math.min(profile.waterTargetMl, 2000);

            let ringColor = 'rgba(217, 185, 120, 0.22)';
            if (pct >= 1) ringColor = theme.emerald;
            else if (pct >= 0.5) ringColor = theme.gold;
            else if (pct > 0) ringColor = theme.rose;

            const r = 15;
            const circ = 2 * Math.PI * r;
            const dashOffset = circ * (1 - pct);

            return (
              <TouchableOpacity
                key={idx}
                onPress={() => {
                  safeImpact();
                  setSelectedDate(cellDate);
                }}
                style={[
                  styles.dayCell,
                  isSelected && {
                    backgroundColor: 'rgba(217, 185, 120, 0.16)',
                    borderColor: theme.gold,
                    borderWidth: 1,
                    borderRadius: 12,
                  },
                ]}
              >
                <View style={styles.ringWrap}>
                  <Svg width={36} height={36} viewBox="0 0 36 36">
                    <Circle
                      cx={18}
                      cy={18}
                      r={r}
                      stroke="rgba(217, 185, 120, 0.15)"
                      strokeWidth={2.2}
                      fill="none"
                    />
                    {pct > 0 && (
                      <Circle
                        cx={18}
                        cy={18}
                        r={r}
                        stroke={ringColor}
                        strokeWidth={2.4}
                        strokeDasharray={`${circ} ${circ}`}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="round"
                        fill="none"
                        rotation="-90"
                        origin="18, 18"
                      />
                    )}
                  </Svg>
                  <Text
                    style={[
                      styles.dayText,
                      {
                        color: isSelected ? theme.goldBright : theme.textMain,
                        fontFamily: isSelected ? 'Inter_700Bold' : 'Inter_500Medium',
                      },
                    ]}
                  >
                    {dayNum}
                  </Text>
                </View>

                {waterHit ? (
                  <View style={[styles.waterDot, { backgroundColor: '#60A5FA' }]} />
                ) : (
                  <View style={styles.waterDotSpacer} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Legend */}
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.emerald }]} />
            <Text style={[styles.legendText, { color: theme.textMuted }]}>100%+</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.gold }]} />
            <Text style={[styles.legendText, { color: theme.textMuted }]}>50–99%</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: theme.rose }]} />
            <Text style={[styles.legendText, { color: theme.textMuted }]}>1–49%</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#60A5FA' }]} />
            <Text style={[styles.legendText, { color: theme.textMuted }]}>Water hit</Text>
          </View>
        </View>
      </GlassCard>

      {/* Selected Date Day Sheet */}
      <GlassCard borderRadius={22} borderColor={theme.borderGold} style={styles.daySheet}>
        <View style={styles.daySheetHeader}>
          <View>
            <Text style={[styles.daySheetSub, { color: theme.textMuted }]}>
              {selectedWeekday.toUpperCase()} · {selectedDate}
            </Text>
            <Text style={[styles.daySheetTitle, { color: theme.gold }]}>
              Daily Nutrition Sheet
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              safeImpact();
              onOpenCalculator();
            }}
            style={[styles.calcLinkBtn, { borderColor: theme.borderGold }]}
          >
            <Text style={[styles.calcLinkText, { color: theme.goldBright }]}>
              Open in Calculator →
            </Text>
          </TouchableOpacity>
        </View>

        {/* 4 Hero Summary Mini Cards */}
        <View style={styles.summaryGrid}>
          <View style={[styles.summaryBox, { borderColor: theme.borderGold }]}>
            <Text style={[styles.summaryVal, { color: theme.gold }, typography.tabularNums]}>
              {selectedTotals.proteinG} g
            </Text>
            <Text style={[styles.summaryLbl, { color: theme.textMuted }]}>
              of {Math.round(proteinTarget)} g Protein
            </Text>
          </View>
          <View style={[styles.summaryBox, { borderColor: theme.borderGold }]}>
            <Text style={[styles.summaryVal, { color: theme.emerald }, typography.tabularNums]}>
              {selectedTotals.fibreG} g
            </Text>
            <Text style={[styles.summaryLbl, { color: theme.textMuted }]}>
              of {profile.fibreTargetG} g Fibre
            </Text>
          </View>
          <View style={[styles.summaryBox, { borderColor: theme.borderGold }]}>
            <Text style={[styles.summaryVal, { color: '#60A5FA' }, typography.tabularNums]}>
              {(selectedTotals.waterMl / 1000).toFixed(2)} L
            </Text>
            <Text style={[styles.summaryLbl, { color: theme.textMuted }]}>
              of {(profile.waterTargetMl / 1000).toFixed(1)} L Water
            </Text>
          </View>
          <View style={[styles.summaryBox, { borderColor: theme.borderGold }]}>
            <Text style={[styles.summaryVal, { color: theme.rose }, typography.tabularNums]}>
              {mealsCompleted}/{dayMeals.length}
            </Text>
            <Text style={[styles.summaryLbl, { color: theme.textMuted }]}>
              Meals Eaten
            </Text>
          </View>
        </View>

        {/* Quick +250 ml water */}
        <TouchableOpacity
          onPress={() => {
            safeImpact();
            adjustWater(activePartner, 250, selectedDate);
          }}
          style={[styles.waterQuickBtn, { borderColor: 'rgba(96, 165, 250, 0.35)' }]}
        >
          <Text style={styles.waterQuickText}>+250 ml Water for {selectedDate}</Text>
        </TouchableOpacity>

        {/* Quick Meal Check-Offs */}
        <Text style={[styles.mealsSubhead, { color: theme.textMuted }]}>
          {selectedWeekday} MEAL CHECKLIST
        </Text>
        {dayMeals.map((meal) => {
          const checked = Boolean(selectedLog.checkedMeals[meal.id]);
          const swap = selectedLog.mealSwaps?.[meal.id];
          const displayProtein = swap ? swap.proteinG : meal.proteinG;
          return (
            <View
              key={meal.id}
              style={[
                styles.mealRow,
                {
                  borderColor: swap ? theme.gold : checked ? theme.emerald : theme.borderGold,
                  backgroundColor: swap
                    ? 'rgba(217, 185, 120, 0.08)'
                    : checked
                      ? 'rgba(52, 211, 153, 0.08)'
                      : 'rgba(20, 20, 29, 0.5)',
                },
              ]}
            >
              <TouchableOpacity
                onPress={() => {
                  safeImpact();
                  toggleMealCheck(activePartner, meal.id, selectedDate);
                }}
                style={[
                  styles.checkCircle,
                  {
                    borderColor: swap ? theme.gold : checked ? theme.emerald : theme.textMuted,
                    backgroundColor: swap ? theme.gold : checked ? theme.emerald : 'transparent',
                  },
                ]}
              >
                {checked || swap ? <Text style={styles.checkMark}>✓</Text> : null}
              </TouchableOpacity>
              <View style={styles.mealInfo}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => {
                    safeImpact();
                    setEditTargetMeal(meal);
                  }}
                >
                  <View style={styles.mealTopLine}>
                    <Text style={[styles.mealTime, { color: theme.gold }]}>
                      {meal.time} · {meal.label}
                    </Text>
                    <View style={styles.macroEditGroup}>
                      <Text style={[styles.mealMacro, { color: theme.textMuted }, typography.tabularNums]}>
                        {displayProtein}g P
                      </Text>
                      <Text style={[styles.editPencilHint, { color: theme.gold }]} accessibilityLabel="Edit meal">
                        ✎
                      </Text>
                    </View>
                  </View>
                  {swap ? (
                    <>
                      <Text style={[styles.swappedBadge, { color: theme.emerald }]}>
                        Swapped ✓ · Ate instead: {swap.itemsText}
                      </Text>
                      <Text style={[styles.dimmedOrig, { color: theme.textMuted }]} numberOfLines={1}>
                        Original: {meal.itemsText}
                      </Text>
                    </>
                  ) : (
                    <Text style={[styles.mealItems, { color: theme.textMain }]} numberOfLines={2}>
                      {meal.itemsText}
                    </Text>
                  )}
                </TouchableOpacity>
                <View style={styles.mealActionRow}>
                  <TouchableOpacity
                    onPress={() => {
                      safeImpact();
                      setSwapTargetMeal(meal);
                    }}
                    style={[styles.swapMiniBtn, { borderColor: theme.borderGold }]}
                  >
                    <Text style={[styles.swapMiniTxt, { color: theme.goldBright }]}>
                      {swap ? 'Edit Swap' : 'Swap / Ate Instead'}
                    </Text>
                  </TouchableOpacity>
                  {swap ? (
                    <TouchableOpacity
                      onPress={() => {
                        safeImpact();
                        restoreMealSwap(activePartner, meal.id, selectedDate);
                      }}
                    >
                      <Text style={[styles.restoreTxt, { color: theme.rose }]}>
                        Restore Original
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            </View>
          );
        })}
      </GlassCard>

      <MealSwapModal
        visible={Boolean(swapTargetMeal)}
        meal={swapTargetMeal}
        existingSwap={swapTargetMeal ? selectedLog.mealSwaps?.[swapTargetMeal.id] : undefined}
        themeMode={themeMode}
        onClose={() => setSwapTargetMeal(null)}
        onSave={(swap) => {
          if (swapTargetMeal) {
            saveMealSwap(activePartner, swapTargetMeal.id, swap, selectedDate);
          }
        }}
      />

      <EditCalendarMealModal
        visible={Boolean(editTargetMeal)}
        meal={editTargetMeal}
        selectedDate={selectedDate}
        weekday={selectedWeekday}
        themeMode={themeMode}
        onClose={() => setEditTargetMeal(null)}
        onSaveForDateOnly={(updated) => {
          saveMealOverrideForDate(
            activePartner,
            updated.id,
            {
              time: updated.time,
              label: updated.label,
              itemsText: updated.itemsText,
              proteinG: updated.proteinG,
              fibreG: updated.fibreG,
            },
            selectedDate
          );
        }}
        onSaveRecurringWeekday={(updated) => {
          clearMealOverrideForDate(activePartner, updated.id, selectedDate);
          saveMealItem(activePartner, selectedWeekday, updated);
        }}
        onDeleteForDateOnly={(mealId) => {
          deleteMealForDate(activePartner, mealId, selectedDate);
        }}
        onDeleteRecurringWeekday={(mealId) => {
          deleteMealItem(activePartner, selectedWeekday, mealId);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 14 },
  streakCard: { padding: 14 },
  streakRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  streakItem: { alignItems: 'center', flex: 1 },
  streakValue: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  streakLabel: { fontSize: 9, fontFamily: 'Inter_600SemiBold', letterSpacing: 1, marginTop: 2 },
  streakDivider: { width: 1, height: 28 },
  gridCard: { padding: 14 },
  monthHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  navBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  monthTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  monthTitle: { fontSize: 16, fontFamily: 'CormorantGaramond_600SemiBold' },
  todayPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1 },
  todayPillText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  weekLabel: { width: '14.28%', textAlign: 'center', fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  matrix: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.28%', paddingVertical: 4, alignItems: 'center', justifyContent: 'center' },
  ringWrap: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  dayText: { position: 'absolute', fontSize: 11 },
  waterDot: { width: 4, height: 4, borderRadius: 2, marginTop: 2 },
  waterDotSpacer: { width: 4, height: 4, marginTop: 2 },
  legendRow: { flexDirection: 'row', justifyContent: 'center', gap: 14, marginTop: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 3.5 },
  legendText: { fontSize: 10, fontFamily: 'Inter_400Regular' },
  daySheet: { padding: 16 },
  daySheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  daySheetSub: { fontSize: 10, fontFamily: 'Inter_600SemiBold', letterSpacing: 1.2 },
  daySheetTitle: { fontSize: 20, fontFamily: 'CormorantGaramond_600SemiBold' },
  calcLinkBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, borderWidth: 1 },
  calcLinkText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  summaryBox: { width: '48.5%', padding: 10, borderRadius: 14, borderWidth: 1, backgroundColor: 'rgba(20,20,29,0.45)' },
  summaryVal: { fontSize: 17, fontFamily: 'Inter_700Bold' },
  summaryLbl: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },
  waterQuickBtn: { paddingVertical: 10, borderRadius: 14, borderWidth: 1, backgroundColor: 'rgba(96, 165, 250, 0.12)', alignItems: 'center', marginBottom: 14 },
  waterQuickText: { color: '#93C5FD', fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  mealsSubhead: { fontSize: 10, fontFamily: 'Inter_600SemiBold', letterSpacing: 1.2, marginBottom: 8 },
  mealRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 14, borderWidth: 1, marginBottom: 8 },
  checkCircle: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  checkMark: { color: '#050508', fontSize: 12, fontWeight: '700' },
  mealInfo: { flex: 1, minWidth: 0 },
  mealTopLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  macroEditGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  editPencilHint: { fontSize: 12, opacity: 0.85 },
  mealTime: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  mealItems: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  mealMacro: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  swappedBadge: { fontSize: 12, fontFamily: 'Inter_600SemiBold', marginTop: 2 },
  dimmedOrig: { fontSize: 11, fontFamily: 'Inter_400Regular', textDecorationLine: 'line-through', marginTop: 2 },
  mealActionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  swapMiniBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, borderWidth: 1, backgroundColor: 'rgba(217,185,120,0.1)' },
  swapMiniTxt: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  restoreTxt: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
});
