import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Platform,
} from 'react-native';
import { HoldingAssetClass } from '../../types';
import { useAppStore } from '../../store/useAppStore';
import { useWealthStore } from '../../store/useWealthStore';
import { darkTheme, lightTheme } from '../../theme/tokens';
import { safeImpact, safeNotification } from '../../utils/haptics';

interface AddHoldingModalProps {
  visible: boolean;
  prefill?: { name?: string; ticker?: string; assetClass?: HoldingAssetClass } | null;
  onClose: () => void;
}

const ASSET_CLASSES: { key: HoldingAssetClass; label: string }[] = [
  { key: 'STOCKS_ETFS', label: 'Stocks & ETFs' },
  { key: 'US_STOCKS', label: 'US Stocks' },
  { key: 'MUTUAL_FUNDS', label: 'Mutual Funds' },
];

export const AddHoldingModal: React.FC<AddHoldingModalProps> = ({
  visible,
  prefill,
  onClose,
}) => {
  const { addHolding, themeMode, currentRole } = useAppStore();
  const { quotes, refreshMarketQuotes } = useWealthStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const [name, setName] = useState('');
  const [ticker, setTicker] = useState('');
  const [assetClass, setAssetClass] = useState<HoldingAssetClass>('STOCKS_ETFS');
  const [owner, setOwner] = useState<'Mine' | 'Girlfriend'>(
    currentRole === 'girlfriend' ? 'Girlfriend' : 'Mine'
  );
  const [sharesStr, setSharesStr] = useState('');
  const [avgPriceStr, setAvgPriceStr] = useState('');
  const [investedStr, setInvestedStr] = useState('');
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (!visible) return;
    setErrMsg('');
    setName(prefill?.name || '');
    setTicker(prefill?.ticker || '');
    setAssetClass(prefill?.assetClass || 'STOCKS_ETFS');
    setOwner(currentRole === 'girlfriend' ? 'Girlfriend' : 'Mine');
    setSharesStr('');
    setAvgPriceStr('');
    setInvestedStr('');
  }, [visible, prefill, currentRole]);

  const handleSharesOrAvgChange = (nextShares: string, nextAvg: string) => {
    setSharesStr(nextShares);
    setAvgPriceStr(nextAvg);
    const s = parseFloat(nextShares);
    const a = parseFloat(nextAvg);
    if (!isNaN(s) && !isNaN(a) && s > 0 && a > 0) {
      setInvestedStr((s * a).toFixed(2));
    }
  };

  const handleInvestedChange = (nextInv: string) => {
    setInvestedStr(nextInv);
    const s = parseFloat(sharesStr);
    const inv = parseFloat(nextInv);
    if (!isNaN(s) && !isNaN(inv) && s > 0 && inv > 0) {
      setAvgPriceStr((inv / s).toFixed(2));
    }
  };

  const handleSave = () => {
    const shares = parseFloat(sharesStr) || 0;
    const avg = parseFloat(avgPriceStr) || 0;
    const invested = parseFloat(investedStr) || shares * avg;
    if (!name.trim() || shares <= 0 || invested <= 0) {
      setErrMsg('Enter holding name, shares, and buy price or total invested.');
      return;
    }

    const cleanTicker = ticker.trim().toUpperCase();
    const livePx = cleanTicker && quotes[cleanTicker]?.price ? quotes[cleanTicker].price : avg;
    safeNotification();
    addHolding({
      name: name.trim(),
      ticker: cleanTicker || undefined,
      owner,
      category:
        assetClass === 'MUTUAL_FUNDS'
          ? 'SIPs'
          : assetClass === 'US_STOCKS'
            ? 'US ETFs'
            : 'Stocks',
      assetClass,
      platform: 'Groww',
      monthlySip: 0,
      units: shares,
      shares,
      avgPrice: avg || invested / shares,
      currentPrice: livePx,
      lastPrice: livePx,
      prevClose: livePx,
      investedAmount: invested,
      dayChangePercent: cleanTicker && quotes[cleanTicker] ? quotes[cleanTicker].dayChangePct : 0,
    });
    if (cleanTicker) refreshMarketQuotes([cleanTicker]);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { borderColor: theme.borderGold }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.gold }]}>Add Stock / ETF / MF</Text>
            <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { borderColor: theme.borderGold }]}>
              <Text style={styles.closeTxt}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            <Text style={[styles.lbl, { color: theme.textMuted }]}>OWNER</Text>
            <View style={styles.row}>
              {(['Mine', 'Girlfriend'] as const).map((o) => {
                const active = owner === o;
                return (
                  <TouchableOpacity
                    key={o}
                    onPress={() => {
                      safeImpact();
                      setOwner(o);
                    }}
                    style={[
                      styles.pill,
                      {
                        borderColor: active ? theme.gold : theme.borderGold,
                        backgroundColor: active ? 'rgba(217,185,120,0.16)' : 'transparent',
                      },
                    ]}
                  >
                    <Text style={[styles.pillTxt, { color: active ? theme.goldBright : theme.textMuted }]}>
                      {o}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.lbl, { color: theme.textMuted }]}>ASSET CLASS</Text>
            <View style={styles.row}>
              {ASSET_CLASSES.map((c) => {
                const active = assetClass === c.key;
                return (
                  <TouchableOpacity
                    key={c.key}
                    onPress={() => {
                      safeImpact();
                      setAssetClass(c.key);
                    }}
                    style={[
                      styles.pill,
                      {
                        borderColor: active ? theme.gold : theme.borderGold,
                        backgroundColor: active ? 'rgba(217,185,120,0.16)' : 'transparent',
                      },
                    ]}
                  >
                    <Text style={[styles.pillTxt, { color: active ? theme.goldBright : theme.textMuted }]} numberOfLines={1}>
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.lbl, { color: theme.textMuted }]}>NAME</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. ICICI Prudent.Nifty"
              placeholderTextColor="#9A98A6"
              style={[styles.input, { borderColor: theme.borderGold }]}
            />

            <Text style={[styles.lbl, { color: theme.textMuted }]}>TICKER / MF SCHEME CODE</Text>
            <TextInput
              value={ticker}
              onChangeText={setTicker}
              placeholder="e.g. NIFTYIETF.NS or 120503"
              placeholderTextColor="#9A98A6"
              autoCapitalize="characters"
              style={[styles.input, { borderColor: theme.borderGold }]}
            />

            <View style={styles.row}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.lbl, { color: theme.textMuted }]}>SHARES / UNITS</Text>
                <TextInput
                  value={sharesStr}
                  onChangeText={(t) => handleSharesOrAvgChange(t, avgPriceStr)}
                  keyboardType="numeric"
                  placeholder="11"
                  placeholderTextColor="#9A98A6"
                  style={[styles.input, { borderColor: theme.borderGold }]}
                />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.lbl, { color: theme.textMuted }]}>AVG BUY PRICE (₹)</Text>
                <TextInput
                  value={avgPriceStr}
                  onChangeText={(t) => handleSharesOrAvgChange(sharesStr, t)}
                  keyboardType="numeric"
                  placeholder="273.51"
                  placeholderTextColor="#9A98A6"
                  style={[styles.input, { borderColor: theme.borderGold }]}
                />
              </View>
            </View>

            <Text style={[styles.lbl, { color: theme.textMuted }]}>TOTAL INVESTED (₹ AUTO-CALCULATED)</Text>
            <TextInput
              value={investedStr}
              onChangeText={handleInvestedChange}
              keyboardType="numeric"
              placeholder="3008.61"
              placeholderTextColor="#9A98A6"
              style={[styles.input, { borderColor: theme.borderGold }]}
            />

            {errMsg ? <Text style={styles.errTxt}>{errMsg}</Text> : null}

            <TouchableOpacity onPress={handleSave} style={[styles.saveBtn, { backgroundColor: theme.gold }]}>
              <Text style={styles.saveTxt}>Save Holding</Text>
            </TouchableOpacity>
          </ScrollView>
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
    maxHeight: '88%',
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    paddingTop: 18,
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'ios' ? 34 : 22,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  title: { fontSize: 20, fontFamily: 'CormorantGaramond_600SemiBold' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  closeTxt: { color: '#9A98A6', fontSize: 14 },
  scroll: { paddingBottom: 18, gap: 6 },
  lbl: { fontSize: 10, fontFamily: 'Inter_600SemiBold', letterSpacing: 1, marginTop: 8, marginBottom: 4 },
  row: { flexDirection: 'row', gap: 8 },
  pill: { flex: 1, minWidth: 0, paddingVertical: 8, paddingHorizontal: 6, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  pillTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  input: { minWidth: 0, height: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, color: '#F7F5F0', backgroundColor: 'rgba(10,10,15,0.6)', fontSize: 16 },
  errTxt: { color: '#FB7185', fontSize: 12, textAlign: 'center', marginTop: 6 },
  saveBtn: { marginTop: 14, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  saveTxt: { color: '#050508', fontSize: 14, fontFamily: 'Inter_600SemiBold' },
});
