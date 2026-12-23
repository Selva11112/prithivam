import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
} from 'react-native';
import { DayOfWeek, DietMealItem } from '../../data/dietSeed';
import { darkTheme, lightTheme } from '../../theme/tokens';
import { safeImpact, safeNotification } from '../../utils/haptics';

interface EditCalendarMealModalProps {
  visible: boolean;
  meal: DietMealItem | null;
  selectedDate: string;
  weekday: DayOfWeek;
  themeMode: 'dark' | 'light';
  onClose: () => void;
  onSaveForDateOnly: (updated: DietMealItem) => void;
  onSaveRecurringWeekday: (updated: DietMealItem) => void;
  onDeleteForDateOnly: (mealId: string) => void;
  onDeleteRecurringWeekday: (mealId: string) => void;
}

export const EditCalendarMealModal: React.FC<EditCalendarMealModalProps> = ({
  visible,
  meal,
  selectedDate,
  weekday,
  themeMode,
  onClose,
  onSaveForDateOnly,
  onSaveRecurringWeekday,
  onDeleteForDateOnly,
  onDeleteRecurringWeekday,
}) => {
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const [time, setTime] = useState('');
  const [label, setLabel] = useState('');
  const [itemsText, setItemsText] = useState('');
  const [proteinStr, setProteinStr] = useState('');
  const [fibreStr, setFibreStr] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!visible || !meal) return;
    setErrorMsg('');
    setConfirmDeleteOpen(false);
    setTime(meal.time);
    setLabel(meal.label);
    setItemsText(meal.itemsText);
    setProteinStr(String(meal.proteinG));
    setFibreStr(String(meal.fibreG));
  }, [visible, meal]);

  const buildUpdatedMeal = (): DietMealItem | null => {
    if (!meal) return null;
    if (!itemsText.trim()) {
      setErrorMsg('Please enter food & quantities.');
      return null;
    }
    return {
      id: meal.id,
      time: time.trim() || meal.time,
      label: label.trim() || meal.label,
      itemsText: itemsText.trim(),
      proteinG: Math.max(0, parseFloat(proteinStr) || 0),
      fibreG: Math.max(0, parseFloat(fibreStr) || 0),
    };
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { borderColor: theme.borderGold }]}>
          <View style={styles.header}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.kicker, { color: theme.textMuted }]}>
                EDIT MEAL · {weekday.toUpperCase()} ({selectedDate})
              </Text>
              <Text style={[styles.title, { color: theme.gold }]} numberOfLines={1}>
                {meal?.label || 'Edit Meal'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { borderColor: theme.borderGold }]}
            >
              <Text style={styles.closeTxt}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
            <View style={styles.twoCol}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.fieldLbl, { color: theme.textMuted }]}>TIME</Text>
                <TextInput
                  value={time}
                  onChangeText={setTime}
                  placeholder="8:30 AM"
                  placeholderTextColor="#9A98A6"
                  style={[styles.input, { borderColor: theme.borderGold }]}
                />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.fieldLbl, { color: theme.textMuted }]}>MEAL TYPE</Text>
                <TextInput
                  value={label}
                  onChangeText={setLabel}
                  placeholder="Breakfast"
                  placeholderTextColor="#9A98A6"
                  style={[styles.input, { borderColor: theme.borderGold }]}
                />
              </View>
            </View>

            <Text style={[styles.fieldLbl, { color: theme.textMuted }]}>
              MEAL DETAILS
            </Text>
            <TextInput
              value={itemsText}
              onChangeText={(t) => {
                setItemsText(t);
                setErrorMsg('');
              }}
              placeholder="e.g. 2 boiled eggs, oats 40 g, milk 200 ml"
              placeholderTextColor="#9A98A6"
              multiline
              style={[
                styles.input,
                { height: 84, paddingTop: 10, textAlignVertical: 'top', borderColor: theme.borderGold },
              ]}
            />

            <View style={styles.twoCol}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.fieldLbl, { color: theme.textMuted }]}>PROTEIN (G)</Text>
                <TextInput
                  value={proteinStr}
                  onChangeText={setProteinStr}
                  keyboardType="numeric"
                  style={[styles.input, { borderColor: theme.borderGold }]}
                />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.fieldLbl, { color: theme.textMuted }]}>FIBRE (G)</Text>
                <TextInput
                  value={fibreStr}
                  onChangeText={setFibreStr}
                  keyboardType="numeric"
                  style={[styles.input, { borderColor: theme.borderGold }]}
                />
              </View>
            </View>

            {errorMsg ? <Text style={styles.errTxt}>{errorMsg}</Text> : null}

            {/* Two Save Actions */}
            <TouchableOpacity
              onPress={() => {
                const updated = buildUpdatedMeal();
                if (!updated) return;
                safeNotification();
                onSaveForDateOnly(updated);
                onClose();
              }}
              style={[styles.primarySaveBtn, { backgroundColor: theme.gold }]}
            >
              <Text style={styles.primarySaveTxt}>Save for This Date Only</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                const updated = buildUpdatedMeal();
                if (!updated) return;
                safeNotification();
                onSaveRecurringWeekday(updated);
                onClose();
              }}
              style={[styles.secondarySaveBtn, { borderColor: theme.emerald }]}
            >
              <Text style={[styles.secondarySaveTxt, { color: theme.emerald }]}>
                Update Recurring {weekday} Plan
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                safeImpact();
                setConfirmDeleteOpen(true);
              }}
              style={styles.deleteBtn}
            >
              <Text style={styles.deleteBtnTxt}>Delete Meal</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>

      {/* In-App Delete Confirmation Modal */}
      <Modal
        visible={confirmDeleteOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmDeleteOpen(false)}
      >
        <View style={styles.confirmOverlay}>
          <View style={[styles.confirmCard, { borderColor: theme.borderGold }]}>
            <Text style={[styles.confirmTitle, { color: theme.gold }]}>Delete Meal</Text>
            <Text style={styles.confirmBody}>
              Remove "{meal?.label}" ({meal?.time}) for this date only or from your recurring {weekday} plan?
            </Text>
            <TouchableOpacity
              onPress={() => {
                if (!meal) return;
                safeNotification();
                onDeleteForDateOnly(meal.id);
                setConfirmDeleteOpen(false);
                onClose();
              }}
              style={[styles.confirmActionBtn, { borderColor: theme.rose }]}
            >
              <Text style={[styles.confirmActionTxt, { color: theme.rose }]}>
                Delete for {selectedDate} Only
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                if (!meal) return;
                safeNotification();
                onDeleteRecurringWeekday(meal.id);
                setConfirmDeleteOpen(false);
                onClose();
              }}
              style={[styles.confirmActionBtn, { backgroundColor: '#FB7185', borderColor: '#FB7185' }]}
            >
              <Text style={[styles.confirmActionTxt, { color: '#050508' }]}>
                Delete from Recurring {weekday} Plan
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setConfirmDeleteOpen(false)}
              style={[styles.confirmCancelBtn, { borderColor: theme.borderGold }]}
            >
              <Text style={styles.confirmCancelTxt}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(5,5,8,0.82)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#12121A',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    maxHeight: '88%',
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    paddingTop: 18,
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'web' ? ('max(18px, env(safe-area-inset-bottom, 18px))' as any) : 20,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  kicker: { fontSize: 10, fontFamily: 'Inter_600SemiBold', letterSpacing: 1.2 },
  title: { fontSize: 20, fontFamily: 'CormorantGaramond_600SemiBold' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  closeTxt: { color: '#9A98A6', fontSize: 14 },
  scrollBody: { paddingBottom: 4 },
  twoCol: { flexDirection: 'row', gap: 10, width: '100%' },
  fieldLbl: { fontSize: 10, fontFamily: 'Inter_600SemiBold', letterSpacing: 1, marginTop: 10, marginBottom: 6 },
  input: {
    width: '100%',
    minWidth: 0,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    color: '#F7F5F0',
    backgroundColor: 'rgba(10,10,15,0.6)',
    fontSize: 16,
  },
  errTxt: { color: '#FB7185', fontSize: 12, textAlign: 'center', marginTop: 10 },
  primarySaveBtn: { marginTop: 16, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  primarySaveTxt: { color: '#050508', fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  secondarySaveBtn: {
    marginTop: 10,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    backgroundColor: 'rgba(52, 211, 153, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondarySaveTxt: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  deleteBtn: { marginTop: 10, paddingVertical: 10, alignItems: 'center' },
  deleteBtnTxt: { color: '#FB7185', fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  confirmOverlay: { flex: 1, backgroundColor: 'rgba(5,5,8,0.84)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  confirmCard: { width: '100%', maxWidth: 360, backgroundColor: '#12121A', borderRadius: 22, borderWidth: 1, padding: 20, gap: 10 },
  confirmTitle: { fontSize: 20, fontFamily: 'CormorantGaramond_600SemiBold' },
  confirmBody: { color: '#F7F5F0', fontSize: 13, lineHeight: 19, marginBottom: 4 },
  confirmActionBtn: { height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  confirmActionTxt: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  confirmCancelBtn: { height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  confirmCancelTxt: { color: '#9A98A6', fontSize: 13, fontFamily: 'Inter_500Medium' },
});
