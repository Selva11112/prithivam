import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import {
  DIET_FOOD_ITEMS,
  PROTEIN_MULTIPLIERS,
} from '../../data/dietSeed';
import {
  computeDailyTotals,
  getLogKey,
  useDietStore,
} from '../../store/useDietStore';
import { darkTheme, lightTheme, typography } from '../../theme/tokens';
import { GlassCard } from '../common/GlassCard';
import { safeImpact, safeNotification } from '../../utils/haptics';

interface DietTrackerTabProps {
  themeMode: 'dark' | 'light';
}

export const DietTrackerTab: React.FC<DietTrackerTabProps> = ({ themeMode }) => {
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;
  const {
    activePartner,
    profiles,
    dailyLogs,
    mealPlans,
    selectedDate,
    updateProfile,
    incrementFood,
    adjustWater,
    resetDailyIntake,
  } = useDietStore();

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const profile = profiles[activePartner];
  const log = dailyLogs[getLogKey(activePartner, selectedDate)] || {
    foodCounts: {},
    checkedMeals: {},
    waterMl: 0,
  };
  const totals = computeDailyTotals(activePartner, log, mealPlans);

  const proteinTarget = Number((profile.weightKg * profile.proteinMultiplier).toFixed(1));
  const proteinRemaining = Math.max(0, Number((proteinTarget - totals.proteinG).toFixed(1)));
  const proteinPct = proteinTarget > 0 ? Math.min(1, totals.proteinG / proteinTarget) : 0;
  const fibrePct = profile.fibreTargetG > 0 ? Math.min(1, totals.fibreG / profile.fibreTargetG) : 0;
  const waterPct = profile.waterTargetMl > 0 ? Math.min(1, totals.waterMl / profile.waterTargetMl) : 0;

  const r = 42;
  const circ = 2 * Math.PI * r;

  return (
    <View style={styles.container}>
      <Text style={[styles.dateBanner, { color: theme.textMuted }]}>
        LOGGING FOR {selectedDate} · {activePartner.toUpperCase()}
      </Text>

      {/* Live Radial Progress Rings */}
      <View style={styles.ringsRow}>
        <GlassCard borderRadius={22} borderColor={theme.borderGold} style={styles.ringCard}>
          <View style={styles.ringCenter}>
            <Svg width={104} height={104} viewBox="0 0 104 104">
              <Circle cx={52} cy={52} r={r} stroke="rgba(217, 185, 120, 0.16)" strokeWidth={8} fill="none" />
              <Circle
                cx={52}
                cy={52}
                r={r}
                stroke={proteinPct >= 1 ? theme.emerald : theme.gold}
                strokeWidth={8}
                strokeDasharray={`${circ} ${circ}`}
                strokeDashoffset={circ * (1 - proteinPct)}
                strokeLinecap="round"
                fill="none"
                rotation="-90"
                origin="52, 52"
              />
            </Svg>
            <View style={styles.ringOverlay}>
              <Text style={[styles.ringVal, { color: theme.gold }, typography.tabularNums]}>
                {totals.proteinG}g
              </Text>
              <Text style={[styles.ringSub, { color: theme.textMuted }]}>
                / {Math.round(proteinTarget)}g
              </Text>
            </View>
          </View>
          <Text style={[styles.ringTitle, { color: theme.textMain }]}>Protein</Text>
          <Text style={[styles.ringHint, { color: theme.textMuted }, typography.tabularNums]}>
            {proteinRemaining > 0 ? `${proteinRemaining} g left` : 'Target reached ✓'}
          </Text>
        </GlassCard>

        <GlassCard borderRadius={22} borderColor={theme.borderGold} style={styles.ringCard}>
          <View style={styles.ringCenter}>
            <Svg width={104} height={104} viewBox="0 0 104 104">
              <Circle cx={52} cy={52} r={r} stroke="rgba(52, 211, 153, 0.16)" strokeWidth={8} fill="none" />
              <Circle
                cx={52}
                cy={52}
                r={r}
                stroke={theme.emerald}
                strokeWidth={8}
                strokeDasharray={`${circ} ${circ}`}
                strokeDashoffset={circ * (1 - fibrePct)}
                strokeLinecap="round"
                fill="none"
                rotation="-90"
                origin="52, 52"
              />
            </Svg>
            <View style={styles.ringOverlay}>
              <Text style={[styles.ringVal, { color: theme.emerald }, typography.tabularNums]}>
                {totals.fibreG}g
              </Text>
              <Text style={[styles.ringSub, { color: theme.textMuted }]}>
                / {profile.fibreTargetG}g
              </Text>
            </View>
          </View>
          <Text style={[styles.ringTitle, { color: theme.textMain }]}>Fibre</Text>
          <Text style={[styles.ringHint, { color: theme.textMuted }]}>
            25–30 g daily goal
          </Text>
        </GlassCard>
      </View>

      {/* Water Tracker Card */}
      <GlassCard borderRadius={20} borderColor={theme.borderGold} style={styles.cardPad}>
        <View style={styles.waterHeader}>
          <View>
            <Text style={[styles.cardTitle, { color: theme.textMain }]}>Water Hydration</Text>
            <Text style={[styles.waterSub, { color: theme.textMuted }, typography.tabularNums]}>
              {(totals.waterMl / 1000).toFixed(2)} L / {(profile.waterTargetMl / 1000).toFixed(1)} L target
            </Text>
          </View>
          <Text style={[styles.waterPct, typography.tabularNums]}>
            {Math.round(waterPct * 100)}%
          </Text>
        </View>
        <View style={styles.waterBarBg}>
          <View style={[styles.waterBarFill, { width: `${Math.round(waterPct * 100)}%` }]} />
        </View>
        <View style={styles.waterBtns}>
          {[
            { label: '-250 ml', delta: -250 },
            { label: '+250 ml', delta: 250 },
            { label: '+500 ml', delta: 500 },
          ].map((btn) => (
            <TouchableOpacity
              key={btn.label}
              onPress={() => {
                safeImpact();
                adjustWater(activePartner, btn.delta, selectedDate);
              }}
              style={[
                styles.waterBtn,
                {
                  borderColor: btn.delta > 0 ? 'rgba(96, 165, 250, 0.45)' : theme.borderGold,
                  backgroundColor: btn.delta > 0 ? 'rgba(96, 165, 250, 0.14)' : 'rgba(20, 20, 29, 0.5)',
                },
              ]}
            >
              <Text style={[styles.waterBtnText, { color: btn.delta > 0 ? '#93C5FD' : theme.textMuted }]}>
                {btn.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </GlassCard>

      {/* Editable Targets Row */}
      <GlassCard borderRadius={20} borderColor={theme.borderGold} style={styles.cardPad}>
        <Text style={[styles.cardTitle, { color: theme.gold, marginBottom: 10 }]}>
          Personalized Calculator ({activePartner})
        </Text>
        <View style={styles.targetsRow}>
          <View style={styles.weightBox}>
            <Text style={[styles.fieldLbl, { color: theme.textMuted }]}>WEIGHT (KG)</Text>
            <TextInput
              value={String(profile.weightKg)}
              onChangeText={(txt) => {
                const num = parseFloat(txt);
                if (!isNaN(num) && num > 0 && num <= 250) {
                  updateProfile(activePartner, { weightKg: num });
                } else if (txt === '') {
                  updateProfile(activePartner, { weightKg: 0 });
                }
              }}
              keyboardType="numeric"
              style={[styles.weightInput, { color: theme.textMain, borderColor: theme.borderGold }]}
            />
          </View>
          <View style={styles.multBox}>
            <Text style={[styles.fieldLbl, { color: theme.textMuted }]}>
              MULTIPLIER ({profile.proteinMultiplier} g/kg → {proteinTarget} g)
            </Text>
            <View style={styles.multRow}>
              {PROTEIN_MULTIPLIERS.map((m) => {
                const active = profile.proteinMultiplier === m;
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => {
                      safeImpact();
                      updateProfile(activePartner, { proteinMultiplier: m });
                    }}
                    style={[
                      styles.multPill,
                      {
                        borderColor: active ? theme.gold : theme.borderGold,
                        backgroundColor: active ? 'rgba(217, 185, 120, 0.2)' : 'transparent',
                      },
                    ]}
                  >
                    <Text style={[styles.multText, { color: active ? theme.goldBright : theme.textMuted }]}>
                      {m}x
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </GlassCard>

      {/* 16 Quick-Tap Food Counters */}
      <View style={styles.foodSectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.gold }]}>
          Quick-Tap Food Counters (16)
        </Text>
        <TouchableOpacity
          onPress={() => {
            safeImpact();
            setConfirmResetOpen(true);
          }}
          style={[styles.resetBtn, { borderColor: 'rgba(251, 113, 133, 0.4)' }]}
        >
          <Text style={styles.resetBtnText}>Reset Day</Text>
        </TouchableOpacity>
      </View>

      {DIET_FOOD_ITEMS.map((food) => {
        const count = log.foodCounts[food.id] || 0;
        return (
          <View
            key={food.id}
            style={[
              styles.foodRow,
              {
                borderColor: count > 0 ? theme.gold : theme.borderGold,
                backgroundColor:
                  themeMode === 'dark'
                    ? 'rgba(20, 20, 29, 0.72)'
                    : 'rgba(255, 255, 255, 0.9)',
              },
            ]}
          >
            <View style={styles.foodInfo}>
              <Text style={[styles.foodName, { color: theme.textMain }]}>{food.name}</Text>
              <Text style={[styles.foodMeta, { color: theme.textMuted }, typography.tabularNums]}>
                {food.serving} · {food.proteinG}g P · {food.fibreG}g F
              </Text>
            </View>
            <View style={styles.counterControls}>
              <TouchableOpacity
                onPress={() => {
                  safeImpact();
                  incrementFood(activePartner, food.id, -1, selectedDate);
                }}
                style={[styles.counterBtn, { borderColor: theme.borderGold }]}
              >
                <Text style={[styles.counterBtnTxt, { color: theme.textMain }]}>-</Text>
              </TouchableOpacity>
              <Text style={[styles.countVal, { color: count > 0 ? theme.goldBright : theme.textMuted }, typography.tabularNums]}>
                {count}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  safeImpact();
                  incrementFood(activePartner, food.id, 1, selectedDate);
                }}
                style={[styles.counterBtn, { borderColor: theme.gold, backgroundColor: 'rgba(217, 185, 120, 0.16)' }]}
              >
                <Text style={[styles.counterBtnTxt, { color: theme.goldBright }]}>+</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}

      {/* Custom In-App Reset Confirmation Modal */}
      <Modal
        visible={confirmResetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmResetOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { borderColor: theme.borderGold }]}>
            <Text style={[styles.modalTitle, { color: theme.gold }]}>Reset Daily Intake</Text>
            <Text style={styles.modalBody}>
              Clear all food counters, checked meals, and water logged for {activePartner} on {selectedDate}?
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                onPress={() => setConfirmResetOpen(false)}
                style={[styles.modalCancel, { borderColor: theme.borderGold }]}
              >
                <Text style={styles.modalCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  safeNotification();
                  resetDailyIntake(activePartner, selectedDate);
                  setConfirmResetOpen(false);
                }}
                style={styles.modalConfirm}
              >
                <Text style={styles.modalConfirmTxt}>Reset</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 12 },
  dateBanner: { fontSize: 10, fontFamily: 'Inter_600SemiBold', letterSpacing: 1.2 },
  ringsRow: { flexDirection: 'row', gap: 12 },
  ringCard: { flex: 1, padding: 14, alignItems: 'center' },
  ringCenter: { width: 104, height: 104, alignItems: 'center', justifyContent: 'center' },
  ringOverlay: { position: 'absolute', alignItems: 'center' },
  ringVal: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  ringSub: { fontSize: 10, fontFamily: 'Inter_400Regular' },
  ringTitle: { fontSize: 14, fontFamily: 'Inter_600SemiBold', marginTop: 8 },
  ringHint: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },
  cardPad: { padding: 16 },
  waterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  cardTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  waterSub: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  waterPct: { color: '#93C5FD', fontSize: 16, fontFamily: 'Inter_700Bold' },
  waterBarBg: { height: 8, borderRadius: 4, backgroundColor: 'rgba(96, 165, 250, 0.16)', overflow: 'hidden', marginBottom: 12 },
  waterBarFill: { height: '100%', backgroundColor: '#60A5FA', borderRadius: 4 },
  waterBtns: { flexDirection: 'row', gap: 8 },
  waterBtn: { flex: 1, paddingVertical: 9, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  waterBtnText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  targetsRow: { gap: 12 },
  weightBox: { gap: 6 },
  fieldLbl: { fontSize: 10, fontFamily: 'Inter_600SemiBold', letterSpacing: 1 },
  weightInput: { height: 42, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 15, backgroundColor: 'rgba(10,10,15,0.5)' },
  multBox: { gap: 6 },
  multRow: { flexDirection: 'row', gap: 6 },
  multPill: { flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  multText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  foodSectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  sectionTitle: { fontSize: 16, fontFamily: 'CormorantGaramond_600SemiBold' },
  resetBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1, backgroundColor: 'rgba(251, 113, 133, 0.1)' },
  resetBtnText: { color: '#FB7185', fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  foodRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 16, borderWidth: 1 },
  foodInfo: { flex: 1, paddingRight: 10 },
  foodName: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  foodMeta: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },
  counterControls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  counterBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  counterBtnTxt: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  countVal: { minWidth: 22, textAlign: 'center', fontSize: 15, fontFamily: 'Inter_700Bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(5,5,8,0.8)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalCard: { width: '100%', maxWidth: 340, backgroundColor: '#12121A', borderRadius: 22, borderWidth: 1, padding: 22 },
  modalTitle: { fontSize: 20, fontFamily: 'CormorantGaramond_600SemiBold', marginBottom: 8 },
  modalBody: { color: '#F7F5F0', fontSize: 13, lineHeight: 19, marginBottom: 18 },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalCancel: { flex: 1, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  modalCancelTxt: { color: '#9A98A6', fontSize: 13, fontFamily: 'Inter_500Medium' },
  modalConfirm: { flex: 1, height: 42, borderRadius: 21, backgroundColor: '#FB7185', alignItems: 'center', justifyContent: 'center' },
  modalConfirmTxt: { color: '#050508', fontSize: 13, fontFamily: 'Inter_600SemiBold' },
});
