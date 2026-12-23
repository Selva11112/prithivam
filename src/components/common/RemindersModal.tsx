import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Switch,
  TextInput,
  Platform,
} from 'react-native';
import { DietPartnerRole } from '../../data/dietSeed';
import { useAppStore } from '../../store/useAppStore';
import {
  MealReminderKey,
  useReminderStore,
} from '../../store/useReminderStore';
import { darkTheme, lightTheme } from '../../theme/tokens';
import { safeImpact, safeNotification } from '../../utils/haptics';

const MEAL_KEYS: MealReminderKey[] = [
  'breakfast',
  'fruitNuts',
  'lunch',
  'officeSnack',
  'buttermilk',
  'dinner',
  'bedtimeMilk',
];

export const RemindersModal: React.FC = () => {
  const { themeMode } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;
  const {
    isModalOpen,
    setModalOpen,
    prefsByPartner,
    updatePartnerPref,
    updateMealReminder,
    triggerTestAlert,
  } = useReminderStore();

  const [partner, setPartner] = useState<DietPartnerRole>('Girlfriend');
  const [notifHint, setNotifHint] = useState<string | null>(null);

  const prefs = prefsByPartner[partner];

  const handleEnablePhoneNotifs = async () => {
    safeImpact();
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      setNotifHint('Push reminders are enabled on mobile.');
      return;
    }

    const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent || '');
    const isStandalone =
      (window.navigator as any).standalone === true ||
      window.matchMedia?.('(display-mode: standalone)').matches;

    if (isIos && !isStandalone) {
      setNotifHint(
        'Add Prithivam to your Home Screen first (Safari → Share → Add to Home Screen) to receive lock-screen alerts.'
      );
      return;
    }

    if (!('Notification' in window)) {
      setNotifHint(
        'Lock-screen Notification API is unavailable in this browser; in-app luxury banners will still appear.'
      );
      return;
    }

    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        safeNotification();
        setNotifHint('Phone notifications enabled ✓');
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.ready.catch(() => null);
          reg?.showNotification?.('Prithivam Reminders Active ✨', {
            body: 'We will gently nudge you for water, meals & couple moments.',
            icon: '/icons/icon-192.png',
            data: { url: '/diet' },
          });
        }
      } else {
        setNotifHint('Permission declined. In-app floating reminders remain active.');
      }
    } catch {
      setNotifHint('In-app floating reminders are active.');
    }
  };

  return (
    <Modal
      visible={isModalOpen}
      transparent
      animationType="slide"
      onRequestClose={() => setModalOpen(false)}
    >
      <View style={styles.overlay}>
        <View style={[styles.sheet, { borderColor: theme.borderGold }]}>
          <View style={styles.header}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.kicker, { color: theme.textMuted }]}>
                PRITHIVAM CONCIERGE
              </Text>
              <Text style={[styles.title, { color: theme.gold }]}>
                Luxury Reminders
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setModalOpen(false)}
              style={[styles.closeBtn, { borderColor: theme.borderGold }]}
            >
              <Text style={styles.closeTxt}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Partner Switcher */}
          <View style={styles.partnerRow}>
            {(['Girlfriend', 'Me'] as DietPartnerRole[]).map((p) => {
              const active = partner === p;
              const accent = p === 'Girlfriend' ? theme.rose : theme.gold;
              return (
                <TouchableOpacity
                  key={p}
                  onPress={() => {
                    safeImpact();
                    setPartner(p);
                  }}
                  style={[
                    styles.partnerPill,
                    {
                      borderColor: active ? accent : theme.borderGold,
                      backgroundColor: active ? 'rgba(217,185,120,0.14)' : 'transparent',
                    },
                  ]}
                >
                  <Text style={[styles.partnerTxt, { color: active ? accent : theme.textMuted }]}>
                    {p}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
            {/* Action Buttons */}
            <View style={styles.topBtns}>
              <TouchableOpacity
                onPress={() => {
                  safeNotification();
                  triggerTestAlert(partner);
                }}
                style={[styles.testBtn, { backgroundColor: theme.gold }]}
              >
                <Text style={styles.testBtnTxt}>Test Cute Alert ✨</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleEnablePhoneNotifs}
                style={[styles.phoneBtn, { borderColor: theme.borderGold }]}
              >
                <Text style={[styles.phoneBtnTxt, { color: theme.goldBright }]}>
                  Enable Phone Notifications
                </Text>
              </TouchableOpacity>
            </View>

            {notifHint ? (
              <View style={[styles.hintBox, { borderColor: theme.borderGold }]}>
                <Text style={[styles.hintTxt, { color: theme.rose }]}>{notifHint}</Text>
              </View>
            ) : null}

            {/* Water Nudges */}
            <Text style={[styles.sectionTitle, { color: theme.gold }]}>Water Nudges</Text>
            <View style={[styles.rowCard, { borderColor: theme.borderGold }]}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.rowTitle, { color: theme.textMain }]}>
                  Morning Hydration
                </Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  "Good morning ✨ 300 ml water first!"
                </Text>
              </View>
              <TextInput
                value={prefs.waterMorningTime}
                onChangeText={(t) => updatePartnerPref(partner, { waterMorningTime: t })}
                style={[styles.timeInput, { borderColor: theme.borderGold }]}
              />
              <Switch
                value={prefs.waterMorningEnabled}
                onValueChange={(v) => updatePartnerPref(partner, { waterMorningEnabled: v })}
                trackColor={{ false: '#2A2A38', true: 'rgba(217,185,120,0.5)' }}
                thumbColor={prefs.waterMorningEnabled ? theme.gold : '#9A98A6'}
              />
            </View>

            <View style={[styles.rowCard, { borderColor: theme.borderGold }]}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.rowTitle, { color: theme.textMain }]}>
                  Repeat Every 2 Hours
                </Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  Gentle daytime sips until evening
                </Text>
              </View>
              <Switch
                value={prefs.waterRepeat2h}
                onValueChange={(v) => updatePartnerPref(partner, { waterRepeat2h: v })}
                trackColor={{ false: '#2A2A38', true: 'rgba(52,211,153,0.5)' }}
                thumbColor={prefs.waterRepeat2h ? theme.emerald : '#9A98A6'}
              />
            </View>

            {/* Meal Timings */}
            <Text style={[styles.sectionTitle, { color: theme.gold }]}>Meal Timings</Text>
            {MEAL_KEYS.map((key) => {
              const item = prefs.meals[key];
              return (
                <View key={key} style={[styles.rowCard, { borderColor: theme.borderGold }]}>
                  <Text style={[styles.rowTitle, { color: theme.textMain, flex: 1 }]}>
                    {item.label}
                  </Text>
                  <TextInput
                    value={item.time}
                    onChangeText={(t) => updateMealReminder(partner, key, { time: t })}
                    style={[styles.timeInput, { borderColor: theme.borderGold }]}
                  />
                  <Switch
                    value={item.enabled}
                    onValueChange={(v) => updateMealReminder(partner, key, { enabled: v })}
                    trackColor={{ false: '#2A2A38', true: 'rgba(217,185,120,0.5)' }}
                    thumbColor={item.enabled ? theme.gold : '#9A98A6'}
                  />
                </View>
              );
            })}

            {/* Cute Couple & Calendar Alerts */}
            <Text style={[styles.sectionTitle, { color: theme.rose }]}>
              Cute Couple & Calendar Alerts
            </Text>
            <View style={[styles.rowCard, { borderColor: theme.borderGold }]}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.rowTitle, { color: theme.textMain }]}>
                  Evening Check-In
                </Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  "Miss you? Drop a sweet snap 💕"
                </Text>
              </View>
              <Switch
                value={prefs.coupleEveningEnabled}
                onValueChange={(v) => updatePartnerPref(partner, { coupleEveningEnabled: v })}
                trackColor={{ false: '#2A2A38', true: 'rgba(229,165,165,0.5)' }}
                thumbColor={prefs.coupleEveningEnabled ? theme.rose : '#9A98A6'}
              />
            </View>

            <View style={[styles.rowCard, { borderColor: theme.borderGold }]}>
              <Text style={[styles.rowTitle, { color: theme.textMain, flex: 1 }]}>
                Calendar Date & Anniversary (1 day before)
              </Text>
              <Switch
                value={prefs.calendar1DayBefore}
                onValueChange={(v) => updatePartnerPref(partner, { calendar1DayBefore: v })}
                trackColor={{ false: '#2A2A38', true: 'rgba(229,165,165,0.5)' }}
                thumbColor={prefs.calendar1DayBefore ? theme.rose : '#9A98A6'}
              />
            </View>

            <View style={[styles.rowCard, { borderColor: theme.borderGold }]}>
              <Text style={[styles.rowTitle, { color: theme.textMain, flex: 1 }]}>
                Calendar Date & Anniversary (1 hour before)
              </Text>
              <Switch
                value={prefs.calendar1HourBefore}
                onValueChange={(v) => updatePartnerPref(partner, { calendar1HourBefore: v })}
                trackColor={{ false: '#2A2A38', true: 'rgba(229,165,165,0.5)' }}
                thumbColor={prefs.calendar1HourBefore ? theme.rose : '#9A98A6'}
              />
            </View>

            {/* SIP & Wealth */}
            <Text style={[styles.sectionTitle, { color: theme.emerald }]}>
              SIP & Wealth
            </Text>
            <View style={[styles.rowCard, { borderColor: theme.borderGold }]}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.rowTitle, { color: theme.textMain }]}>
                  Monthly SIP Debit Reminder
                </Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  Gentle nudge 1 day before SIP debit dates
                </Text>
              </View>
              <Switch
                value={prefs.sipReminderEnabled}
                onValueChange={(v) => updatePartnerPref(partner, { sipReminderEnabled: v })}
                trackColor={{ false: '#2A2A38', true: 'rgba(52,211,153,0.5)' }}
                thumbColor={prefs.sipReminderEnabled ? theme.emerald : '#9A98A6'}
              />
            </View>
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
    paddingBottom: Platform.OS === 'ios' ? 32 : 20,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  kicker: { fontSize: 9, fontFamily: 'Inter_600SemiBold', letterSpacing: 1.4 },
  title: { fontSize: 22, fontFamily: 'CormorantGaramond_600SemiBold' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  closeTxt: { color: '#9A98A6', fontSize: 14 },
  partnerRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  partnerPill: { flex: 1, paddingVertical: 8, borderRadius: 14, borderWidth: 1, alignItems: 'center' },
  partnerTxt: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  scroll: { paddingBottom: 24, gap: 8 },
  topBtns: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  testBtn: { flex: 1, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  testBtnTxt: { color: '#050508', fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  phoneBtn: { flex: 1, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, backgroundColor: 'rgba(20,20,29,0.7)' },
  phoneBtnTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  hintBox: { padding: 10, borderRadius: 12, borderWidth: 1, backgroundColor: 'rgba(229,165,165,0.1)' },
  hintTxt: { fontSize: 11, fontFamily: 'Inter_500Medium', lineHeight: 16 },
  sectionTitle: { fontSize: 15, fontFamily: 'CormorantGaramond_600SemiBold', marginTop: 8 },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 14, borderWidth: 1, backgroundColor: 'rgba(20,20,29,0.65)' },
  rowTitle: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  rowSub: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },
  timeInput: { width: 84, height: 34, borderRadius: 10, borderWidth: 1, paddingHorizontal: 8, color: '#F3D9A4', backgroundColor: 'rgba(10,10,15,0.6)', fontSize: 16, textAlign: 'center' },
});
