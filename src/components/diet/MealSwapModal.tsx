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
import { DIET_FOOD_ITEMS, DietMealItem } from '../../data/dietSeed';
import { MealSwapEntry } from '../../store/useDietStore';
import { darkTheme, lightTheme } from '../../theme/tokens';
import { safeImpact, safeNotification } from '../../utils/haptics';

interface MealSwapModalProps {
  visible: boolean;
  meal: DietMealItem | null;
  existingSwap?: MealSwapEntry;
  themeMode: 'dark' | 'light';
  onClose: () => void;
  onSave: (swap: MealSwapEntry) => void;
}

export const MealSwapModal: React.FC<MealSwapModalProps> = ({
  visible,
  meal,
  existingSwap,
  themeMode,
  onClose,
  onSave,
}) => {
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;
  const [itemsText, setItemsText] = useState('');
  const [proteinStr, setProteinStr] = useState('');
  const [fibreStr, setFibreStr] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!visible) return;
    setErrorMsg('');
    if (existingSwap) {
      setItemsText(existingSwap.itemsText);
      setProteinStr(String(existingSwap.proteinG));
      setFibreStr(String(existingSwap.fibreG));
    } else if (meal) {
      setItemsText('');
      setProteinStr(String(meal.proteinG));
      setFibreStr(String(meal.fibreG));
    }
  }, [visible, meal, existingSwap]);

  const handleQuickPick = (food: (typeof DIET_FOOD_ITEMS)[number]) => {
    safeImpact();
    const label = `${food.name} (${food.serving})`;
    setItemsText((prev) => (prev.trim() ? `${prev.trim()} + ${label}` : label));
    setProteinStr((prev) => {
      const cur = itemsText.trim() ? parseFloat(prev) || 0 : 0;
      return String(Number((cur + food.proteinG).toFixed(1)));
    });
    setFibreStr((prev) => {
      const cur = itemsText.trim() ? parseFloat(prev) || 0 : 0;
      return String(Number((cur + food.fibreG).toFixed(1)));
    });
  };

  const handleSave = () => {
    if (!itemsText.trim()) {
      setErrorMsg('Please enter what you ate instead.');
      return;
    }
    safeNotification();
    onSave({
      itemsText: itemsText.trim(),
      proteinG: Math.max(0, parseFloat(proteinStr) || 0),
      fibreG: Math.max(0, parseFloat(fibreStr) || 0),
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { borderColor: theme.borderGold }]}>
          <View style={styles.header}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.kicker, { color: theme.textMuted }]}>
                ATE INSTEAD · {meal?.time}
              </Text>
              <Text style={[styles.title, { color: theme.gold }]} numberOfLines={1}>
                Swap {meal?.label || 'Meal'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { borderColor: theme.borderGold }]}>
              <Text style={styles.closeTxt}>✕</Text>
            </TouchableOpacity>
          </View>

          {meal ? (
            <Text style={[styles.origText, { color: theme.textMuted }]} numberOfLines={2}>
              Original: {meal.itemsText} ({meal.proteinG}g P · {meal.fibreG}g F)
            </Text>
          ) : null}

          <Text style={[styles.label, { color: theme.textMuted }]}>WHAT DID YOU EAT INSTEAD?</Text>
          <TextInput
            value={itemsText}
            onChangeText={(t) => {
              setItemsText(t);
              setErrorMsg('');
            }}
            placeholder="e.g. 2 dosa + peanut chutney"
            placeholderTextColor="#9A98A6"
            style={[styles.input, { borderColor: theme.borderGold }]}
          />

          <Text style={[styles.label, { color: theme.textMuted }]}>QUICK-PICK FOODS (AUTO-FILLS MACROS)</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsScroll}
          >
            {DIET_FOOD_ITEMS.slice(0, 10).map((food) => (
              <TouchableOpacity
                key={food.id}
                onPress={() => handleQuickPick(food)}
                style={[styles.chip, { borderColor: theme.borderGold }]}
              >
                <Text style={[styles.chipText, { color: theme.goldBright }]}>
                  + {food.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.twoCol}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.label, { color: theme.textMuted }]}>PROTEIN (G)</Text>
              <TextInput
                value={proteinStr}
                onChangeText={setProteinStr}
                keyboardType="numeric"
                style={[styles.input, { borderColor: theme.borderGold }]}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.label, { color: theme.textMuted }]}>FIBRE (G)</Text>
              <TextInput
                value={fibreStr}
                onChangeText={setFibreStr}
                keyboardType="numeric"
                style={[styles.input, { borderColor: theme.borderGold }]}
              />
            </View>
          </View>

          {errorMsg ? <Text style={styles.errText}>{errorMsg}</Text> : null}

          <TouchableOpacity onPress={handleSave} style={[styles.saveBtn, { backgroundColor: theme.gold }]}>
            <Text style={styles.saveBtnTxt}>Save Replacement</Text>
          </TouchableOpacity>
        </View>
      </View>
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
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  kicker: { fontSize: 10, fontFamily: 'Inter_600SemiBold', letterSpacing: 1.2 },
  title: { fontSize: 20, fontFamily: 'CormorantGaramond_600SemiBold' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  closeTxt: { color: '#9A98A6', fontSize: 14 },
  origText: { fontSize: 12, fontFamily: 'Inter_400Regular', marginBottom: 10 },
  label: { fontSize: 10, fontFamily: 'Inter_600SemiBold', letterSpacing: 1, marginTop: 10, marginBottom: 6 },
  input: { height: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, color: '#F7F5F0', backgroundColor: 'rgba(10,10,15,0.6)', fontSize: 16 },
  chipsScroll: { gap: 8, paddingVertical: 4 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 1, backgroundColor: 'rgba(217, 185, 120, 0.12)' },
  chipText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  twoCol: { flexDirection: 'row', gap: 10 },
  errText: { color: '#FB7185', fontSize: 12, textAlign: 'center', marginTop: 10 },
  saveBtn: { marginTop: 16, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  saveBtnTxt: { color: '#050508', fontSize: 14, fontFamily: 'Inter_600SemiBold' },
});
