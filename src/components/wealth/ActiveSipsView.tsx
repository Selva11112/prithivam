import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
} from 'react-native';
import { SipItem } from '../../types';
import { useAppStore } from '../../store/useAppStore';
import { useAccountStore } from '../../store/useAccountStore';
import { POPULAR_ETFS, useWealthStore } from '../../store/useWealthStore';
import { darkTheme, formatINR, lightTheme, typography } from '../../theme/tokens';
import { safeImpact, safeNotification } from '../../utils/haptics';

interface ActiveSipsViewProps {
  ownerFilter: 'Both' | 'Me' | 'Girlfriend';
  onOpenAddHoldingPrefill: (prefill: { name: string; ticker: string }) => void;
}

const getOrdinal = (n: number): string => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

const getNextSipSchedule = (dayOfMonth: number) => {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth();
  if (now.getDate() > dayOfMonth) {
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }
  const scheduled = new Date(year, month, dayOfMonth);
  const dow = scheduled.getDay(); // 0=Sun, 6=Sat
  let shifted = false;
  if (dow === 6) {
    scheduled.setDate(scheduled.getDate() + 2);
    shifted = true;
  } else if (dow === 0) {
    scheduled.setDate(scheduled.getDate() + 1);
    shifted = true;
  }

  const dayStr = String(scheduled.getDate()).padStart(2, '0');
  const monthStr = scheduled
    .toLocaleString('en-US', { month: 'short' })
    .toUpperCase();

  return { dayStr, monthStr, shifted };
};

