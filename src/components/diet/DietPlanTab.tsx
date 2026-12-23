import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import {
  DAY_META,
  DAYS_ORDER,
  DayOfWeek,
  DietMealItem,
  EVERYDAY_TIMINGS,
} from '../../data/dietSeed';
import {
  getLogKey,
  getTodayWeekday,
  useDietStore,
} from '../../store/useDietStore';
import { darkTheme, lightTheme, typography } from '../../theme/tokens';
import { GlassCard } from '../common/GlassCard';
import { MealSwapModal } from './MealSwapModal';
import { safeImpact, safeNotification } from '../../utils/haptics';

interface DietPlanTabProps {
  themeMode: 'dark' | 'light';
}

export const DietPlanTab: React.FC<DietPlanTabProps> = ({ themeMode }) => {
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;
  const {
    activePartner,
    mealPlans,
    dailyLogs,
    selectedDate,
    toggleMealCheck,
    saveMealSwap,
    restoreMealSwap,
    saveMealItem,
    deleteMealItem,
  } = useDietStore();

  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(getTodayWeekday());
  const [swapTargetMeal, setSwapTargetMeal] = useState<DietMealItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMealId, setEditingMealId] = useState<string | null>(null);
  const [mTime, setMTime] = useState('08:30 AM');
  const [mLabel, setMLabel] = useState('Custom Meal');
  const [mItems, setMItems] = useState('');
  const [mProtein, setMProtein] = useState('20');
  const [mFibre, setMFibre] = useState('5');
  const [formErr, setFormErr] = useState('');

  const log = dailyLogs[getLogKey(activePartner, selectedDate)] || {
    foodCounts: {},
    checkedMeals: {},
    waterMl: 0,
  };

  const dayMeals = mealPlans[activePartner][selectedDay] || [];
  const meta = DAY_META[selectedDay];

  const dayProteinTotal = Number(
    dayMeals.reduce((sum, m) => sum + m.proteinG, 0).toFixed(1)
  );
  const dayFibreTotal = Number(
    dayMeals.reduce((sum, m) => sum + m.fibreG, 0).toFixed(1)
  );

  // Weekly chart data
  const weeklyTotals = DAYS_ORDER.map((d) => {
    const list = mealPlans[activePartner][d] || [];
    return {
      day: d,
      protein: Number(list.reduce((s, m) => s + m.proteinG, 0).toFixed(1)),
      fibre: Number(list.reduce((s, m) => s + m.fibreG, 0).toFixed(1)),
    };
  });
  const avgProtein = (
    weeklyTotals.reduce((s, x) => s + x.protein, 0) / 7
  ).toFixed(1);
  const avgFibre = (
    weeklyTotals.reduce((s, x) => s + x.fibre, 0) / 7
  ).toFixed(1);

  const openAddMeal = () => {
    safeImpact();
    setEditingMealId(null);
    setMTime('01:00 PM');
    setMLabel('Custom Meal');
    setMItems('');
    setMProtein('20');
    setMFibre('5');
    setFormErr('');
    setModalOpen(true);
  };

  const openEditMeal = (meal: DietMealItem) => {
    safeImpact();
    setEditingMealId(meal.id);
    setMTime(meal.time);
    setMLabel(meal.label);
    setMItems(meal.itemsText);
    setMProtein(String(meal.proteinG));
    setMFibre(String(meal.fibreG));
    setFormErr('');
    setModalOpen(true);
  };

  const handleSaveMeal = () => {
    if (!mItems.trim()) {
      setFormErr('Please enter the meal foods & quantities.');
      return;
    }
    safeNotification();
    saveMealItem(activePartner, selectedDay, {
      id: editingMealId || `${selectedDay.toLowerCase()}_${Date.now()}`,
      time: mTime.trim() || '12:00 PM',
      label: mLabel.trim() || 'Meal',
      itemsText: mItems.trim(),
      proteinG: Math.max(0, parseFloat(mProtein) || 0),
      fibreG: Math.max(0, parseFloat(mFibre) || 0),
    });
    setModalOpen(false);
  };

  return (
    <View style={styles.container}>
      {/* Horizontal Day Selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayStrip}>
        {DAYS_ORDER.map((day) => {
          const active = selectedDay === day;
          return (
            <TouchableOpacity
              key={day}
              onPress={() => {
                safeImpact();
                setSelectedDay(day);
              }}
              style={[
                styles.dayPill,
                {
                  borderColor: active ? theme.gold : theme.borderGold,
                  backgroundColor: active ? theme.gold : 'rgba(20, 20, 29, 0.7)',
                },
              ]}
            >
              <Text style={[styles.dayPillText, { color: active ? '#050508' : theme.textMain }]}>
                {day}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Day Header Card */}
      <GlassCard borderRadius={20} borderColor={theme.borderGold} style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.dayTitle, { color: theme.gold }]}>{meta.fullName}</Text>
            <Text style={[styles.dayFocus, { color: theme.textMuted }]}>{meta.focus}</Text>
          </View>
          <TouchableOpacity onPress={openAddMeal} style={[styles.addMealBtn, { borderColor: theme.gold }]}>
            <Text style={[styles.addMealTxt, { color: theme.goldBright }]}>+ Meal</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.macroPills}>
          <View style={[styles.macroPill, { borderColor: 'rgba(217, 185, 120, 0.35)' }]}>
            <Text style={[styles.macroPillTxt, { color: theme.goldBright }, typography.tabularNums]}>
              Total Protein: {dayProteinTotal} g
            </Text>
          </View>
          <View style={[styles.macroPill, { borderColor: 'rgba(52, 211, 153, 0.35)' }]}>
            <Text style={[styles.macroPillTxt, { color: theme.emerald }, typography.tabularNums]}>
              Total Fibre: {dayFibreTotal} g
            </Text>
          </View>
        </View>
      </GlassCard>

      {/* Everyday Timings Strip */}
      <View style={styles.timingsRow}>
        {EVERYDAY_TIMINGS.map((item) => (
          <View key={item.time} style={[styles.timingChip, { borderColor: theme.borderGold }]}>
            <Text style={[styles.timingTime, { color: '#93C5FD' }]}>{item.time}</Text>
            <Text style={[styles.timingDesc, { color: theme.textMuted }]} numberOfLines={2}>
              {item.detail}
            </Text>
          </View>
        ))}
      </View>

      {/* Interactive Meal Timeline Cards */}
      {dayMeals.map((meal) => {
        const checked = Boolean(log.checkedMeals[meal.id]);
        const swap = log.mealSwaps?.[meal.id];
        const showP = swap ? swap.proteinG : meal.proteinG;
        const showF = swap ? swap.fibreG : meal.fibreG;
        return (
          <View
            key={meal.id}
            style={[
              styles.mealCard,
              {
                borderColor: swap ? theme.gold : checked ? theme.emerald : theme.borderGold,
                backgroundColor: swap
                  ? 'rgba(217, 185, 120, 0.08)'
                  : checked
                    ? 'rgba(52, 211, 153, 0.08)'
                    : 'rgba(20, 20, 29, 0.72)',
              },
            ]}
          >
            <TouchableOpacity
              onPress={() => {
                safeImpact();
                toggleMealCheck(activePartner, meal.id, selectedDate);
              }}
              style={[
                styles.checkBtn,
                {
                  borderColor: swap ? theme.gold : checked ? theme.emerald : theme.gold,
                  backgroundColor: swap ? theme.gold : checked ? theme.emerald : 'transparent',
                },
              ]}
            >
              {checked || swap ? <Text style={styles.checkGlyph}>✓</Text> : null}
            </TouchableOpacity>

            <View style={styles.mealBody}>
              <TouchableOpacity onPress={() => openEditMeal(meal)}>
                <View style={styles.mealTop}>
                  <Text style={[styles.mealTimeLabel, { color: theme.gold }]}>
                    {meal.time} · {meal.label}
                  </Text>
                  <Text style={[styles.mealBadges, { color: theme.textMuted }, typography.tabularNums]}>
                    {showP}g P · {showF}g F
                  </Text>
                </View>
                {swap ? (
                  <>
                    <Text style={[styles.swappedText, { color: theme.emerald }]}>
                      Swapped ✓ · Ate instead: {swap.itemsText}
                    </Text>
                    <Text style={[styles.dimmedOrig, { color: theme.textMuted }]}>
                      Original: {meal.itemsText}
                    </Text>
                  </>
                ) : (
                  <Text style={[styles.mealText, { color: theme.textMain }]}>{meal.itemsText}</Text>
                )}
              </TouchableOpacity>

              <View style={styles.swapRow}>
                <TouchableOpacity
                  onPress={() => {
                    safeImpact();
                    setSwapTargetMeal(meal);
                  }}
                  style={[styles.swapBtn, { borderColor: theme.borderGold }]}
                >
                  <Text style={[styles.swapBtnTxt, { color: theme.goldBright }]}>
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

      {selectedDay === 'Sun' && (
        <View style={[styles.swapNote, { borderColor: theme.borderGold }]}>
          <Text style={[styles.swapNoteText, { color: theme.goldBright }]}>
            Vegetarian Swap: Chicken can be replaced with 150 g paneer or ~60 g dry soya chunks.
          </Text>
        </View>
      )}

      {/* Weekly Protein Bar Chart */}
      <GlassCard borderRadius={22} borderColor={theme.borderGold} style={styles.chartCard}>
        <Text style={[styles.chartTitle, { color: theme.gold }]}>
          Weekly Protein Consistency
        </Text>
        <View style={styles.chartRow}>
          <Svg width="100%" height={140} viewBox="0 0 320 140">
            {/* Dashed 80g target line */}
            <Line
              x1={10}
              y1={36}
              x2={310}
              y2={36}
              stroke="#E5A5A5"
              strokeWidth={1.2}
              strokeDasharray="4,4"
            />
            <SvgText x={12} y={31} fill="#E5A5A5" fontSize={9}>
              80g target
            </SvgText>
            {weeklyTotals.map((item, idx) => {
              const barW = 24;
              const gap = 18;
              const x = 18 + idx * (barW + gap);
              const maxP = 115;
              const barH = Math.min(82, Math.max(8, (item.protein / maxP) * 82));
              const y = 114 - barH;
              const hit = item.protein >= 80;
              return (
                <React.Fragment key={item.day}>
                  <Rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx={6}
                    fill={hit ? '#D9B978' : '#E5A5A5'}
                  />
                  <SvgText x={x + barW / 2} y={130} fill="#9A98A6" fontSize={10} textAnchor="middle">
                    {item.day}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </View>
        <View style={styles.avgRow}>
          <View style={[styles.avgCard, { borderColor: theme.borderGold }]}>
            <Text style={[styles.avgVal, { color: theme.gold }, typography.tabularNums]}>
              {avgProtein} g
            </Text>
            <Text style={[styles.avgLbl, { color: theme.textMuted }]}>Avg Daily Protein</Text>
          </View>
          <View style={[styles.avgCard, { borderColor: theme.borderGold }]}>
            <Text style={[styles.avgVal, { color: theme.emerald }, typography.tabularNums]}>
              {avgFibre} g
            </Text>
            <Text style={[styles.avgLbl, { color: theme.textMuted }]}>Avg Daily Fibre</Text>
          </View>
        </View>
      </GlassCard>

      {/* Add / Edit Meal Modal */}
      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { borderColor: theme.borderGold }]}>
            <Text style={[styles.modalHeading, { color: theme.gold }]}>
              {editingMealId ? `Edit ${selectedDay} Meal` : `Add ${selectedDay} Meal`}
            </Text>

            <View style={styles.twoCol}>
              <TextInput
                value={mTime}
                onChangeText={setMTime}
                placeholder="08:30 AM"
                placeholderTextColor="#9A98A6"
                style={[styles.input, { flex: 1, borderColor: theme.borderGold }]}
              />
              <TextInput
                value={mLabel}
                onChangeText={setMLabel}
                placeholder="Breakfast"
                placeholderTextColor="#9A98A6"
                style={[styles.input, { flex: 1, borderColor: theme.borderGold }]}
              />
            </View>

            <TextInput
              value={mItems}
              onChangeText={setMItems}
              placeholder="Foods & quantities..."
              placeholderTextColor="#9A98A6"
              multiline
              style={[styles.input, { height: 76, textAlignVertical: 'top', borderColor: theme.borderGold }]}
            />

            <View style={styles.twoCol}>
              <TextInput
                value={mProtein}
                onChangeText={setMProtein}
                keyboardType="numeric"
                placeholder="Protein (g)"
                placeholderTextColor="#9A98A6"
                style={[styles.input, { flex: 1, borderColor: theme.borderGold }]}
              />
              <TextInput
                value={mFibre}
                onChangeText={setMFibre}
                keyboardType="numeric"
                placeholder="Fibre (g)"
                placeholderTextColor="#9A98A6"
                style={[styles.input, { flex: 1, borderColor: theme.borderGold }]}
              />
            </View>

            {formErr ? <Text style={styles.formErr}>{formErr}</Text> : null}

            <View style={styles.modalBtns}>
              <TouchableOpacity
                onPress={() => setModalOpen(false)}
                style={[styles.cancelBtn, { borderColor: theme.borderGold }]}
              >
                <Text style={styles.cancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSaveMeal} style={[styles.saveBtn, { backgroundColor: theme.gold }]}>
                <Text style={styles.saveTxt}>Save Meal</Text>
              </TouchableOpacity>
            </View>

            {editingMealId ? (
              <TouchableOpacity
                onPress={() => {
                  deleteMealItem(activePartner, selectedDay, editingMealId);
                  setModalOpen(false);
                }}
                style={styles.delMealBtn}
              >
                <Text style={styles.delMealTxt}>Delete Meal</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </Modal>

      <MealSwapModal
        visible={Boolean(swapTargetMeal)}
        meal={swapTargetMeal}
        existingSwap={swapTargetMeal ? log.mealSwaps?.[swapTargetMeal.id] : undefined}
        themeMode={themeMode}
        onClose={() => setSwapTargetMeal(null)}
        onSave={(swap) => {
          if (swapTargetMeal) {
            saveMealSwap(activePartner, swapTargetMeal.id, swap, selectedDate);
          }
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 12 },
  dayStrip: { gap: 8, paddingVertical: 2 },
  dayPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, borderWidth: 1 },
  dayPillText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  headerCard: { padding: 16 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  dayTitle: { fontSize: 22, fontFamily: 'CormorantGaramond_600SemiBold' },
  dayFocus: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  addMealBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, borderWidth: 1 },
  addMealTxt: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  macroPills: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  macroPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, borderWidth: 1, backgroundColor: 'rgba(10,10,15,0.45)' },
  macroPillTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  timingsRow: { flexDirection: 'row', gap: 8 },
  timingChip: { flex: 1, padding: 10, borderRadius: 14, borderWidth: 1, backgroundColor: 'rgba(96, 165, 250, 0.08)' },
  timingTime: { fontSize: 11, fontFamily: 'Inter_700Bold' },
  timingDesc: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },
  mealCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, borderRadius: 18, borderWidth: 1 },
  checkBtn: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  checkGlyph: { color: '#050508', fontSize: 13, fontWeight: '700' },
  mealBody: { flex: 1 },
  mealTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  mealTimeLabel: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  mealBadges: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  mealText: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  swapNote: { padding: 12, borderRadius: 14, borderWidth: 1, backgroundColor: 'rgba(217, 185, 120, 0.1)' },
  swapNoteText: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  chartCard: { padding: 16, marginTop: 4 },
  chartTitle: { fontSize: 18, fontFamily: 'CormorantGaramond_600SemiBold', marginBottom: 6 },
  chartRow: { alignItems: 'center' },
  avgRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  avgCard: { flex: 1, padding: 10, borderRadius: 14, borderWidth: 1, alignItems: 'center', backgroundColor: 'rgba(10,10,15,0.45)' },
  avgVal: { fontSize: 17, fontFamily: 'Inter_700Bold' },
  avgLbl: { fontSize: 10, fontFamily: 'Inter_500Medium', marginTop: 2 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(5,5,8,0.8)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#12121A', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, padding: 20, gap: 10 },
  modalHeading: { fontSize: 20, fontFamily: 'CormorantGaramond_600SemiBold', marginBottom: 4 },
  twoCol: { flexDirection: 'row', gap: 10 },
  input: { height: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, color: '#F7F5F0', backgroundColor: 'rgba(10,10,15,0.5)', fontSize: 14 },
  formErr: { color: '#FB7185', fontSize: 12, textAlign: 'center' },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 6 },
  cancelBtn: { flex: 1, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cancelTxt: { color: '#9A98A6', fontSize: 13 },
  saveBtn: { flex: 1, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  saveTxt: { color: '#050508', fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  delMealBtn: { marginTop: 4, paddingVertical: 10, alignItems: 'center' },
  delMealTxt: { color: '#FB7185', fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  swappedText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', marginTop: 2 },
  dimmedOrig: { fontSize: 11, fontFamily: 'Inter_400Regular', textDecorationLine: 'line-through', marginTop: 2 },
  swapRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  swapBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, borderWidth: 1, backgroundColor: 'rgba(217,185,120,0.1)' },
  swapBtnTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  restoreTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
});
