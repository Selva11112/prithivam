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
import { AssetHolding } from '../../types';
import { useAppStore } from '../../store/useAppStore';
import { useWealthStore } from '../../store/useWealthStore';
import { darkTheme, formatINR, lightTheme, typography } from '../../theme/tokens';
import { safeImpact, safeNotification } from '../../utils/haptics';

interface HoldingDetailModalProps {
  visible: boolean;
  holding: AssetHolding | null;
  onClose: () => void;
}

export const HoldingDetailModal: React.FC<HoldingDetailModalProps> = ({
  visible,
  holding,
  onClose,
}) => {
  const { themeMode, updateHolding, logBuyShares, logSellShares, deleteHolding } =
    useAppStore();
  const { quotes } = useWealthStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const [mode, setMode] = useState<'view' | 'edit' | 'buy' | 'sell'>('view');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [draftName, setDraftName] = useState('');
  const [draftTicker, setDraftTicker] = useState('');
  const [draftShares, setDraftShares] = useState('');
  const [draftAvg, setDraftAvg] = useState('');
  const [tradeShares, setTradeShares] = useState('');
  const [tradePrice, setTradePrice] = useState('');
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (!visible || !holding) return;
    setMode('view');
    setConfirmDeleteOpen(false);
    setErrMsg('');
    const shares = holding.shares ?? holding.units;
    const avg = holding.avgPrice ?? (shares > 0 ? holding.investedAmount / shares : holding.currentPrice);
    const quote = holding.ticker ? quotes[holding.ticker] : undefined;
    const mktPrice = quote?.price ?? holding.lastPrice ?? holding.currentPrice;

    setDraftName(holding.name);
    setDraftTicker(holding.ticker || '');
    setDraftShares(String(shares));
    setDraftAvg(String(Number(avg.toFixed(2))));
    setTradeShares('');
    setTradePrice(String(Number(mktPrice.toFixed(2))));
  }, [visible, holding]);

  if (!holding) return null;

  const shares = holding.shares ?? holding.units;
  const avgPrice =
    holding.avgPrice ?? (shares > 0 ? holding.investedAmount / shares : holding.currentPrice);
  const quote = holding.ticker ? quotes[holding.ticker] : undefined;
  const mktPrice = quote?.price ?? holding.lastPrice ?? holding.currentPrice;
  const prevClose = quote?.prevClose ?? holding.prevClose ?? mktPrice;
  const dayPct =
    quote?.dayChangePct ??
    (prevClose > 0 ? ((mktPrice - prevClose) / prevClose) * 100 : holding.dayChangePercent || 0);

  const invested = holding.investedAmount;
  const currentVal = shares * mktPrice;
  const oneDayPnl = shares * (mktPrice - prevClose);
  const totalPnl = currentVal - invested;
  const totalPnlPct = invested > 0 ? (totalPnl / invested) * 100 : 0;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { borderColor: theme.borderGold }]}>
          <View style={styles.header}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.kicker, { color: theme.textMuted }]}>
                {holding.ticker || holding.platform} · {holding.owner.toUpperCase()}
              </Text>
              <Text style={[styles.title, { color: theme.gold }]} numberOfLines={1}>
                {holding.name}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { borderColor: theme.borderGold }]}>
              <Text style={styles.closeTxt}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
            {/* Live Market Price Pill */}
            <View style={[styles.mktStrip, { borderColor: theme.borderGold }]}>
              <Text style={[styles.mktLabel, { color: theme.textMuted }, typography.tabularNums]}>
                Mkt {formatINR(mktPrice, true)}{' '}
                <Text style={{ color: dayPct >= 0 ? theme.emerald : theme.coral }}>
                  ({dayPct >= 0 ? '+' : ''}{dayPct.toFixed(2)}%)
                </Text>
              </Text>
              <Text style={[styles.mktLabel, { color: theme.textMain }, typography.tabularNums]}>
                {shares} shares · Avg {formatINR(avgPrice, true)}
              </Text>
            </View>

            {mode === 'view' ? (
              <>
                <View style={styles.metricsGrid}>
                  <View style={[styles.metricBox, { borderColor: theme.borderGold }]}>
                    <Text style={[styles.mLbl, { color: theme.textMuted }]}>CURRENT</Text>
                    <Text style={[styles.mVal, { color: theme.textMain }, typography.tabularNums]}>
                      {formatINR(currentVal, true)}
                    </Text>
                  </View>
                  <View style={[styles.metricBox, { borderColor: theme.borderGold }]}>
                    <Text style={[styles.mLbl, { color: theme.textMuted }]}>INVESTED</Text>
                    <Text style={[styles.mVal, { color: theme.textMain }, typography.tabularNums]}>
                      {formatINR(invested, true)}
                    </Text>
                  </View>
                  <View style={[styles.metricBox, { borderColor: theme.borderGold }]}>
                    <Text style={[styles.mLbl, { color: theme.textMuted }]}>1D P&L</Text>
                    <Text
                      style={[
                        styles.mVal,
                        { color: oneDayPnl >= 0 ? theme.emerald : theme.coral },
                        typography.tabularNums,
                      ]}
                    >
                      {oneDayPnl >= 0 ? '+' : ''}{formatINR(oneDayPnl, true)}
                    </Text>
                  </View>
                  <View style={[styles.metricBox, { borderColor: theme.borderGold }]}>
                    <Text style={[styles.mLbl, { color: theme.textMuted }]}>TOTAL P&L</Text>
                    <Text
                      style={[
                        styles.mVal,
                        { color: totalPnl >= 0 ? theme.emerald : theme.coral },
                        typography.tabularNums,
                      ]}
                    >
                      {totalPnl >= 0 ? '+' : ''}{formatINR(totalPnl, true)} ({totalPnlPct >= 0 ? '+' : ''}{totalPnlPct.toFixed(2)}%)
                    </Text>
                  </View>
                </View>

                <View style={styles.btnGrid}>
                  <TouchableOpacity
                    onPress={() => {
                      safeImpact();
                      setMode('buy');
                    }}
                    style={[styles.actionBtn, { borderColor: theme.emerald, backgroundColor: 'rgba(52,211,153,0.12)' }]}
                  >
                    <Text style={[styles.actionTxt, { color: theme.emerald }]}>Log Buy (+ Shares)</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      safeImpact();
                      setMode('sell');
                    }}
                    style={[styles.actionBtn, { borderColor: theme.rose, backgroundColor: 'rgba(229,165,165,0.12)' }]}
                  >
                    <Text style={[styles.actionTxt, { color: theme.rose }]}>Log Sell (- Shares)</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      safeImpact();
                      setMode('edit');
                    }}
                    style={[styles.actionBtn, { borderColor: theme.gold }]}
                  >
                    <Text style={[styles.actionTxt, { color: theme.goldBright }]}>Edit Holding</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      safeImpact();
                      setConfirmDeleteOpen(true);
                    }}
                    style={[styles.actionBtn, { borderColor: 'rgba(251,113,133,0.4)' }]}
                  >
                    <Text style={[styles.actionTxt, { color: theme.coral }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : mode === 'edit' ? (
              <View style={styles.form}>
                <Text style={[styles.fLbl, { color: theme.textMuted }]}>NAME</Text>
                <TextInput value={draftName} onChangeText={setDraftName} style={[styles.input, { borderColor: theme.borderGold }]} />
                <Text style={[styles.fLbl, { color: theme.textMuted }]}>TICKER (E.G. NIFTYIETF.NS)</Text>
                <TextInput value={draftTicker} onChangeText={setDraftTicker} autoCapitalize="characters" style={[styles.input, { borderColor: theme.borderGold }]} />
                <View style={styles.twoCol}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.fLbl, { color: theme.textMuted }]}>SHARES</Text>
                    <TextInput value={draftShares} onChangeText={setDraftShares} keyboardType="numeric" style={[styles.input, { borderColor: theme.borderGold }]} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.fLbl, { color: theme.textMuted }]}>AVG BUY (₹)</Text>
                    <TextInput value={draftAvg} onChangeText={setDraftAvg} keyboardType="numeric" style={[styles.input, { borderColor: theme.borderGold }]} />
                  </View>
                </View>
                {errMsg ? <Text style={styles.errTxt}>{errMsg}</Text> : null}
                <View style={styles.formBtns}>
                  <TouchableOpacity onPress={() => setMode('view')} style={[styles.cancelBtn, { borderColor: theme.borderGold }]}>
                    <Text style={styles.cancelTxt}>Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      const s = parseFloat(draftShares) || 0;
                      const a = parseFloat(draftAvg) || 0;
                      if (!draftName.trim() || s <= 0 || a <= 0) {
                        setErrMsg('Enter valid name, shares, and avg price.');
                        return;
                      }
                      safeNotification();
                      updateHolding(holding.id, {
                        name: draftName.trim(),
                        ticker: draftTicker.trim() || undefined,
                        units: s,
                        shares: s,
                        avgPrice: a,
                        investedAmount: Number((s * a).toFixed(2)),
                      });
                      onClose();
                    }}
                    style={[styles.saveBtn, { backgroundColor: theme.gold }]}
                  >
                    <Text style={styles.saveTxt}>Save Changes</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.form}>
                <Text style={[styles.fLbl, { color: theme.textMuted }]}>
                  {mode === 'buy' ? 'SHARES TO BUY' : 'SHARES TO SELL'}
                </Text>
                <TextInput
                  value={tradeShares}
                  onChangeText={setTradeShares}
                  keyboardType="numeric"
                  placeholder="e.g. 2"
                  placeholderTextColor="#9A98A6"
                  style={[styles.input, { borderColor: theme.borderGold }]}
                />
                {mode === 'buy' && (
                  <>
                    <Text style={[styles.fLbl, { color: theme.textMuted }]}>BUY PRICE (₹)</Text>
                    <TextInput
                      value={tradePrice}
                      onChangeText={setTradePrice}
                      keyboardType="numeric"
                      style={[styles.input, { borderColor: theme.borderGold }]}
                    />
                  </>
                )}
                {errMsg ? <Text style={styles.errTxt}>{errMsg}</Text> : null}
                <View style={styles.formBtns}>
                  <TouchableOpacity onPress={() => setMode('view')} style={[styles.cancelBtn, { borderColor: theme.borderGold }]}>
                    <Text style={styles.cancelTxt}>Back</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      const qty = parseFloat(tradeShares) || 0;
                      const px = parseFloat(tradePrice) || mktPrice;
                      if (qty <= 0) {
                        setErrMsg('Enter valid share quantity.');
                        return;
                      }
                      safeNotification();
                      if (mode === 'buy') logBuyShares(holding.id, qty, px);
                      else logSellShares(holding.id, qty);
                      onClose();
                    }}
                    style={[styles.saveBtn, { backgroundColor: theme.gold }]}
                  >
                    <Text style={styles.saveTxt}>{mode === 'buy' ? 'Confirm Buy' : 'Confirm Sell'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </View>

      {/* In-App Delete Confirmation Modal */}
      <Modal visible={confirmDeleteOpen} transparent animationType="fade" onRequestClose={() => setConfirmDeleteOpen(false)}>
        <View style={styles.confirmOverlay}>
          <View style={[styles.confirmCard, { borderColor: theme.borderGold }]}>
            <Text style={[styles.title, { color: theme.gold }]}>Delete Holding</Text>
            <Text style={{ color: '#F7F5F0', fontSize: 13, lineHeight: 19 }}>
              Remove "{holding.name}" from your portfolio?
            </Text>
            <View style={styles.formBtns}>
              <TouchableOpacity onPress={() => setConfirmDeleteOpen(false)} style={[styles.cancelBtn, { borderColor: theme.borderGold }]}>
                <Text style={styles.cancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  safeNotification();
                  deleteHolding(holding.id);
                  setConfirmDeleteOpen(false);
                  onClose();
                }}
                style={[styles.saveBtn, { backgroundColor: '#FB7185' }]}
              >
                <Text style={styles.saveTxt}>Delete</Text>
              </TouchableOpacity>
            </View>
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
    maxHeight: '86%',
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    paddingTop: 18,
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'ios' ? 34 : 22,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  kicker: { fontSize: 10, fontFamily: 'Inter_600SemiBold', letterSpacing: 1.2 },
  title: { fontSize: 20, fontFamily: 'CormorantGaramond_600SemiBold' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  closeTxt: { color: '#9A98A6', fontSize: 14 },
  scrollBody: { paddingBottom: 14, gap: 12 },
  mktStrip: { padding: 12, borderRadius: 14, borderWidth: 1, backgroundColor: 'rgba(10,10,15,0.5)', gap: 4 },
  mktLabel: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metricBox: { width: '48.5%', padding: 10, borderRadius: 14, borderWidth: 1, backgroundColor: 'rgba(20,20,29,0.6)' },
  mLbl: { fontSize: 9, fontFamily: 'Inter_600SemiBold', letterSpacing: 1 },
  mVal: { fontSize: 14, fontFamily: 'Inter_700Bold', marginTop: 3 },
  btnGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionBtn: { width: '48.5%', paddingVertical: 11, borderRadius: 14, borderWidth: 1, alignItems: 'center' },
  actionTxt: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  form: { gap: 8 },
  fLbl: { fontSize: 10, fontFamily: 'Inter_600SemiBold', letterSpacing: 1, marginTop: 4 },
  twoCol: { flexDirection: 'row', gap: 10 },
  input: { minWidth: 0, height: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, color: '#F7F5F0', backgroundColor: 'rgba(10,10,15,0.6)', fontSize: 16 },
  errTxt: { color: '#FB7185', fontSize: 12, textAlign: 'center' },
  formBtns: { flexDirection: 'row', gap: 10, marginTop: 8 },
  cancelBtn: { flex: 1, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cancelTxt: { color: '#9A98A6', fontSize: 13 },
  saveBtn: { flex: 1, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  saveTxt: { color: '#050508', fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  confirmOverlay: { flex: 1, backgroundColor: 'rgba(5,5,8,0.84)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  confirmCard: { width: '100%', maxWidth: 360, backgroundColor: '#12121A', borderRadius: 22, borderWidth: 1, padding: 20, gap: 12 },
});