export const ActiveSipsView: React.FC<ActiveSipsViewProps> = ({
  ownerFilter,
  onOpenAddHoldingPrefill,
}) => {
  const { themeMode, currentRole } = useAppStore();
  const { hideBalances } = useAccountStore();
  const { sips, quotes, addSip, updateSip, deleteSip, toggleSipActive, executeMonthlySip } =
    useWealthStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const [modalVisible, setModalVisible] = useState(false);
  const [editingSip, setEditingSip] = useState<SipItem | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  // Monthly SIP Execution Modal state
  const [executingSip, setExecutingSip] = useState<SipItem | null>(null);
  const [execUnitsInput, setExecUnitsInput] = useState('');
  const [execPriceInput, setExecPriceInput] = useState('');
  const [execErr, setExecErr] = useState('');

  const [nameInput, setNameInput] = useState('');
  const [tickerInput, setTickerInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [dayInput, setDayInput] = useState('5');
  const [ownerInput, setOwnerInput] = useState<'Me' | 'Girlfriend'>(
    currentRole === 'me' ? 'Me' : 'Girlfriend'
  );
  const [errMsg, setErrMsg] = useState('');

  const filteredSips = useMemo(() => {
    if (ownerFilter === 'Both') return sips;
    return sips.filter((s) => s.ownerRole === ownerFilter);
  }, [sips, ownerFilter]);

  const totalMonthlySip = useMemo(
    () =>
      filteredSips
        .filter((s) => s.isActive)
        .reduce((acc, s) => acc + s.amount, 0),
    [filteredSips]
  );

  // Detect active SIPs whose monthly cycle date has arrived/passed this month
  const dueSips = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const todayDate = now.getDate();
    const cycleStartISO = `${year}-${String(month + 1).padStart(2, '0')}-01`;

    return filteredSips.filter((s) => {
      if (!s.isActive) return false;
      if (todayDate < s.dayOfMonth) return false;
      if (s.lastExecutedDate && s.lastExecutedDate >= cycleStartISO) return false;
      return true;
    });
  }, [filteredSips]);

  const openLogSipModal = (sip: SipItem) => {
    safeImpact();
    const q = sip.ticker ? quotes[sip.ticker] : undefined;
    const livePrice = q?.price && q.price > 0 ? q.price : 100;
    const estUnits = Number((sip.amount / livePrice).toFixed(4));
    setExecutingSip(sip);
    setExecPriceInput(String(Number(livePrice.toFixed(2))));
    setExecUnitsInput(String(estUnits));
    setExecErr('');
  };

  const handleConfirmExecuteSip = async () => {
    if (!executingSip) return;
    const units = Number(execUnitsInput);
    const price = Number(execPriceInput);
    if (!Number.isFinite(units) || units <= 0 || !Number.isFinite(price) || price <= 0) {
      setExecErr('Enter valid executed units and buy price.');
      return;
    }
    await executeMonthlySip(executingSip.id, units, price);
    safeNotification();
    setExecutingSip(null);
  };

  const openAddModal = (prefill?: { name: string; ticker: string }) => {
    safeImpact();
    setEditingSip(null);
    setConfirmDeleteOpen(false);
    setNameInput(prefill?.name || '');
    setTickerInput(prefill?.ticker || '');
    setAmountInput('1000');
    setDayInput('5');
    setOwnerInput(
      ownerFilter === 'Both'
        ? currentRole === 'me'
          ? 'Me'
          : 'Girlfriend'
        : ownerFilter
    );
    setErrMsg('');
    setModalVisible(true);
  };

  const openEditModal = (sip: SipItem) => {
    safeImpact();
    setEditingSip(sip);
    setConfirmDeleteOpen(false);
    setNameInput(sip.name);
    setTickerInput(sip.ticker || '');
    setAmountInput(String(sip.amount));
    setDayInput(String(sip.dayOfMonth));
    setOwnerInput(sip.ownerRole);
    setErrMsg('');
    setModalVisible(true);
  };

  const handleSave = async () => {
    const cleanName = nameInput.trim();
    const amount = Number(amountInput);
    const day = Math.min(28, Math.max(1, Math.round(Number(dayInput) || 1)));

    if (!cleanName) {
      setErrMsg('Please enter a fund or ETF name.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setErrMsg('Enter a valid monthly SIP amount.');
      return;
    }

    if (editingSip) {
      await updateSip(editingSip.id, {
        name: cleanName,
        ticker: tickerInput.trim().toUpperCase(),
        amount,
        dayOfMonth: day,
        ownerRole: ownerInput,
      });
    } else {
      await addSip({
        ownerRole: ownerInput,
        name: cleanName,
        ticker: tickerInput.trim().toUpperCase(),
        amount,
        dayOfMonth: day,
        isActive: true,
      });
    }
    safeNotification();
    setModalVisible(false);
  };

  const handleDelete = async () => {
    if (!editingSip) return;
    await deleteSip(editingSip.id);
    safeNotification();
    setConfirmDeleteOpen(false);
    setModalVisible(false);
  };

  return (
    <View style={styles.container}>
      {/* Summary Header */}
      <View
        style={[
          styles.summaryCard,
          {
            borderColor: theme.borderGold,
            backgroundColor:
              themeMode === 'dark'
                ? 'rgba(20, 20, 29, 0.85)'
                : 'rgba(255, 255, 255, 0.94)',
          },
        ]}
      >
        <View style={styles.summaryLeft}>
          <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>
            ACTIVE SIPs ({filteredSips.filter((s) => s.isActive).length})
          </Text>
          <Text
            style={[
              styles.summaryVal,
              { color: theme.textMain },
              typography.tabularNums,
            ]}
          >
            {hideBalances ? '₹ ••,•••' : `${formatINR(totalMonthlySip)} / mo`}
          </Text>
        </View>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => openAddModal()}
          style={[styles.addSipBtn, { backgroundColor: theme.gold }]}
        >
          <Text style={styles.addSipText}>+ Add SIP</Text>
        </TouchableOpacity>
      </View>

      {/* Due Monthly SIP Continuation Prompt */}
      {dueSips.length > 0 && (
        <View
          style={[
            styles.dueCard,
            {
              borderColor: 'rgba(52, 211, 153, 0.45)',
              backgroundColor: 'rgba(52, 211, 153, 0.08)',
            },
          ]}
        >
          <Text style={styles.dueBadge}>MONTHLY SIP DUE</Text>
          {dueSips.map((sip) => (
            <View key={sip.id} style={styles.dueRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={[styles.dueName, { color: theme.textMain }]}>
                  {sip.name}
                </Text>
                <Text style={[styles.dueSub, { color: theme.textMuted }]}>
                  {formatINR(sip.amount)} · Due {getOrdinal(sip.dayOfMonth)} of this month
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => openLogSipModal(sip)}
                style={[styles.logSipBtn, { backgroundColor: '#34D399' }]}
              >
                <Text style={styles.logSipBtnText}>Log This Month&apos;s SIP</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* Active SIPs List */}
      <View
        style={[
          styles.listCard,
          {
            borderColor: theme.borderGold,
            backgroundColor:
              themeMode === 'dark'
                ? 'rgba(20, 20, 29, 0.78)'
                : 'rgba(255, 255, 255, 0.92)',
          },
        ]}
      >
        {filteredSips.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              No active SIPs yet. Tap + Add SIP to automate your monthly plan.
            </Text>
          </View>
        ) : (
          filteredSips.map((sip, idx) => {
            const sched = getNextSipSchedule(sip.dayOfMonth);
            const initials = sip.name
              .split(' ')
              .slice(0, 2)
              .map((w) => w[0])
              .join('')
              .toUpperCase();

            return (
              <TouchableOpacity
                key={sip.id}
                activeOpacity={0.78}
                onPress={() => openEditModal(sip)}
                style={[
                  styles.sipRow,
                  !sip.isActive && { opacity: 0.55 },
                  idx < filteredSips.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: 'rgba(217, 185, 120, 0.14)',
                  },
                ]}
              >
                <View
                  style={[
                    styles.emblemBadge,
                    {
                      borderColor: theme.borderGold,
                      backgroundColor: 'rgba(217, 185, 120, 0.12)',
                    },
                  ]}
                >
                  <Text style={[styles.emblemText, { color: theme.gold }]}>
                    {initials || 'SP'}
                  </Text>
                </View>

                <View style={styles.sipInfo}>
                  <Text
                    numberOfLines={1}
                    style={[styles.sipName, { color: theme.textMain }]}
                  >
                    {sip.name}
                  </Text>
                  <Text
                    style={[
                      styles.sipSchedule,
                      { color: theme.textMuted },
                      typography.tabularNums,
                    ]}
                  >
                    {hideBalances ? '₹ ••••' : formatINR(sip.amount)} · Monthly on{' '}
                    {getOrdinal(sip.dayOfMonth)}
                    {!sip.isActive ? ' · Paused' : ''}
                  </Text>
                  {sched.shifted && sip.isActive && (
                    <Text style={styles.shiftNote}>
                      Order shifts to next trading day
                    </Text>
                  )}
                </View>

                <View
                  style={[
                    styles.dateBadge,
                    {
                      borderColor: theme.borderGold,
                      backgroundColor: 'rgba(217, 185, 120, 0.08)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dateBadgeDay,
                      { color: theme.gold },
                      typography.tabularNums,
                    ]}
                  >
                    {sched.dayStr}
                  </Text>
                  <Text style={[styles.dateBadgeMonth, { color: theme.textMuted }]}>
                    {sched.monthStr}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>

      {/* Popular ETFs & SIPs */}
      <View style={styles.popularSection}>
        <Text style={[styles.sectionTitle, { color: theme.textMuted }]}>
          POPULAR ETFs & SIPs
        </Text>
        <View
          style={[
            styles.listCard,
            {
              borderColor: theme.borderGold,
              backgroundColor:
                themeMode === 'dark'
                  ? 'rgba(20, 20, 29, 0.72)'
                  : 'rgba(255, 255, 255, 0.92)',
            },
          ]}
        >
          {POPULAR_ETFS.map((etf, idx) => {
            const q = quotes[etf.ticker];
            const price = q?.price ?? 0;
            const pct = q?.dayChangePct ?? 0;
            const isUp = pct >= 0;

            return (
              <View
                key={etf.ticker}
                style={[
                  styles.etfRow,
                  idx < POPULAR_ETFS.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: 'rgba(217, 185, 120, 0.14)',
                  },
                ]}
              >
                <View style={styles.etfLeft}>
                  <Text
                    numberOfLines={1}
                    style={[styles.etfName, { color: theme.textMain }]}
                  >
                    {etf.name}
                  </Text>
                  <Text style={[styles.etfTag, { color: theme.textMuted }]}>
                    {etf.ticker} · {etf.tag}
                  </Text>
                </View>

                <View style={styles.etfPriceCol}>
                  <Text
                    style={[
                      styles.etfPrice,
                      { color: theme.textMain },
                      typography.tabularNums,
                    ]}
                  >
                    ₹{price.toFixed(2)}
                  </Text>
                  <Text
                    style={[
                      styles.etfPct,
                      { color: isUp ? '#34D399' : '#FB7185' },
                      typography.tabularNums,
                    ]}
                  >
                    {isUp ? '+' : ''}
                    {pct.toFixed(2)}%
                  </Text>
                </View>

                <View style={styles.etfActions}>
                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={() => openAddModal({ name: etf.name, ticker: etf.ticker })}
                    style={[styles.miniPillBtn, { borderColor: theme.gold }]}
                  >
                    <Text style={[styles.miniPillText, { color: theme.gold }]}>
                      + SIP
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.78}
                    onPress={() =>
                      onOpenAddHoldingPrefill({ name: etf.name, ticker: etf.ticker })
                    }
                    style={[
                      styles.miniPillBtn,
                      { borderColor: 'rgba(52, 211, 153, 0.5)' },
                    ]}
                  >
                    <Text style={[styles.miniPillText, { color: '#34D399' }]}>
                      + Buy
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* Add / Edit SIP Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.backdrop}>
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: themeMode === 'dark' ? '#14141D' : '#FFFFFF',
                borderColor: theme.borderGold,
              },
            ]}
          >
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.textMain }]}>
                  {editingSip ? 'Edit Monthly SIP' : 'Add Monthly SIP'}
                </Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Text style={{ color: theme.textMuted, fontSize: 18 }}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.ownerRow}>
                {(['Me', 'Girlfriend'] as const).map((role) => {
                  const active = ownerInput === role;
                  return (
                    <TouchableOpacity
                      key={role}
                      activeOpacity={0.8}
                      onPress={() => setOwnerInput(role)}
                      style={[
                        styles.ownerPill,
                        {
                          borderColor: active ? theme.gold : theme.borderGold,
                          backgroundColor: active
                            ? 'rgba(217, 185, 120, 0.16)'
                            : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: active ? theme.gold : theme.textMuted,
                          fontSize: 13,
                          fontWeight: '600',
                        }}
                      >
                        {role === 'Me' ? 'Mine' : 'Girlfriend'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={[styles.label, { color: theme.textMuted }]}>
                Fund / ETF Name
              </Text>
              <TextInput
                value={nameInput}
                onChangeText={setNameInput}
                placeholder="e.g. ICICI Prudential Nifty 50 ETF"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.input,
                  { color: theme.textMain, borderColor: theme.borderGold },
                ]}
              />

              <Text style={[styles.label, { color: theme.textMuted }]}>
                Ticker (Optional, e.g. NIFTYIETF.NS)
              </Text>
              <TextInput
                value={tickerInput}
                onChangeText={setTickerInput}
                autoCapitalize="characters"
                placeholder="NIFTYIETF.NS"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.input,
                  { color: theme.textMain, borderColor: theme.borderGold },
                ]}
              />

              <View style={styles.rowInputs}>
                <View style={styles.halfCol}>
                  <Text style={[styles.label, { color: theme.textMuted }]}>
                    Monthly Amount (₹)
                  </Text>
                  <TextInput
                    value={amountInput}
                    onChangeText={setAmountInput}
                    keyboardType="numeric"
                    style={[
                      styles.input,
                      { color: theme.textMain, borderColor: theme.borderGold },
                    ]}
                  />
                </View>
                <View style={styles.halfCol}>
                  <Text style={[styles.label, { color: theme.textMuted }]}>
                    SIP Day (1–28)
                  </Text>
                  <TextInput
                    value={dayInput}
                    onChangeText={setDayInput}
                    keyboardType="numeric"
                    style={[
                      styles.input,
                      { color: theme.textMain, borderColor: theme.borderGold },
                    ]}
                  />
                </View>
              </View>

              {!!errMsg && <Text style={styles.errText}>{errMsg}</Text>}

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleSave}
                style={[styles.primaryBtn, { backgroundColor: theme.gold }]}
              >
                <Text style={styles.primaryBtnText}>
                  {editingSip ? 'Save SIP Changes' : 'Create Active SIP'}
                </Text>
              </TouchableOpacity>

              {editingSip && (
                <View style={styles.editFooterRow}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={async () => {
                      await toggleSipActive(editingSip.id);
                      setModalVisible(false);
                    }}
                    style={[styles.secondaryBtn, { borderColor: theme.borderGold }]}
                  >
                    <Text style={{ color: theme.textMain, fontWeight: '600' }}>
                      {editingSip.isActive ? 'Pause SIP' : 'Resume SIP'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setConfirmDeleteOpen(true)}
                    style={[
                      styles.secondaryBtn,
                      { borderColor: 'rgba(251, 113, 133, 0.45)' },
                    ]}
                  >
                    <Text style={{ color: '#FB7185', fontWeight: '600' }}>
                      Delete SIP
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {confirmDeleteOpen && (
                <View style={styles.confirmBox}>
                  <Text style={[styles.confirmText, { color: theme.textMain }]}>
                    Remove this SIP schedule?
                  </Text>
                  <View style={styles.confirmActions}>
                    <TouchableOpacity
                      onPress={() => setConfirmDeleteOpen(false)}
                      style={[styles.confirmBtn, { borderColor: theme.borderGold }]}
                    >
                      <Text style={{ color: theme.textMuted }}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleDelete}
                      style={[styles.confirmBtn, { backgroundColor: '#FB7185' }]}
                    >
                      <Text style={{ color: '#0A0A0F', fontWeight: '700' }}>
                        Delete
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Log This Month's SIP Confirmation Modal */}
      <Modal
        visible={executingSip !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setExecutingSip(null)}
      >
        <View style={styles.backdrop}>
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: themeMode === 'dark' ? '#14141D' : '#FFFFFF',
                borderColor: theme.borderGold,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.textMain }]}>
                Log Monthly SIP
              </Text>
              <TouchableOpacity onPress={() => setExecutingSip(null)}>
                <Text style={{ color: theme.textMuted, fontSize: 18 }}>✕</Text>
              </TouchableOpacity>
            </View>

            {executingSip && (
              <>
                <Text style={[styles.dueName, { color: theme.gold, marginBottom: 4 }]}>
                  {executingSip.name}
                </Text>
                <Text style={[styles.dueSub, { color: theme.textMuted, marginBottom: 12 }]}>
                  Planned SIP: {formatINR(executingSip.amount)} · Confirm actual executed units &amp; buy price to update your holding average.
                </Text>

                <View style={styles.rowInputs}>
                  <View style={styles.halfCol}>
                    <Text style={[styles.label, { color: theme.textMuted }]}>
                      Executed Units / Shares
                    </Text>
                    <TextInput
                      value={execUnitsInput}
                      onChangeText={setExecUnitsInput}
                      keyboardType="decimal-pad"
                      style={[
                        styles.input,
                        { color: theme.textMain, borderColor: theme.borderGold },
                      ]}
                    />
                  </View>
                  <View style={styles.halfCol}>
                    <Text style={[styles.label, { color: theme.textMuted }]}>
                      Buy Price (₹)
                    </Text>
                    <TextInput
                      value={execPriceInput}
                      onChangeText={setExecPriceInput}
                      keyboardType="decimal-pad"
                      style={[
                        styles.input,
                        { color: theme.textMain, borderColor: theme.borderGold },
                      ]}
                    />
                  </View>
                </View>

                {!!execErr && <Text style={styles.errText}>{execErr}</Text>}

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleConfirmExecuteSip}
                  style={[styles.primaryBtn, { backgroundColor: '#34D399' }]}
                >
                  <Text style={styles.primaryBtnText}>
                    Confirm &amp; Update Holding
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  dueCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    gap: 10,
  },
  dueBadge: {
    color: '#34D399',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  dueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  dueName: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  dueSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  logSipBtn: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 999,
  },
  logSipBtnText: {
    color: '#0A0A0F',
    fontSize: 11.5,
    fontWeight: '700',
  },
  summaryCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryLeft: {
    flex: 1,
    minWidth: 0,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  summaryVal: {
    fontSize: 22,
    fontWeight: '700',
    marginTop: 3,
  },
  addSipBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  addSipText: {
    color: '#0A0A0F',
    fontSize: 12.5,
    fontWeight: '700',
  },
  listCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  emptyBox: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
  },
  sipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 12,
  },
  emblemBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sipInfo: {
    flex: 1,
    minWidth: 0,
  },
  sipName: {
    fontSize: 14,
    fontWeight: '600',
  },
  sipSchedule: {
    fontSize: 12,
    marginTop: 3,
  },
  shiftNote: {
    fontSize: 11,
    color: '#D9B978',
    marginTop: 3,
  },
  dateBadge: {
    width: 46,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  dateBadgeDay: {
    fontSize: 14,
    fontWeight: '700',
  },
  dateBadgeMonth: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  popularSection: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
    paddingHorizontal: 4,
  },
  etfRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 8,
  },
  etfLeft: {
    flex: 1,
    minWidth: 0,
  },
  etfName: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  etfTag: {
    fontSize: 11,
    marginTop: 2,
  },
  etfPriceCol: {
    alignItems: 'flex-end',
    marginRight: 4,
  },
  etfPrice: {
    fontSize: 13,
    fontWeight: '700',
  },
  etfPct: {
    fontSize: 11,
    fontWeight: '600',
  },
  etfActions: {
    flexDirection: 'row',
    gap: 6,
  },
  miniPillBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  miniPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 5, 10, 0.78)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '700',
  },
  ownerRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  ownerPill: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 8,
    alignItems: 'center',
  },
  label: {
    fontSize: 12,
    marginBottom: 6,
    marginTop: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  halfCol: {
    flex: 1,
    minWidth: 0,
  },
  errText: {
    color: '#FB7185',
    fontSize: 12.5,
    marginTop: 10,
  },
  primaryBtn: {
    marginTop: 16,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#0A0A0F',
    fontSize: 14,
    fontWeight: '700',
  },
  editFooterRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  secondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  confirmBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(251, 113, 133, 0.1)',
    gap: 10,
  },
  confirmText: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 10,
  },
  confirmBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingVertical: 9,
    alignItems: 'center',
  },
});
