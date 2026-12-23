import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Modal,
  Image,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import * as ImagePicker from 'expo-image-picker';
import {
  getPartnerRoleForEmail,
  isSupabaseConfigured,
  supabase,
} from '../src/lib/supabase';
import { useDietStore } from '../src/store/useDietStore';
import { useAppStore } from '../src/store/useAppStore';
import {
  ACCENT_COLORS,
  AccentPalette,
  AutoLockTimer,
  useAccountStore,
} from '../src/store/useAccountStore';
import { useReminderStore } from '../src/store/useReminderStore';
import { darkTheme, lightTheme, typography } from '../src/theme/tokens';
import { GlassCard } from '../src/components/common/GlassCard';
import { LuxuryIcon } from '../src/components/common/LuxuryIcon';
import { MoodType } from '../src/types';
import { safeImpact, safeNotification } from '../src/utils/haptics';

const AUTO_LOCK_OPTIONS: AutoLockTimer[] = ['Off', '5 min', '15 min', 'On Exit'];
const MOOD_OPTIONS: MoodType[] = ['Missing you', 'Coffee break', 'Working', 'On my way', 'Date mode'];

export default function AccountScreen() {
  const router = useRouter();
  const {
    themeMode,
    toggleTheme,
    presence,
    setMyMood,
    setAppLocked,
    setPinCode,
    initializeStore,
    syncStatus,
    syncError,
    messages,
    plans,
    expenses,
    holdings,
  } = useAppStore();
  const {
    displayName,
    partnerNickname,
    avatarUri,
    anniversaryDate,
    accentPalette,
    hideBalances,
    pinEnabled,
    autoLockTimer,
    lastSyncedAt,
    updateAccountPrefs,
    markSyncedNow,
  } = useAccountStore();
  const { setModalOpen: openReminders } = useReminderStore();

  const theme = themeMode === 'dark' ? darkTheme : lightTheme;
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [sessionEmail, setSessionEmail] = useState<string>('Offline / Local Mode');
  const [sessionRole, setSessionRole] = useState<'Me' | 'Girlfriend'>('Me');
  const [hasLiveSession, setHasLiveSession] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modals
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [switchModalOpen, setSwitchModalOpen] = useState(false);
  const [changePwOpen, setChangePwOpen] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);

  // Form states
  const [draftName, setDraftName] = useState(displayName);
  const [draftPartner, setDraftPartner] = useState(partnerNickname);
  const [draftAnniv, setDraftAnniv] = useState(anniversaryDate);
  const [switchEmail, setSwitchEmail] = useState('');
  const [switchPw, setSwitchPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [modalErr, setModalErr] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3200);
  };

  const refreshSessionInfo = async () => {
    if (!isSupabaseConfigured()) {
      setSessionEmail('Local Sanctuary Mode');
      setHasLiveSession(false);
      return;
    }
    try {
      const { data } = await supabase.auth.getUser();
      if (data?.user?.email) {
        setSessionEmail(data.user.email);
        setHasLiveSession(true);
        const role = getPartnerRoleForEmail(data.user.email);
        setSessionRole(role);
      } else {
        setSessionEmail('Not signed in');
        setHasLiveSession(false);
      }
    } catch {
      setHasLiveSession(false);
    }
  };

  useEffect(() => {
    refreshSessionInfo();
  }, []);

  const isStandalonePwa =
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    ((window.navigator as any).standalone === true ||
      window.matchMedia?.('(display-mode: standalone)').matches);

  const handlePickAvatar = async () => {
    safeImpact();
    if (Platform.OS === 'web') {
      avatarInputRef.current?.click();
      return;
    }
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!res.canceled && res.assets?.[0]?.uri) {
        updateAccountPrefs({ avatarUri: res.assets[0].uri });
        showToast('Avatar updated ✓');
      }
    } catch {}
  };

  const handleWebAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const uri = URL.createObjectURL(file);
      updateAccountPrefs({ avatarUri: uri });
      showToast('Avatar updated ✓');
    }
    e.target.value = '';
  };

  const handleSwitchAccount = async () => {
    setModalErr('');
    if (!switchEmail.trim() || !switchPw) {
      setModalErr('Enter partner email and password.');
      return;
    }
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: switchEmail.trim().toLowerCase(),
        password: switchPw,
      });
      if (error) {
        setModalErr(error.message);
        return;
      }
      safeNotification();
      const role = getPartnerRoleForEmail(switchEmail);
      useDietStore.getState().setActivePartner(role);
      updateAccountPrefs({
        displayName: role === 'Girlfriend' ? 'Prithu' : 'Selva',
        partnerNickname: role === 'Girlfriend' ? 'Selva' : 'Prithu',
      });
      setSwitchModalOpen(false);
      setSwitchPw('');
      await refreshSessionInfo();
      await initializeStore();
      markSyncedNow();
      showToast(`Switched to ${role} (${switchEmail.trim().toLowerCase()}) ✓`);
    } catch {
      setModalErr('Unable to switch account.');
    }
  };

  const handleChangePassword = async () => {
    setModalErr('');
    if (newPw.length < 6) {
      setModalErr('Password must be at least 6 characters.');
      return;
    }
    if (newPw !== confirmPw) {
      setModalErr('Passwords do not match.');
      return;
    }
    try {
      const { error } = await supabase.auth.updateUser({ password: newPw });
      if (error) {
        setModalErr(error.message);
        return;
      }
      safeNotification();
      setChangePwOpen(false);
      setNewPw('');
      setConfirmPw('');
      showToast('Passphrase updated ✓');
    } catch {
      setModalErr('Could not update passphrase.');
    }
  };

  const handleForgotPassword = async () => {
    if (!hasLiveSession || !sessionEmail.includes('@')) {
      showToast('Sign in with your partner email first to reset.');
      return;
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(sessionEmail);
      if (error) showToast(error.message);
      else showToast(`Reset link sent to ${sessionEmail} ✓`);
    } catch {
      showToast('Could not send reset link.');
    }
  };

  const handleConfirmSignOut = async () => {
    safeNotification();
    setSignOutConfirmOpen(false);
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut().catch(() => {});
    }
    router.replace('/(tabs)');
  };

  const handleSyncNow = async () => {
    safeImpact();
    await initializeStore();
    markSyncedNow();
    showToast('Sanctuary synced ✓');
  };

  const handleExportJson = async () => {
    safeImpact();
    const payload = JSON.stringify(
      { exportedAt: new Date().toISOString(), displayName, partnerNickname, messages, plans, expenses, holdings },
      null,
      2
    );
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `prithivam-vault-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Exported JSON backup ✓');
    } else {
      showToast('Export ready');
    }
  };

  const initials = `${(displayName || 'S')[0]?.toUpperCase() || 'S'} & ${(partnerNickname || 'A')[0]?.toUpperCase() || 'A'}`;
  const accentHex = ACCENT_COLORS[accentPalette].hex;

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: themeMode === 'dark' ? theme.bgOuter : theme.bgApp },
      ]}
    >
      {Platform.OS === 'web' && (
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleWebAvatarChange}
        />
      )}

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            safeImpact();
            router.back();
          }}
          style={[styles.backBtn, { borderColor: theme.borderGold }]}
        >
          <LuxuryIcon name="arrow-left" size={18} strokeColor={theme.gold} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerKicker, { color: theme.textMuted }]}>THE VELVET VAULT</Text>
          <Text style={[styles.headerTitle, { color: theme.gold }]}>Account & Access</Text>
        </View>
        <View style={{ width: 38 }} />
      </View>

      {toastMsg ? (
        <View style={styles.toast}>
          <Text style={styles.toastTxt}>{toastMsg}</Text>
        </View>
      ) : null}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* 1. HERO DIGITAL COUPLE KEYCARD */}
        <LinearGradient
          colors={themeMode === 'dark' ? ['#1A1A26', '#0B0B11'] : ['#FFFDF9', '#F2E8D9']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.keycard, { borderColor: accentHex }]}
        >
          <View style={styles.keycardTop}>
            <View style={styles.keycardBrand}>
              <Svg width={44} height={28} viewBox="0 0 44 28">
                <Circle cx={16} cy={14} r={10} stroke={accentHex} strokeWidth={1.5} fill="none" />
                <Circle cx={28} cy={14} r={10} stroke={theme.rose} strokeWidth={1.5} fill="none" />
              </Svg>
              <View>
                <Text style={[styles.monogramTxt, { color: accentHex }]}>{initials}</Text>
                <Text style={{ fontSize: 10, color: theme.textMuted, letterSpacing: 0.6 }}>
                  Prithivam · Prithivishree &amp; Selvamannan
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => {
                safeImpact();
                setDraftName(displayName);
                setDraftPartner(partnerNickname);
                setDraftAnniv(anniversaryDate);
                setEditProfileOpen(true);
              }}
              style={[styles.editPill, { borderColor: theme.borderGold }]}
            >
              <Text style={[styles.editPillTxt, { color: theme.goldBright }]}>Edit Profile</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.keycardIdentity}>
            <TouchableOpacity onPress={handlePickAvatar} style={[styles.heroAvatar, { borderColor: accentHex }]}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.heroAvatarImg} />
              ) : (
                <Text style={[styles.heroAvatarInit, { color: accentHex }]}>
                  {(displayName || 'S').charAt(0).toUpperCase()}
                </Text>
              )}
            </TouchableOpacity>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={styles.nameBadgeRow}>
                <Text style={[styles.heroName, { color: theme.textMain }]} numberOfLines={1}>
                  {displayName}
                </Text>
                <View style={[styles.roleBadge, { backgroundColor: 'rgba(217,185,120,0.16)' }]}>
                  <Text style={[styles.roleBadgeTxt, { color: accentHex }]}>{sessionRole}</Text>
                </View>
              </View>
              <Text style={[styles.heroEmail, { color: theme.textMuted }]} numberOfLines={1}>
                {sessionEmail}
              </Text>
            </View>
          </View>

          <View style={[styles.keycardFooter, { borderTopColor: theme.borderGold }]}>
            <View style={styles.livePill}>
              <View style={[styles.liveDot, { backgroundColor: theme.emerald }]} />
              <Text style={[styles.liveTxt, { color: theme.emerald }]}>
                Private Sanctuary · {hasLiveSession ? 'Live Sync' : 'Local'}
              </Text>
            </View>
            <Text style={[styles.annivTxt, { color: theme.textMuted }]}>
              Milestone: {anniversaryDate}
            </Text>
          </View>
        </LinearGradient>

        {/* 2. ACCOUNT & AUTHENTICATION */}
        <Text style={[styles.sectionHead, { color: theme.gold }]}>Account & Authentication</Text>
        <GlassCard borderRadius={20} borderColor={theme.borderGold} style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.rowTitle, { color: theme.textMain }]}>Session Status</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]} numberOfLines={1}>
                {sessionEmail} ({sessionRole})
              </Text>
            </View>
            <Text style={[styles.statusTag, { color: hasLiveSession ? theme.emerald : theme.gold }]}>
              {hasLiveSession ? 'Active' : 'Offline'}
            </Text>
          </View>

          <View style={styles.btnGrid}>
            <TouchableOpacity
              onPress={() => {
                setModalErr('');
                setSwitchModalOpen(true);
              }}
              style={[styles.actionChip, { borderColor: theme.borderGold }]}
            >
              <Text style={[styles.actionChipTxt, { color: theme.goldBright }]}>
                Switch Account / Login
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setModalErr('');
                setChangePwOpen(true);
              }}
              style={[styles.actionChip, { borderColor: theme.borderGold }]}
            >
              <Text style={[styles.actionChipTxt, { color: theme.textMain }]}>
                Change Password
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleForgotPassword}
              style={[styles.actionChip, { borderColor: theme.borderGold }]}
            >
              <Text style={[styles.actionChipTxt, { color: theme.textMuted }]}>
                Reset / Forgot Password
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setSignOutConfirmOpen(true)}
              style={[styles.actionChip, { borderColor: 'rgba(251,113,133,0.4)' }]}
            >
              <Text style={[styles.actionChipTxt, { color: '#FB7185' }]}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </GlassCard>

        {/* 3. PROFILE & COUPLE IDENTITY */}
        <Text style={[styles.sectionHead, { color: theme.gold }]}>Profile & Couple Identity</Text>
        <GlassCard borderRadius={20} borderColor={theme.borderGold} style={styles.card}>
          <Text style={[styles.subLbl, { color: theme.textMuted }]}>DEFAULT VIBE / MOOD</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hPills}>
            {MOOD_OPTIONS.map((m) => {
              const active = presence.myMood === m;
              return (
                <TouchableOpacity
                  key={m}
                  onPress={() => {
                    safeImpact();
                    setMyMood(m);
                  }}
                  style={[
                    styles.miniPill,
                    {
                      borderColor: active ? theme.rose : theme.borderGold,
                      backgroundColor: active ? 'rgba(229,165,165,0.16)' : 'transparent',
                    },
                  ]}
                >
                  <Text style={[styles.miniPillTxt, { color: active ? theme.rose : theme.textMuted }]}>
                    {m}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <TouchableOpacity onPress={handlePickAvatar} style={[styles.rowLink, { borderTopColor: theme.borderGold }]}>
            <Text style={[styles.rowTitle, { color: theme.textMain }]}>Update Avatar Photo</Text>
            <Text style={[styles.chevron, { color: theme.gold }]}>→</Text>
          </TouchableOpacity>
        </GlassCard>

        {/* 4. APPEARANCE & THEME */}
        <Text style={[styles.sectionHead, { color: theme.gold }]}>Appearance & Theme</Text>
        <GlassCard borderRadius={20} borderColor={theme.borderGold} style={styles.card}>
          <View style={styles.themeCards}>
            {[
              { id: 'dark', label: 'Midnight Velvet', bg: '#0A0A0F', text: '#F3D9A4' },
              { id: 'light', label: 'Warm Ivory', bg: '#FAF7F2', text: '#A67C37' },
            ].map((t) => {
              const active = themeMode === t.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  onPress={() => {
                    if (!active) {
                      safeImpact();
                      toggleTheme();
                    }
                  }}
                  style={[
                    styles.themeCard,
                    {
                      backgroundColor: t.bg,
                      borderColor: active ? theme.gold : theme.borderGold,
                    },
                  ]}
                >
                  <Text style={[styles.themeCardTxt, { color: t.text }]}>{t.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.subLbl, { color: theme.textMuted, marginTop: 12 }]}>ACCENT PALETTE</Text>
          <View style={styles.swatchRow}>
            {(Object.keys(ACCENT_COLORS) as AccentPalette[]).map((key) => {
              const item = ACCENT_COLORS[key];
              const active = accentPalette === key;
              return (
                <TouchableOpacity
                  key={key}
                  onPress={() => {
                    safeImpact();
                    updateAccountPrefs({ accentPalette: key });
                  }}
                  style={[
                    styles.swatchPill,
                    {
                      borderColor: active ? item.hex : theme.borderGold,
                      backgroundColor: active ? 'rgba(255,255,255,0.06)' : 'transparent',
                    },
                  ]}
                >
                  <View style={[styles.swatchDot, { backgroundColor: item.hex }]} />
                  <Text style={[styles.swatchTxt, { color: active ? item.hex : theme.textMuted }]} numberOfLines={1}>
                    {item.label.split(' ')[0]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={[styles.rowBetween, { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.borderGold }]}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.rowTitle, { color: theme.textMain }]}>Hide Balances (Privacy Blur)</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>Mask Net Worth & Spend amounts</Text>
            </View>
            <Switch
              value={hideBalances}
              onValueChange={(v) => updateAccountPrefs({ hideBalances: v })}
              trackColor={{ false: '#262634', true: 'rgba(217,185,120,0.45)' }}
              thumbColor={hideBalances ? theme.gold : '#9A98A6'}
            />
          </View>
        </GlassCard>

        {/* 5. SECURITY & APP LOCK */}
        <Text style={[styles.sectionHead, { color: theme.gold }]}>Security & App Lock</Text>
        <GlassCard borderRadius={20} borderColor={theme.borderGold} style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.rowTitle, { color: theme.textMain }]}>4-Digit Sanctuary PIN Lock</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>Protect vault access with PIN</Text>
            </View>
            <Switch
              value={pinEnabled}
              onValueChange={(v) => {
                updateAccountPrefs({ pinEnabled: v });
                if (v) setPinModalOpen(true);
              }}
              trackColor={{ false: '#262634', true: 'rgba(217,185,120,0.45)' }}
              thumbColor={pinEnabled ? theme.gold : '#9A98A6'}
            />
          </View>

          <View style={styles.btnGrid}>
            <TouchableOpacity
              onPress={() => {
                setModalErr('');
                setPinModalOpen(true);
              }}
              style={[styles.actionChip, { borderColor: theme.borderGold }]}
            >
              <Text style={[styles.actionChipTxt, { color: theme.goldBright }]}>Change PIN</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                safeImpact();
                setAppLocked(true);
              }}
              style={[styles.actionChip, { borderColor: theme.borderGold }]}
            >
              <Text style={[styles.actionChipTxt, { color: theme.textMain }]}>Lock Vault Now</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.subLbl, { color: theme.textMuted, marginTop: 12 }]}>AUTO-LOCK TIMER</Text>
          <View style={styles.swatchRow}>
            {AUTO_LOCK_OPTIONS.map((opt) => {
              const active = autoLockTimer === opt;
              return (
                <TouchableOpacity
                  key={opt}
                  onPress={() => {
                    safeImpact();
                    updateAccountPrefs({ autoLockTimer: opt });
                  }}
                  style={[
                    styles.miniPill,
                    {
                      flex: 1,
                      alignItems: 'center',
                      borderColor: active ? theme.gold : theme.borderGold,
                      backgroundColor: active ? 'rgba(217,185,120,0.16)' : 'transparent',
                    },
                  ]}
                >
                  <Text style={[styles.miniPillTxt, { color: active ? theme.goldBright : theme.textMuted }]}>
                    {opt}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={[styles.installRow, { borderTopColor: theme.borderGold }]}>
            <Text style={[styles.rowTitle, { color: theme.textMain }]}>
              {isStandalonePwa ? 'iOS Home Screen PWA (Standalone)' : 'Safari / Web Browser Mode'}
            </Text>
            <Text style={[styles.rowSub, { color: theme.textMuted }]}>
              {isStandalonePwa
                ? 'Installed cleanly with full-screen safe areas ✓'
                : 'Tip: Tap Share → Add to Home Screen in iOS Safari for full-screen mode.'}
            </Text>
          </View>
        </GlassCard>

        {/* 6. NOTIFICATIONS, SYNC & SHORTCUTS */}
        <Text style={[styles.sectionHead, { color: theme.gold }]}>Notifications, Sync & Shortcuts</Text>
        <GlassCard borderRadius={20} borderColor={theme.borderGold} style={styles.card}>
          <TouchableOpacity
            onPress={() => {
              safeImpact();
              openReminders(true);
            }}
            style={styles.rowBetween}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.rowTitle, { color: theme.textMain }]}>Reminders & Cute Alerts</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>Water, meals, dates & SIP nudges</Text>
            </View>
            <Text style={[styles.chevron, { color: theme.gold }]}>→</Text>
          </TouchableOpacity>

          <View style={[styles.syncBox, { borderTopColor: theme.borderGold }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.rowTitle, { color: theme.textMain }]}>Backend & Data Sync</Text>
              <Text
                style={[
                  styles.statusTag,
                  {
                    color:
                      syncStatus === 'connected'
                        ? theme.emerald
                        : syncStatus === 'error'
                          ? '#FB7185'
                          : theme.gold,
                  },
                ]}
              >
                {syncStatus === 'connected'
                  ? 'Connected'
                  : syncStatus === 'error'
                    ? 'Sync Error'
                    : 'Offline'}
              </Text>
            </View>
            <Text style={[styles.rowSub, { color: syncError ? '#FB7185' : theme.textMuted }, typography.tabularNums]}>
              {syncError ? `Error: ${syncError}` : `Connected · Last synced: ${lastSyncedAt}`}
            </Text>
            <View style={styles.btnGrid}>
              <TouchableOpacity onPress={handleSyncNow} style={[styles.actionChip, { borderColor: theme.emerald }]}>
                <Text style={[styles.actionChipTxt, { color: theme.emerald }]}>Sync Now</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleExportJson} style={[styles.actionChip, { borderColor: theme.borderGold }]}>
                <Text style={[styles.actionChipTxt, { color: theme.goldBright }]}>Export My Data (JSON)</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => router.push('/diet')}
            style={[styles.rowLink, { borderTopColor: theme.borderGold }]}
          >
            <Text style={[styles.rowTitle, { color: theme.textMain }]}>Diet & Protein Profile</Text>
            <Text style={[styles.chevron, { color: theme.gold }]}>→</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/wealth')}
            style={[styles.rowLink, { borderTopColor: theme.borderGold }]}
          >
            <Text style={[styles.rowTitle, { color: theme.textMain }]}>Salary & SIP Settings</Text>
            <Text style={[styles.chevron, { color: theme.gold }]}>→</Text>
          </TouchableOpacity>
        </GlassCard>

        <Text style={[styles.footerText, { color: theme.textMuted }]}>
          Prithivam · Private Edition
        </Text>
      </ScrollView>

      {/* EDIT PROFILE MODAL */}
      <Modal visible={editProfileOpen} transparent animationType="slide" onRequestClose={() => setEditProfileOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { borderColor: theme.borderGold }]}>
            <Text style={[styles.modalTitle, { color: theme.gold }]}>Edit Couple Profile</Text>
            <Text style={[styles.subLbl, { color: theme.textMuted }]}>YOUR DISPLAY NAME</Text>
            <TextInput value={draftName} onChangeText={setDraftName} style={[styles.modalInput, { borderColor: theme.borderGold }]} />
            <Text style={[styles.subLbl, { color: theme.textMuted }]}>PARTNER NICKNAME</Text>
            <TextInput value={draftPartner} onChangeText={setDraftPartner} style={[styles.modalInput, { borderColor: theme.borderGold }]} />
            <Text style={[styles.subLbl, { color: theme.textMuted }]}>ANNIVERSARY / MILESTONE (YYYY-MM-DD)</Text>
            <TextInput value={draftAnniv} onChangeText={setDraftAnniv} style={[styles.modalInput, { borderColor: theme.borderGold }]} />
            <View style={styles.modalBtns}>
              <TouchableOpacity onPress={() => setEditProfileOpen(false)} style={[styles.modalCancel, { borderColor: theme.borderGold }]}>
                <Text style={styles.modalCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  updateAccountPrefs({
                    displayName: draftName.trim() || displayName,
                    partnerNickname: draftPartner.trim() || partnerNickname,
                    anniversaryDate: draftAnniv.trim() || anniversaryDate,
                  });
                  setEditProfileOpen(false);
                  showToast('Profile saved ✓');
                }}
                style={[styles.modalSave, { backgroundColor: theme.gold }]}
              >
                <Text style={styles.modalSaveTxt}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* SWITCH ACCOUNT MODAL */}
      <Modal visible={switchModalOpen} transparent animationType="slide" onRequestClose={() => setSwitchModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { borderColor: theme.borderGold }]}>
            <Text style={[styles.modalTitle, { color: theme.gold }]}>Switch Partner Account</Text>
            <TextInput
              value={switchEmail}
              onChangeText={setSwitchEmail}
              placeholder="Partner email"
              placeholderTextColor="#9A98A6"
              autoCapitalize="none"
              keyboardType="email-address"
              style={[styles.modalInput, { borderColor: theme.borderGold }]}
            />
            <TextInput
              value={switchPw}
              onChangeText={setSwitchPw}
              placeholder="Passphrase"
              placeholderTextColor="#9A98A6"
              secureTextEntry
              style={[styles.modalInput, { borderColor: theme.borderGold }]}
            />
            {modalErr ? <Text style={styles.modalErr}>{modalErr}</Text> : null}
            <View style={styles.modalBtns}>
              <TouchableOpacity onPress={() => setSwitchModalOpen(false)} style={[styles.modalCancel, { borderColor: theme.borderGold }]}>
                <Text style={styles.modalCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSwitchAccount} style={[styles.modalSave, { backgroundColor: theme.gold }]}>
                <Text style={styles.modalSaveTxt}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* CHANGE PASSWORD MODAL */}
      <Modal visible={changePwOpen} transparent animationType="slide" onRequestClose={() => setChangePwOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { borderColor: theme.borderGold }]}>
            <Text style={[styles.modalTitle, { color: theme.gold }]}>Change Passphrase</Text>
            <TextInput
              value={newPw}
              onChangeText={setNewPw}
              placeholder="New passphrase (min 6 chars)"
              placeholderTextColor="#9A98A6"
              secureTextEntry={!showPw}
              style={[styles.modalInput, { borderColor: theme.borderGold }]}
            />
            <TextInput
              value={confirmPw}
              onChangeText={setConfirmPw}
              placeholder="Confirm new passphrase"
              placeholderTextColor="#9A98A6"
              secureTextEntry={!showPw}
              style={[styles.modalInput, { borderColor: theme.borderGold }]}
            />
            <TouchableOpacity onPress={() => setShowPw((v) => !v)}>
              <Text style={{ color: theme.gold, fontSize: 12 }}>{showPw ? 'Hide Passwords' : 'Show Passwords'}</Text>
            </TouchableOpacity>
            {modalErr ? <Text style={styles.modalErr}>{modalErr}</Text> : null}
            <View style={styles.modalBtns}>
              <TouchableOpacity onPress={() => setChangePwOpen(false)} style={[styles.modalCancel, { borderColor: theme.borderGold }]}>
                <Text style={styles.modalCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleChangePassword} style={[styles.modalSave, { backgroundColor: theme.gold }]}>
                <Text style={styles.modalSaveTxt}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* CHANGE PIN MODAL */}
      <Modal visible={pinModalOpen} transparent animationType="fade" onRequestClose={() => setPinModalOpen(false)}>
        <View style={styles.confirmOverlay}>
          <View style={[styles.confirmCard, { borderColor: theme.borderGold }]}>
            <Text style={[styles.modalTitle, { color: theme.gold }]}>Set 4-Digit Sanctuary PIN</Text>
            <TextInput
              value={newPin}
              onChangeText={(t) => setNewPin(t.replace(/\D/g, '').slice(0, 4))}
              placeholder="e.g. 1234"
              placeholderTextColor="#9A98A6"
              keyboardType="numeric"
              maxLength={4}
              style={[styles.modalInput, { borderColor: theme.borderGold, textAlign: 'center', letterSpacing: 6 }]}
            />
            {modalErr ? <Text style={styles.modalErr}>{modalErr}</Text> : null}
            <View style={styles.modalBtns}>
              <TouchableOpacity onPress={() => setPinModalOpen(false)} style={[styles.modalCancel, { borderColor: theme.borderGold }]}>
                <Text style={styles.modalCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  if (newPin.length !== 4) {
                    setModalErr('Enter exactly 4 digits.');
                    return;
                  }
                  setPinCode(newPin);
                  updateAccountPrefs({ pinEnabled: true });
                  setPinModalOpen(false);
                  setNewPin('');
                  showToast('PIN updated ✓');
                }}
                style={[styles.modalSave, { backgroundColor: theme.gold }]}
              >
                <Text style={styles.modalSaveTxt}>Save PIN</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* SIGN OUT CONFIRMATION MODAL */}
      <Modal visible={signOutConfirmOpen} transparent animationType="fade" onRequestClose={() => setSignOutConfirmOpen(false)}>
        <View style={styles.confirmOverlay}>
          <View style={[styles.confirmCard, { borderColor: theme.borderGold }]}>
            <Text style={[styles.modalTitle, { color: theme.gold }]}>Sign Out</Text>
            <Text style={{ color: '#F7F5F0', fontSize: 13, lineHeight: 19 }}>
              Are you sure you want to leave the Prithivam Sanctuary?
            </Text>
            <View style={styles.modalBtns}>
              <TouchableOpacity onPress={() => setSignOutConfirmOpen(false)} style={[styles.modalCancel, { borderColor: theme.borderGold }]}>
                <Text style={styles.modalCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleConfirmSignOut} style={[styles.modalSave, { backgroundColor: '#FB7185' }]}>
                <Text style={styles.modalSaveTxt}>Sign Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === 'web' ? ('env(safe-area-inset-top, 0px)' as any) : Platform.OS === 'android' ? 30 : 0,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10 },
  backBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(20,20,29,0.7)' },
  headerCenter: { alignItems: 'center' },
  headerKicker: { fontSize: 9, fontFamily: 'Inter_600SemiBold', letterSpacing: 1.5 },
  headerTitle: { fontSize: 22, fontFamily: 'CormorantGaramond_600SemiBold' },
  toast: { marginHorizontal: 16, marginBottom: 8, padding: 10, borderRadius: 14, backgroundColor: 'rgba(52,211,153,0.16)', borderWidth: 1, borderColor: '#34D399' },
  toastTxt: { color: '#34D399', fontSize: 12, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  scroll: {
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'web' ? ('calc(48px + env(safe-area-inset-bottom, 0px))' as any) : 48,
    gap: 12,
  },
  keycard: { borderRadius: 24, borderWidth: 1, padding: 18 },
  keycardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  keycardBrand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  monogramTxt: { fontSize: 14, fontFamily: 'CormorantGaramond_600SemiBold', letterSpacing: 1 },
  editPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14, borderWidth: 1, backgroundColor: 'rgba(217,185,120,0.1)' },
  editPillTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  keycardIdentity: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  heroAvatar: { width: 54, height: 54, borderRadius: 27, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(217,185,120,0.12)' },
  heroAvatarImg: { width: 50, height: 50, borderRadius: 25 },
  heroAvatarInit: { fontSize: 22, fontFamily: 'CormorantGaramond_600SemiBold' },
  nameBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroName: { fontSize: 20, fontFamily: 'CormorantGaramond_600SemiBold', flexShrink: 1 },
  roleBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  roleBadgeTxt: { fontSize: 10, fontFamily: 'Inter_600SemiBold' },
  heroEmail: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  keycardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTopWidth: 1, flexWrap: 'wrap', gap: 6 },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 7, height: 7, borderRadius: 3.5 },
  liveTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  annivTxt: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  sectionHead: { fontSize: 17, fontFamily: 'CormorantGaramond_600SemiBold', marginTop: 4 },
  card: { padding: 14, gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  rowTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  rowSub: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },
  statusTag: { fontSize: 11, fontFamily: 'Inter_700Bold' },
  btnGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  actionChip: { width: '48.5%', paddingVertical: 9, paddingHorizontal: 8, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(10,10,15,0.45)' },
  actionChipTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  subLbl: { fontSize: 9, fontFamily: 'Inter_600SemiBold', letterSpacing: 1.2 },
  hPills: { gap: 8, paddingVertical: 2 },
  miniPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 1 },
  miniPillTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  rowLink: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTopWidth: 1 },
  chevron: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  themeCards: { flexDirection: 'row', gap: 10 },
  themeCard: { flex: 1, minWidth: 0, paddingVertical: 14, borderRadius: 14, borderWidth: 1.5, alignItems: 'center' },
  themeCardTxt: { fontSize: 13, fontFamily: 'CormorantGaramond_600SemiBold' },
  swatchRow: { flexDirection: 'row', gap: 8 },
  swatchPill: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
  swatchDot: { width: 10, height: 10, borderRadius: 5 },
  swatchTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  installRow: { paddingTop: 10, borderTopWidth: 1 },
  syncBox: { paddingTop: 10, borderTopWidth: 1, gap: 6 },
  footerText: { textAlign: 'center', fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(5,5,8,0.82)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#12121A', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, padding: 20, gap: 10, maxWidth: 480, width: '100%', alignSelf: 'center' },
  modalTitle: { fontSize: 20, fontFamily: 'CormorantGaramond_600SemiBold', marginBottom: 4 },
  modalInput: { height: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, color: '#F7F5F0', backgroundColor: 'rgba(10,10,15,0.6)', fontSize: 16 },
  modalErr: { color: '#FB7185', fontSize: 12, textAlign: 'center' },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 8 },
  modalCancel: { flex: 1, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  modalCancelTxt: { color: '#9A98A6', fontSize: 13 },
  modalSave: { flex: 1, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  modalSaveTxt: { color: '#050508', fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  confirmOverlay: { flex: 1, backgroundColor: 'rgba(5,5,8,0.84)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  confirmCard: { width: '100%', maxWidth: 360, backgroundColor: '#12121A', borderRadius: 22, borderWidth: 1, padding: 20, gap: 12 },
});
