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
import { AssetCategory, PlatformType } from '../../types';
import { LuxuryIcon } from '../common/LuxuryIcon';
import { darkTheme, lightTheme } from '../../theme/tokens';

interface AddAssetModalProps {
  visible: boolean;
  onClose: () => void;
  defaultCategory?: AssetCategory;
}

const CATEGORIES: AssetCategory[] = ['SIPs', 'Stocks', 'Gold', 'US ETFs'];
const PLATFORMS: PlatformType[] = [
  'Groww',
  'Zerodha Coin',
  'Zerodha Kite',
  'INDmoney',
];

export const AddAssetModal: React.FC<AddAssetModalProps> = ({
  visible,
  onClose,
  defaultCategory = 'SIPs',
}) => {
  const { addHolding, themeMode } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const [name, setName] = useState('');
  const [owner, setOwner] = useState<'Mine' | 'Girlfriend'>('Mine');
  const [category, setCategory] = useState<AssetCategory>(defaultCategory);
  const [platform, setPlatform] = useState<PlatformType>('Zerodha Coin');
  const [monthlySip, setMonthlySip] = useState('');
  const [units, setUnits] = useState('');
  const [currentPrice, setCurrentPrice] = useState('');

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter asset/fund name');
      return;
    }

    const parsedUnits = parseFloat(units) || 1;
    const parsedPrice = parseFloat(currentPrice) || 0;
    const parsedSip = parseFloat(monthlySip) || 0;

    if (parsedPrice <= 0 && parsedSip <= 0) {
      Alert.alert('Required', 'Please enter current price or monthly SIP amount');
      return;
    }

    safeNotification();

    const investedAmount = parsedUnits * parsedPrice;

    addHolding({
      name: name.trim(),
      owner,
      category,
      platform,
      monthlySip: parsedSip,
      units: parsedUnits,
      currentPrice: parsedPrice > 0 ? parsedPrice : parsedSip,
      investedAmount: investedAmount > 0 ? investedAmount : parsedSip * 12,
      dayChangePercent: parseFloat(((Math.random() * 2) - 0.5).toFixed(2)),
    });

    setName('');
    setMonthlySip('');
    setUnits('');
    setCurrentPrice('');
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
              backgroundColor: themeMode === 'dark' ? '#0E0E14' : '#FFFFFF',
              borderColor: theme.borderGold,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <LuxuryIcon name="wealth" size={20} focused />
              <Text style={[styles.headerTitle, { color: theme.gold }]}>
                Add SIP / Asset Holding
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
            {/* Account Owner */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              ACCOUNT OWNER
            </Text>
            <View style={styles.pillRow}>
              {(['Mine', 'Girlfriend'] as const).map((opt) => {
                const isSel = owner === opt;
                return (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => {
                      safeImpact();
                      setOwner(opt);
                    }}
                    style={[
                      styles.choicePill,
                      isSel && {
                        backgroundColor: opt === 'Mine' ? theme.gold : theme.rose,
                        borderColor: opt === 'Mine' ? theme.gold : theme.rose,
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
                      {opt === 'Mine' ? 'Mine (My Vault)' : 'Girlfriend'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Asset Category */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              ASSET CATEGORY
            </Text>
            <View style={styles.catGrid}>
              {CATEGORIES.map((cat) => {
                const isSel = category === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => {
                      safeImpact();
                      setCategory(cat);
                    }}
                    style={[
                      styles.catCard,
                      isSel && {
                        borderColor: theme.gold,
                        backgroundColor: 'rgba(217, 185, 120, 0.18)',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.catCardText,
                        {
                          color: isSel ? theme.goldBright : theme.textMuted,
                          fontFamily: isSel ? 'Inter_600SemiBold' : 'Inter_400Regular',
                        },
                      ]}
                    >
                      {cat} {cat === 'SIPs' ? '★' : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Asset Name */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              ASSET / FUND NAME
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Parag Parikh Flexi Cap Fund"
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
              autoFocus
            />

            {/* Platform Selector */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              BROKER / PLATFORM
            </Text>
            <View style={styles.pillRowWrap}>
              {PLATFORMS.map((plat) => {
                const isSel = platform === plat;
                return (
                  <TouchableOpacity
                    key={plat}
                    onPress={() => {
                      safeImpact();
                      setPlatform(plat);
                    }}
                    style={[
                      styles.platformPill,
                      isSel && {
                        borderColor: theme.gold,
                        backgroundColor: 'rgba(217, 185, 120, 0.2)',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.platformText,
                        {
                          color: isSel ? theme.goldBright : theme.textMuted,
                          fontFamily: isSel ? 'Inter_600SemiBold' : 'Inter_400Regular',
                        },
                      ]}
                    >
                      {plat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Monthly SIP (₹) */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              MONTHLY SIP (₹) — IF APPLICABLE
            </Text>
            <TextInput
              value={monthlySip}
              onChangeText={setMonthlySip}
              placeholder="e.g. 25000"
              placeholderTextColor={theme.textMuted}
              keyboardType="numeric"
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

            {/* Units & Current Price */}
            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                  UNITS / QUANTITY
                </Text>
                <TextInput
                  value={units}
                  onChangeText={setUnits}
                  placeholder="e.g. 150"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="numeric"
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
              </View>

              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                  CURRENT PRICE (₹)
                </Text>
                <TextInput
                  value={currentPrice}
                  onChangeText={setCurrentPrice}
                  placeholder="e.g. 84.50"
                  placeholderTextColor={theme.textMuted}
                  keyboardType="numeric"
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
              </View>
            </View>

            {/* Save Button */}
            <TouchableOpacity
              onPress={handleSave}
              activeOpacity={0.8}
              style={[styles.saveBtn, { backgroundColor: theme.gold }]}
            >
              <Text style={styles.saveBtnText}>Save Holding into Vault</Text>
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
  fieldLabel: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.2,
    marginTop: 14,
    marginBottom: 8,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 10,
  },
  choicePill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.2)',
    backgroundColor: 'rgba(20, 20, 29, 0.5)',
    alignItems: 'center',
  },
  choiceText: {
    fontSize: 12,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catCard: {
    width: '48%',
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.2)',
    backgroundColor: 'rgba(20, 20, 29, 0.5)',
    alignItems: 'center',
  },
  catCardText: {
    fontSize: 12,
  },
  textInput: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  pillRowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  platformPill: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.2)',
    backgroundColor: 'rgba(20, 20, 29, 0.5)',
  },
  platformText: {
    fontSize: 12,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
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
