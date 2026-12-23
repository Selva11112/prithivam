import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from 'react-native';
import { DAYS_ORDER, DayOfWeek, DietMealItem, DietPartnerRole } from '../../data/dietSeed';
import { useDietStore } from '../../store/useDietStore';
import { darkTheme, lightTheme, typography } from '../../theme/tokens';
import { GlassCard } from '../common/GlassCard';
import { safeImpact, safeNotification } from '../../utils/haptics';

interface PantryItem {
  id: string;
  name: string;
  unit: string;
  totalQty: number;
  wholeUnit: boolean;
  proteinPerUnit: number;
  fibrePerUnit: number;
  slot: 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner';
}

const INITIAL_PANTRY: PantryItem[] = [
  { id: 'p_eggs', name: 'Eggs', unit: 'pcs', totalQty: 14, wholeUnit: true, proteinPerUnit: 6.3, fibrePerUnit: 0, slot: 'Breakfast' },
  { id: 'p_milk', name: 'Milk', unit: 'L', totalQty: 2.5, wholeUnit: false, proteinPerUnit: 32, fibrePerUnit: 0, slot: 'Breakfast' },
  { id: 'p_oats', name: 'Oats', unit: 'g', totalQty: 280, wholeUnit: false, proteinPerUnit: 0.13, fibrePerUnit: 0.1, slot: 'Breakfast' },
  { id: 'p_bananas', name: 'Bananas', unit: 'pcs', totalQty: 7, wholeUnit: true, proteinPerUnit: 1.1, fibrePerUnit: 2.6, slot: 'Breakfast' },
  { id: 'p_paneer', name: 'Paneer', unit: 'g', totalQty: 400, wholeUnit: false, proteinPerUnit: 0.18, fibrePerUnit: 0, slot: 'Dinner' },
  { id: 'p_curd', name: 'Curd', unit: 'g', totalQty: 700, wholeUnit: false, proteinPerUnit: 0.035, fibrePerUnit: 0, slot: 'Lunch' },
  { id: 'p_soya', name: 'Soya chunks', unit: 'g', totalQty: 150, wholeUnit: false, proteinPerUnit: 0.52, fibrePerUnit: 0.13, slot: 'Dinner' },
  { id: 'p_chana', name: 'Roasted chana', unit: 'g', totalQty: 175, wholeUnit: false, proteinPerUnit: 0.22, fibrePerUnit: 0.17, slot: 'Snack' },
  { id: 'p_dal', name: 'Dal (dry)', unit: 'g', totalQty: 350, wholeUnit: false, proteinPerUnit: 0.24, fibrePerUnit: 0.16, slot: 'Lunch' },
  { id: 'p_chickpeas', name: 'Chickpeas (dry)', unit: 'g', totalQty: 200, wholeUnit: false, proteinPerUnit: 0.19, fibrePerUnit: 0.17, slot: 'Lunch' },
  { id: 'p_greengram', name: 'Green gram', unit: 'g', totalQty: 150, wholeUnit: false, proteinPerUnit: 0.24, fibrePerUnit: 0.16, slot: 'Dinner' },
  { id: 'p_chicken', name: 'Chicken', unit: 'g', totalQty: 0, wholeUnit: false, proteinPerUnit: 0.27, fibrePerUnit: 0, slot: 'Lunch' },
  { id: 'p_almonds', name: 'Almonds', unit: 'g', totalQty: 70, wholeUnit: false, proteinPerUnit: 0.21, fibrePerUnit: 0.12, slot: 'Snack' },
  { id: 'p_peanuts', name: 'Peanuts', unit: 'g', totalQty: 100, wholeUnit: false, proteinPerUnit: 0.26, fibrePerUnit: 0.085, slot: 'Snack' },
];

interface GeneratedDay {
  dayIndex: number;
  meals: DietMealItem[];
  totalProteinG: number;
  totalFibreG: number;
}

const DAY_COUNTS = [3, 5, 7, 10, 14];

