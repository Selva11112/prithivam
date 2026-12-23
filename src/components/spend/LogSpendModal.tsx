import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { safeImpact, safeNotification } from '../../utils/haptics';
import { useAppStore } from '../../store/useAppStore';
import { BrandLogo, BrandAppKey, BRAND_REGISTRY } from '../common/BrandLogos';
import { LuxuryIcon } from '../common/LuxuryIcon';
import { SpendCategory } from '../../types';
import { darkTheme, lightTheme } from '../../theme/tokens';

interface LogSpendModalProps {
  visible: boolean;
  onClose: () => void;
  defaultCategory?: SpendCategory;
}

const CATEGORY_GROUPS: {
  category: SpendCategory;
  apps: BrandAppKey[];
}[] = [
  {
    category: 'Travel',
    apps: ['rapido', 'uber', 'ola', 'irctc', 'metro', 'redbus'],
  },
  {
    category: 'Online Food',
    apps: ['swiggy', 'zomato', 'toing'],
  },
  {
    category: 'Quick Groceries',
    apps: ['instamart', 'blinkit', 'zepto', 'flipkart_min', 'amazon_now'],
  },
  {
    category: 'Outings & Dining',
    apps: ['movies', 'dining_out'],
  },
];

export const LogSpendModal: React.FC<LogSpendModalProps> = ({
  visible,
  onClose,
  defaultCategory = 'Online Food',
}) => {
  const { addExpense, themeMode } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const [selectedApp, setSelectedApp] = useState<BrandAppKey>('swiggy');
  const [selectedCategory, setSelectedCategory] = useState<SpendCategory>(defaultCategory);
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [spentOn, setSpentOn] = useState<'Both' | 'Me' | 'Girlfriend'>('Both');
  const [paidBy, setPaidBy] = useState<'Me' | 'Girlfriend'>('Me');

  const handleSelectApp = (appKey: BrandAppKey, cat: SpendCategory) => {
    safeImpact();
    setSelectedApp(appKey);
    setSelectedCategory(cat);
    if (!title) {
      setTitle(BRAND_REGISTRY[appKey].name);
    }
  };

  const handleSave = () => {
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid expense amount in ₹');
      return;
    }

    safeNotification();
    const today = new Date().toISOString().split('T')[0];

    addExpense({
      title: title.trim() || BRAND_REGISTRY[selectedApp].name,
      amount: parsedAmount,
      category: selectedCategory,
      appKey: selectedApp,
      spentOn,
      paidBy,
      date: today,
      note: note.trim() || undefined,
    });

    // Reset fields
    setAmount('');
    setTitle('');
    setNote('');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View
          style={[
            styles.sheet,
            {
              backgroundColor:
                themeMode === 'dark' ? '#0E0E14' : '#FFFFFF',
              borderColor: theme.borderGold,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <LuxuryIcon name="spend" size={20} focused />
              <Text style={[styles.headerTitle, { color: theme.gold }]}>
                Log Luxury Spend
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { borderColor: theme.borderGold }]}
            >
              <LuxuryIcon name="close" size={16} strokeColor={theme.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            {/* Amount Input Hero */}
            <View
              style={[
                styles.amountHero,
                {
                  backgroundColor:
                    themeMode === 'dark'
                      ? 'rgba(20, 20, 29, 0.8)'
                      : 'rgba(244, 238, 229, 0.6)',
                  borderColor: theme.borderGold,
                },
              ]}
            >
              <Text style={[styles.amountCurrency, { color: theme.gold }]}>₹</Text>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                placeholder="0"
                placeholderTextColor={theme.textMuted}
                keyboardType="numeric"
                style={[styles.amountInput, { color: theme.textMain }]}
                autoFocus
              />
            </View>

            {/* Select Brand Logo (Grouped by 4 Categories) */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              SELECT BRAND / APP
            </Text>
            <View style={styles.groupsContainer}>
              {CATEGORY_GROUPS.map((group) => (
                <View key={group.category} style={styles.groupSection}>
                  <Text style={[styles.groupTitle, { color: theme.goldBright }]}>
                    {group.category}
                  </Text>
                  <View style={styles.brandRow}>
                    {group.apps.map((appKey) => {
                      const isSelected = selectedApp === appKey;
                      const meta = BRAND_REGISTRY[appKey];
                      return (
                        <TouchableOpacity
                          key={appKey}
                          onPress={() => handleSelectApp(appKey, group.category)}
                          style={[
                            styles.brandItem,
                            isSelected && {
                              borderColor: theme.gold,
                              backgroundColor: 'rgba(217, 185, 120, 0.15)',
                            },
                          ]}
                        >
                          <BrandLogo appKey={appKey} size={32} />
                          <Text
                            style={[
                              styles.brandName,
                              {
                                color: isSelected ? theme.goldBright : theme.textMuted,
                                fontFamily: isSelected
                                  ? 'Inter_600SemiBold'
                                  : 'Inter_400Regular',
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {meta.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>

            {/* Title / Description */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              EXPENSE TITLE / ITEM
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Truffle Pasta & Gelato"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.textInput,
                {
                  color: theme.textMain,
                  backgroundColor:
                    themeMode === 'dark'
                      ? 'rgba(20, 20, 29, 0.7)'
                      : 'rgba(244, 238, 229, 0.5)',
                  borderColor: theme.borderGold,
                },
              ]}
            />

            {/* Note */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              OPTIONAL NOTE
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="e.g. Celebrated promotion 🥂"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.textInput,
                {
                  color: theme.textMain,
                  backgroundColor:
                    themeMode === 'dark'
                      ? 'rgba(20, 20, 29, 0.7)'
                      : 'rgba(244, 238, 229, 0.5)',
                  borderColor: theme.borderGold,
                },
              ]}
            />

            {/* Spent On Switch */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              SPENT ON
            </Text>
            <View style={styles.pillSelector}>
              {(['Both', 'Me', 'Girlfriend'] as const).map((opt) => {
                const isSel = spentOn === opt;
                return (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => {
                      safeImpact();
                      setSpentOn(opt);
                    }}
                    style={[
                      styles.choicePill,
                      isSel && {
                        backgroundColor: theme.gold,
                        borderColor: theme.gold,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.choiceText,
                        {
                          color: isSel ? '#050508' : theme.textMuted,
                          fontFamily: isSel ? 'Inter_600SemiBold' : 'Inter_400Regular',
                        },
                      ]}
                    >
                      {opt === 'Both' ? 'Both (50/50)' : opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Paid By Switch */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              PAID BY
            </Text>
            <View style={styles.pillSelector}>
              {(['Me', 'Girlfriend'] as const).map((opt) => {
                const isSel = paidBy === opt;
                return (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => {
                      safeImpact();
                      setPaidBy(opt);
                    }}
                    style={[
                      styles.choicePill,
                      isSel && {
                        backgroundColor: theme.rose,
                        borderColor: theme.rose,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.choiceText,
                        {
                          color: isSel ? '#050508' : theme.textMuted,
                          fontFamily: isSel ? 'Inter_600SemiBold' : 'Inter_400Regular',
                        },
                      ]}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Save Button */}
            <TouchableOpacity
              onPress={handleSave}
              activeOpacity={0.8}
              style={[styles.saveBtn, { backgroundColor: theme.gold }]}
            >
              <Text style={styles.saveBtnText}>Record Expense</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  sheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '90%',
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'CormorantGaramond_600SemiBold',
    letterSpacing: 0.5,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20, 20, 29, 0.5)',
  },
  scrollBody: {
    paddingBottom: 40,
  },
  amountHero: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 16,
  },
  amountCurrency: {
    fontSize: 32,
    fontFamily: 'CormorantGaramond_600SemiBold',
    marginRight: 6,
  },
  amountInput: {
    fontSize: 38,
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
    minWidth: 120,
  },
  fieldLabel: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.2,
    marginTop: 14,
    marginBottom: 8,
  },
  groupsContainer: {
    gap: 12,
  },
  groupSection: {
    flexDirection: 'column',
    gap: 6,
  },
  groupTitle: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  brandRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  brandItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.15)',
    backgroundColor: 'rgba(20, 20, 29, 0.5)',
  },
  brandName: {
    fontSize: 11,
  },
  textInput: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  pillSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  choicePill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.2)',
    backgroundColor: 'rgba(20, 20, 29, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceText: {
    fontSize: 12,
  },
  saveBtn: {
    marginTop: 24,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#D9B978',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  saveBtnText: {
    color: '#050508',
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.5,
  },
});
