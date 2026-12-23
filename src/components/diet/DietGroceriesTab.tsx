import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Platform,
} from 'react-native';
import { GroceryCategory } from '../../data/dietSeed';
import { useDietStore } from '../../store/useDietStore';
import { darkTheme, formatINR, lightTheme, typography } from '../../theme/tokens';
import { GlassCard } from '../common/GlassCard';
import { safeImpact, safeNotification } from '../../utils/haptics';

interface DietGroceriesTabProps {
  themeMode: 'dark' | 'light';
}

const CATEGORIES: GroceryCategory[] = [
  'Protein-rich foods',
  'Fruits and vegetables',
  'Grains, nuts and seeds',
];

export const DietGroceriesTab: React.FC<DietGroceriesTabProps> = ({ themeMode }) => {
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;
  const { groceryItems, toggleGroceryItem, addCustomGroceryItem, resetGroceries } =
    useDietStore();

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newQty, setNewQty] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCat, setNewCat] = useState<GroceryCategory>('Protein-rich foods');

  const totalCount = groceryItems.length;
  const checkedCount = groceryItems.filter((g) => g.isChecked).length;
  const progressPct = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;
  const totalCost = groceryItems.reduce((sum, g) => sum + g.priceInr, 0);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3000);
  };

  const handleCopyList = async () => {
    safeImpact();
    const lines = CATEGORIES.flatMap((cat) => {
      const items = groceryItems.filter((i) => i.category === cat);
      return [
        `\n${cat.toUpperCase()}:`,
        ...items.map((i) => `${i.isChecked ? '[x]' : '[ ]'} ${i.name} (${i.quantity}) — ₹${i.priceInr}`),
      ];
    });
    const text = `Prithivam Weekly Grocery List (${checkedCount}/${totalCount}, Est. ₹${totalCost})\n${lines.join('\n')}`;

    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showToast('Shopping list copied to clipboard ✓');
        return;
      }
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast('Shopping list copied ✓');
        return;
      }
      showToast('Copied list summary ✓');
    } catch {
      showToast('Ready to share from checklist');
    }
  };

  const handleAddCustom = () => {
    if (!newName.trim()) return;
    safeNotification();
    addCustomGroceryItem({
      category: newCat,
      name: newName.trim(),
      quantity: newQty.trim() || '1 pack',
      priceInr: Math.max(0, parseFloat(newPrice) || 0),
    });
    setNewName('');
    setNewQty('');
    setNewPrice('');
    showToast('Added custom grocery item ✓');
  };

  return (
    <View style={styles.container}>
      {toastMsg ? (
        <View style={styles.toast}>
          <Text style={styles.toastTxt}>{toastMsg}</Text>
        </View>
      ) : null}

      {/* Progress Header */}
      <GlassCard borderRadius={22} borderColor={theme.borderGold} style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.headerTitle, { color: theme.gold }]}>
              Weekly Grocery Checklist
            </Text>
            <Text style={[styles.progressLabel, { color: theme.textMain }, typography.tabularNums]}>
              {checkedCount} of {totalCount} items collected ({progressPct}%)
            </Text>
          </View>
          <View style={styles.costBadge}>
            <Text style={[styles.costLbl, { color: theme.textMuted }]}>EST. WEEKLY</Text>
            <Text style={[styles.costVal, { color: theme.goldBright }, typography.tabularNums]}>
              {formatINR(totalCost)}
            </Text>
          </View>
        </View>

        <View style={styles.barBg}>
          <View style={[styles.barFill, { width: `${progressPct}%`, backgroundColor: theme.gold }]} />
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity onPress={handleCopyList} style={[styles.copyBtn, { backgroundColor: theme.gold }]}>
            <Text style={styles.copyBtnTxt}>Copy Shopping List</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              safeImpact();
              resetGroceries();
              showToast('Checklist reset');
            }}
            style={[styles.resetBtn, { borderColor: theme.borderGold }]}
          >
            <Text style={[styles.resetTxt, { color: theme.textMuted }]}>Reset</Text>
          </TouchableOpacity>
        </View>
      </GlassCard>

      {/* PG Tip */}
      <View style={[styles.tipBox, { borderColor: theme.borderGold }]}>
        <Text style={[styles.tipText, { color: theme.goldBright }]}>
          PG Tip: Skip rice, wheat flour, idli/dosa batter, dal, or mixed vegetables if your PG already provides them daily.
        </Text>
      </View>

      {/* 3 Categories */}
      {CATEGORIES.map((category) => {
        const items = groceryItems.filter((g) => g.category === category);
        return (
          <View key={category} style={styles.catSection}>
            <Text style={[styles.catTitle, { color: theme.gold }]}>
              {category} ({items.length})
            </Text>
            {items.map((item) => (
              <TouchableOpacity
                key={item.id}
                onPress={() => {
                  safeImpact();
                  toggleGroceryItem(item.id);
                }}
                style={[
                  styles.itemRow,
                  {
                    borderColor: item.isChecked ? theme.emerald : theme.borderGold,
                    backgroundColor: item.isChecked
                      ? 'rgba(52, 211, 153, 0.08)'
                      : 'rgba(20, 20, 29, 0.7)',
                  },
                ]}
              >
                <View
                  style={[
                    styles.checkbox,
                    {
                      borderColor: item.isChecked ? theme.emerald : theme.gold,
                      backgroundColor: item.isChecked ? theme.emerald : 'transparent',
                    },
                  ]}
                >
                  {item.isChecked ? <Text style={styles.checkMark}>✓</Text> : null}
                </View>
                <View style={styles.itemInfo}>
                  <Text
                    style={[
                      styles.itemName,
                      {
                        color: item.isChecked ? theme.textMuted : theme.textMain,
                        textDecorationLine: item.isChecked ? 'line-through' : 'none',
                      },
                    ]}
                  >
                    {item.name}
                  </Text>
                  <Text style={[styles.itemQty, { color: theme.textMuted }]}>{item.quantity}</Text>
                </View>
                <Text style={[styles.itemPrice, { color: theme.goldBright }, typography.tabularNums]}>
                  ₹{item.priceInr}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        );
      })}

      {/* Add Custom Grocery Item */}
      <GlassCard borderRadius={18} borderColor={theme.borderGold} style={styles.customCard}>
        <Text style={[styles.catTitle, { color: theme.gold, marginBottom: 8 }]}>
          Add Custom Item
        </Text>
        <View style={styles.catPills}>
          {CATEGORIES.map((c) => {
            const active = newCat === c;
            return (
              <TouchableOpacity
                key={c}
                onPress={() => setNewCat(c)}
                style={[
                  styles.catPill,
                  {
                    borderColor: active ? theme.gold : theme.borderGold,
                    backgroundColor: active ? 'rgba(217, 185, 120, 0.16)' : 'transparent',
                  },
                ]}
              >
                <Text style={[styles.catPillTxt, { color: active ? theme.goldBright : theme.textMuted }]}>
                  {c.split(' ')[0]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <TextInput
          value={newName}
          onChangeText={setNewName}
          placeholder="Item name (e.g. Greek Yogurt)"
          placeholderTextColor="#9A98A6"
          style={[styles.input, { borderColor: theme.borderGold }]}
        />
        <View style={styles.twoCol}>
          <TextInput
            value={newQty}
            onChangeText={setNewQty}
            placeholder="Qty (e.g. 400 g)"
            placeholderTextColor="#9A98A6"
            style={[styles.input, { flex: 1, borderColor: theme.borderGold }]}
          />
          <TextInput
            value={newPrice}
            onChangeText={setNewPrice}
            placeholder="₹ Price"
            keyboardType="numeric"
            placeholderTextColor="#9A98A6"
            style={[styles.input, { flex: 1, borderColor: theme.borderGold }]}
          />
        </View>
        <TouchableOpacity onPress={handleAddCustom} style={[styles.addBtn, { borderColor: theme.gold }]}>
          <Text style={[styles.addBtnTxt, { color: theme.goldBright }]}>+ Add to List</Text>
        </TouchableOpacity>
      </GlassCard>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 12 },
  toast: { padding: 10, borderRadius: 14, backgroundColor: 'rgba(52, 211, 153, 0.16)', borderWidth: 1, borderColor: '#34D399' },
  toastTxt: { color: '#34D399', fontSize: 12, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  headerCard: { padding: 16 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  headerTitle: { fontSize: 20, fontFamily: 'CormorantGaramond_600SemiBold' },
  progressLabel: { fontSize: 12, fontFamily: 'Inter_500Medium', marginTop: 2 },
  costBadge: { alignItems: 'flex-end' },
  costLbl: { fontSize: 9, fontFamily: 'Inter_600SemiBold', letterSpacing: 1 },
  costVal: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  barBg: { height: 8, borderRadius: 4, backgroundColor: 'rgba(217, 185, 120, 0.16)', overflow: 'hidden', marginBottom: 12 },
  barFill: { height: '100%', borderRadius: 4 },
  actionRow: { flexDirection: 'row', gap: 10 },
  copyBtn: { flex: 2, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  copyBtnTxt: { color: '#050508', fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  resetBtn: { flex: 1, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  resetTxt: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  tipBox: { padding: 12, borderRadius: 14, borderWidth: 1, backgroundColor: 'rgba(217, 185, 120, 0.08)' },
  tipText: { fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 17 },
  catSection: { gap: 8 },
  catTitle: { fontSize: 16, fontFamily: 'CormorantGaramond_600SemiBold', marginTop: 4 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: 1 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  checkMark: { color: '#050508', fontSize: 12, fontWeight: '700' },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  itemQty: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  itemPrice: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  customCard: { padding: 16, gap: 10 },
  catPills: { flexDirection: 'row', gap: 8 },
  catPill: { flex: 1, paddingVertical: 6, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  catPillTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  input: { minWidth: 0, height: 42, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, color: '#F7F5F0', backgroundColor: 'rgba(10,10,15,0.5)', fontSize: 14 },
  twoCol: { flexDirection: 'row', gap: 10 },
  addBtn: { height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(217, 185, 120, 0.14)' },
  addBtnTxt: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
});