export const DietPantrySplitTab: React.FC<{ themeMode: 'dark' | 'light' }> = ({
  themeMode,
}) => {
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;
  const { activePartner, setActivePartner, profiles, applyGeneratedWeekPlan } =
    useDietStore();

  const [pantry, setPantry] = useState<PantryItem[]>(INITIAL_PANTRY);
  const [numDays, setNumDays] = useState<number>(7);
  const [generatedDays, setGeneratedDays] = useState<GeneratedDay[] | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Custom food inputs
  const [cName, setCName] = useState('');
  const [cQty, setCQty] = useState('');
  const [cUnit, setCUnit] = useState('g');
  const [cProt, setCProt] = useState('0.2');

  const profile = profiles[activePartner];
  const proteinTarget = Math.round(profile.weightKg * profile.proteinMultiplier);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((p) => (p === msg ? null : p)), 3000);
  };

  const updateQty = (id: string, text: string) => {
    const val = parseFloat(text);
    setPantry((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, totalQty: isNaN(val) ? 0 : Math.max(0, val) } : item
      )
    );
  };

  const handleAddCustom = () => {
    if (!cName.trim()) return;
    safeNotification();
    setPantry((prev) => [
      ...prev,
      {
        id: `p_custom_${Date.now()}`,
        name: cName.trim(),
        unit: cUnit.trim() || 'g',
        totalQty: Math.max(0, parseFloat(cQty) || 0),
        wholeUnit: cUnit.trim() === 'pcs',
        proteinPerUnit: Math.max(0, parseFloat(cProt) || 0),
        fibrePerUnit: 0.05,
        slot: 'Snack',
      },
    ]);
    setCName('');
    setCQty('');
  };

  const handleGenerate = () => {
    safeNotification();
    const result: GeneratedDay[] = [];

    for (let d = 0; d < numDays; d++) {
      const slotBuckets: Record<PantryItem['slot'], { texts: string[]; p: number; f: number }> = {
        Breakfast: { texts: [], p: 0, f: 0 },
        Snack: { texts: [], p: 0, f: 0 },
        Lunch: { texts: [], p: 0, f: 0 },
        Dinner: { texts: [], p: 0, f: 0 },
      };

      for (const item of pantry) {
        if (item.totalQty <= 0) continue;
        let qtyForDay = 0;
        if (item.wholeUnit) {
          const base = Math.floor(item.totalQty / numDays);
          const rem = Math.round(item.totalQty) % numDays;
          qtyForDay = base + (d < rem ? 1 : 0);
        } else {
          const raw = item.totalQty / numDays;
          qtyForDay = item.unit === 'L' ? Number(raw.toFixed(2)) : Math.round(raw);
        }
        if (qtyForDay <= 0) continue;

        const labelQty = item.unit === 'L' ? `${Math.round(qtyForDay * 1000)} ml` : `${qtyForDay} ${item.unit}`;
        slotBuckets[item.slot].texts.push(`${item.name} ${labelQty}`);
        slotBuckets[item.slot].p += qtyForDay * item.proteinPerUnit;
        slotBuckets[item.slot].f += qtyForDay * item.fibrePerUnit;
      }

      const slotMeta: { slot: PantryItem['slot']; time: string; label: string }[] = [
        { slot: 'Breakfast', time: '8:30 AM', label: 'Breakfast' },
        { slot: 'Lunch', time: '1:00 PM', label: 'Lunch' },
        { slot: 'Snack', time: '4:00 PM', label: 'Snacks' },
        { slot: 'Dinner', time: '7:30 PM', label: 'Dinner' },
      ];

      const meals: DietMealItem[] = slotMeta
        .filter((m) => slotBuckets[m.slot].texts.length > 0)
        .map((m) => ({
          id: `ps_d${d + 1}_${m.slot.toLowerCase()}`,
          time: m.time,
          label: m.label,
          itemsText: slotBuckets[m.slot].texts.join(', '),
          proteinG: Number(slotBuckets[m.slot].p.toFixed(1)),
          fibreG: Number(slotBuckets[m.slot].f.toFixed(1)),
        }));

      const totalProteinG = Number(meals.reduce((s, x) => s + x.proteinG, 0).toFixed(1));
      const totalFibreG = Number(meals.reduce((s, x) => s + x.fibreG, 0).toFixed(1));
      result.push({ dayIndex: d + 1, meals, totalProteinG, totalFibreG });
    }

    setGeneratedDays(result);
  };

  const handleApplyTo7DayPlan = () => {
    if (!generatedDays || generatedDays.length === 0) return;
    safeNotification();
    const mapped = {} as Record<DayOfWeek, DietMealItem[]>;
    DAYS_ORDER.forEach((dayName, idx) => {
      const source = generatedDays[idx % generatedDays.length];
      mapped[dayName] = source.meals.map((m) => ({
        ...m,
        id: `pantry_${dayName.toLowerCase()}_${m.label.toLowerCase()}_${Date.now()}`,
      }));
    });
    applyGeneratedWeekPlan(activePartner, mapped);
    showToast(`Applied Pantry Split to ${activePartner}'s 7-Day Plan ✓`);
  };

  return (
    <View style={styles.container}>
      {toastMsg ? (
        <View style={styles.toast}>
          <Text style={styles.toastTxt}>{toastMsg}</Text>
        </View>
      ) : null}

      <GlassCard borderRadius={20} borderColor={theme.borderGold} style={styles.card}>
        <Text style={[styles.title, { color: theme.gold }]}>Smart Pantry Splitter</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          Enter total food quantities at home/PG and auto-split evenly across your chosen days.
        </Text>

        {/* Partner & Days Selector */}
        <Text style={[styles.lbl, { color: theme.textMuted }]}>PARTNER TARGET</Text>
        <View style={styles.pillRow}>
          {(['Girlfriend', 'Me'] as DietPartnerRole[]).map((p) => {
            const active = activePartner === p;
            return (
              <TouchableOpacity
                key={p}
                onPress={() => {
                  safeImpact();
                  setActivePartner(p);
                }}
                style={[
                  styles.pill,
                  {
                    borderColor: active ? theme.gold : theme.borderGold,
                    backgroundColor: active ? 'rgba(217, 185, 120, 0.18)' : 'transparent',
                  },
                ]}
              >
                <Text style={[styles.pillTxt, { color: active ? theme.goldBright : theme.textMuted }]}>
                  {p} ({Math.round(profiles[p].weightKg * profiles[p].proteinMultiplier)}g P)
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.lbl, { color: theme.textMuted }]}>NUMBER OF DAYS</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.daysScroll}>
          {DAY_COUNTS.map((d) => {
            const active = numDays === d;
            return (
              <TouchableOpacity
                key={d}
                onPress={() => {
                  safeImpact();
                  setNumDays(d);
                }}
                style={[
                  styles.dayChip,
                  {
                    borderColor: active ? theme.gold : theme.borderGold,
                    backgroundColor: active ? theme.gold : 'transparent',
                  },
                ]}
              >
                <Text style={[styles.dayChipTxt, { color: active ? '#050508' : theme.textMain }]}>
                  {d} Days
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </GlassCard>

      {/* Pantry Inputs Grid */}
      <GlassCard borderRadius={20} borderColor={theme.borderGold} style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={[styles.subTitle, { color: theme.gold }]}>Available Pantry Stock</Text>
          <TouchableOpacity
            onPress={() => {
              safeImpact();
              setPantry(INITIAL_PANTRY);
              setGeneratedDays(null);
            }}
          >
            <Text style={styles.resetLink}>Reset Pantry</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.pantryGrid}>
          {pantry.map((item) => (
            <View key={item.id} style={[styles.pantryCell, { borderColor: theme.borderGold }]}>
              <Text style={[styles.pantryName, { color: theme.textMain }]} numberOfLines={1}>
                {item.name} ({item.unit})
              </Text>
              <TextInput
                value={String(item.totalQty)}
                onChangeText={(t) => updateQty(item.id, t)}
                keyboardType="numeric"
                style={[styles.pantryInput, { borderColor: theme.borderGold }]}
              />
            </View>
          ))}
        </View>

        {/* Add Custom Food */}
        <Text style={[styles.lbl, { color: theme.textMuted }]}>+ ADD CUSTOM FOOD</Text>
        <View style={styles.customRow}>
          <TextInput
            value={cName}
            onChangeText={setCName}
            placeholder="Food name"
            placeholderTextColor="#9A98A6"
            style={[styles.cInput, { flex: 2, borderColor: theme.borderGold }]}
          />
          <TextInput
            value={cQty}
            onChangeText={setCQty}
            placeholder="Qty"
            keyboardType="numeric"
            placeholderTextColor="#9A98A6"
            style={[styles.cInput, { flex: 1, borderColor: theme.borderGold }]}
          />
          <TextInput
            value={cUnit}
            onChangeText={setCUnit}
            placeholder="g/pcs"
            placeholderTextColor="#9A98A6"
            style={[styles.cInput, { flex: 1, borderColor: theme.borderGold }]}
          />
        </View>
        <TouchableOpacity onPress={handleAddCustom} style={[styles.addCustomBtn, { borderColor: theme.borderGold }]}>
          <Text style={[styles.addCustomTxt, { color: theme.goldBright }]}>+ Add Custom Food</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleGenerate} style={[styles.generateBtn, { backgroundColor: theme.gold }]}>
          <Text style={styles.generateBtnTxt}>Generate Split Plan</Text>
        </TouchableOpacity>
      </GlassCard>

      {/* Generated Day-by-Day Plan */}
      {generatedDays ? (
        <View style={styles.resultsWrap}>
          <View style={styles.rowBetween}>
            <Text style={[styles.subTitle, { color: theme.gold }]}>
              Generated {numDays}-Day Split
            </Text>
            <TouchableOpacity
              onPress={handleApplyTo7DayPlan}
              style={[styles.applyBtn, { borderColor: theme.emerald }]}
            >
              <Text style={[styles.applyBtnTxt, { color: theme.emerald }]}>
                Apply to My 7-Day Plan
              </Text>
            </TouchableOpacity>
          </View>

          {generatedDays.map((day) => {
            const gap = Number((proteinTarget - day.totalProteinG).toFixed(1));
            const met = gap <= 0;
            return (
              <GlassCard key={day.dayIndex} borderRadius={18} borderColor={theme.borderGold} style={styles.dayCard}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.dayHeading, { color: theme.goldBright }]}>
                    Day {day.dayIndex}
                  </Text>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: met ? 'rgba(52, 211, 153, 0.16)' : 'rgba(229, 165, 165, 0.16)',
                      },
                    ]}
                  >
                    <Text style={[styles.statusTxt, { color: met ? theme.emerald : theme.rose }, typography.tabularNums]}>
                      {met ? 'Target Met ✓' : `Gap: ${gap}g P`}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.dayMacros, { color: theme.textMuted }, typography.tabularNums]}>
                  Est. {day.totalProteinG}g Protein · {day.totalFibreG}g Fibre
                </Text>

                {day.meals.map((m) => (
                  <View key={m.id} style={styles.splitMealRow}>
                    <Text style={[styles.splitSlot, { color: theme.gold }]}>{m.label}:</Text>
                    <Text style={[styles.splitItems, { color: theme.textMain }]}>{m.itemsText}</Text>
                  </View>
                ))}

                {!met ? (
                  <Text style={[styles.gapHint, { color: theme.rose }]}>
                    Tip: Add +{Math.ceil(gap / 18)}× 100g paneer or +{Math.ceil(gap / 6.3)} boiled eggs to hit {proteinTarget}g.
                  </Text>
                ) : null}
              </GlassCard>
            );
          })}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 12 },
  toast: { padding: 10, borderRadius: 14, backgroundColor: 'rgba(52, 211, 153, 0.16)', borderWidth: 1, borderColor: '#34D399' },
  toastTxt: { color: '#34D399', fontSize: 12, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  card: { padding: 16 },
  title: { fontSize: 20, fontFamily: 'CormorantGaramond_600SemiBold' },
  subtitle: { fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 17, marginTop: 4 },
  lbl: { fontSize: 10, fontFamily: 'Inter_600SemiBold', letterSpacing: 1, marginTop: 12, marginBottom: 6 },
  pillRow: { flexDirection: 'row', gap: 8 },
  pill: { flex: 1, minWidth: 0, paddingVertical: 9, borderRadius: 14, borderWidth: 1, alignItems: 'center' },
  pillTxt: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  daysScroll: { gap: 8, paddingVertical: 2 },
  dayChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, borderWidth: 1 },
  dayChipTxt: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8 },
  subTitle: { fontSize: 16, fontFamily: 'CormorantGaramond_600SemiBold' },
  resetLink: { color: '#FB7185', fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  pantryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pantryCell: { width: '48.5%', padding: 8, borderRadius: 12, borderWidth: 1, backgroundColor: 'rgba(10,10,15,0.4)' },
  pantryName: { fontSize: 11, fontFamily: 'Inter_500Medium', marginBottom: 4 },
  pantryInput: { height: 38, borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, color: '#F7F5F0', backgroundColor: 'rgba(20,20,29,0.7)', fontSize: 16 },
  customRow: { flexDirection: 'row', gap: 6 },
  cInput: { minWidth: 0, height: 40, borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, color: '#F7F5F0', backgroundColor: 'rgba(10,10,15,0.5)', fontSize: 16 },
  addCustomBtn: { marginTop: 8, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  addCustomTxt: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  generateBtn: { marginTop: 14, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  generateBtnTxt: { color: '#050508', fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  resultsWrap: { gap: 10 },
  applyBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, borderWidth: 1, backgroundColor: 'rgba(52, 211, 153, 0.12)' },
  applyBtnTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  dayCard: { padding: 14 },
  dayHeading: { fontSize: 16, fontFamily: 'CormorantGaramond_600SemiBold' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  dayMacros: { fontSize: 11, fontFamily: 'Inter_500Medium', marginBottom: 8 },
  splitMealRow: { flexDirection: 'row', gap: 6, marginBottom: 4 },
  splitSlot: { fontSize: 12, fontFamily: 'Inter_600SemiBold', minWidth: 66 },
  splitItems: { flex: 1, fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 17 },
  gapHint: { fontSize: 11, fontFamily: 'Inter_500Medium', marginTop: 6 },
});
