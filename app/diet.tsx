import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAppStore } from '../src/store/useAppStore';
import { useDietStore } from '../src/store/useDietStore';
import { DietPartnerRole } from '../src/data/dietSeed';
import { darkTheme, lightTheme } from '../src/theme/tokens';
import { LuxuryIcon } from '../src/components/common/LuxuryIcon';
import { ReminderBellButton } from '../src/components/common/ReminderBellButton';
import { DietCalendarTab } from '../src/components/diet/DietCalendarTab';
import { DietTrackerTab } from '../src/components/diet/DietTrackerTab';
import { DietPlanTab } from '../src/components/diet/DietPlanTab';
import { DietRecipesTab } from '../src/components/diet/DietRecipesTab';
import { DietGroceriesTab } from '../src/components/diet/DietGroceriesTab';
import { DietNutrientsTab } from '../src/components/diet/DietNutrientsTab';
import { DietPantrySplitTab } from '../src/components/diet/DietPantrySplitTab';
import { safeImpact } from '../src/utils/haptics';

type DietSubTab =
  | 'Calendar'
  | 'Tracker'
  | '7-Day Plan'
  | 'Pantry Split'
  | 'Recipes'
  | 'Groceries'
  | 'Nutrients';

const SUB_TABS: DietSubTab[] = [
  'Calendar',
  'Tracker',
  '7-Day Plan',
  'Pantry Split',
  'Recipes',
  'Groceries',
  'Nutrients',
];

export default function DietScreen() {
  const router = useRouter();
  const { themeMode } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const {
    activePartner,
    setActivePartner,
    isDietInitialized,
    initializeDietStore,
  } = useDietStore();

  const [activeSubTab, setActiveSubTab] = useState<DietSubTab>('Calendar');

  useEffect(() => {
    if (!isDietInitialized) {
      initializeDietStore();
    }
  }, [isDietInitialized]);

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: themeMode === 'dark' ? theme.bgOuter : theme.bgApp },
      ]}
    >
      {/* Top Header */}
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
          <Text style={[styles.headerSub, { color: theme.textMuted }]}>
            PRITHIVAM WELLNESS
          </Text>
          <Text style={[styles.headerTitle, { color: theme.gold }]}>
            Diet & Nutrition Sanctuary
          </Text>
        </View>
        <ReminderBellButton />
      </View>

      {/* Top-Level Partner Switcher (Girlfriend | Me) */}
      <View style={styles.partnerRow}>
        {(['Girlfriend', 'Me'] as DietPartnerRole[]).map((partner) => {
          const active = activePartner === partner;
          const accent = partner === 'Girlfriend' ? theme.rose : theme.gold;
          return (
            <TouchableOpacity
              key={partner}
              onPress={() => {
                safeImpact();
                setActivePartner(partner);
              }}
              style={[
                styles.partnerPill,
                {
                  borderColor: active ? accent : theme.borderGold,
                  backgroundColor: active
                    ? partner === 'Girlfriend'
                      ? 'rgba(229, 165, 165, 0.16)'
                      : 'rgba(217, 185, 120, 0.16)'
                    : 'rgba(20, 20, 29, 0.65)',
                },
              ]}
            >
              <Text
                style={[
                  styles.partnerPillText,
                  {
                    color: active ? accent : theme.textMuted,
                    fontFamily: active ? 'Inter_600SemiBold' : 'Inter_400Regular',
                  },
                ]}
              >
                {partner === 'Girlfriend' ? 'Girlfriend (53 kg)' : 'Me'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 6 Sub-Tabs Bar */}
      <View style={styles.subTabsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.subTabsScroll}
        >
          {SUB_TABS.map((tab) => {
            const active = activeSubTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                onPress={() => {
                  safeImpact();
                  setActiveSubTab(tab);
                }}
                style={[
                  styles.subTabPill,
                  {
                    borderColor: active ? theme.gold : theme.borderGold,
                    backgroundColor: active
                      ? theme.gold
                      : 'rgba(20, 20, 29, 0.6)',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.subTabText,
                    { color: active ? '#050508' : theme.textMuted },
                  ]}
                >
                  {tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Active Sub-Tab Content */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentScroll}
      >
        {activeSubTab === 'Calendar' && (
          <DietCalendarTab
            themeMode={themeMode}
            onOpenCalculator={() => setActiveSubTab('Tracker')}
          />
        )}
        {activeSubTab === 'Tracker' && <DietTrackerTab themeMode={themeMode} />}
        {activeSubTab === '7-Day Plan' && <DietPlanTab themeMode={themeMode} />}
        {activeSubTab === 'Pantry Split' && <DietPantrySplitTab themeMode={themeMode} />}
        {activeSubTab === 'Recipes' && <DietRecipesTab themeMode={themeMode} />}
        {activeSubTab === 'Groceries' && <DietGroceriesTab themeMode={themeMode} />}
        {activeSubTab === 'Nutrients' && <DietNutrientsTab themeMode={themeMode} />}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingTop:
      Platform.OS === 'web'
        ? ('env(safe-area-inset-top, 0px)' as any)
        : Platform.OS === 'android'
          ? 30
          : 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20, 20, 29, 0.7)',
  },
  headerCenter: {
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 8,
  },
  headerSub: {
    fontSize: 9,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.5,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'CormorantGaramond_600SemiBold',
    textAlign: 'center',
  },
  partnerRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 10,
  },
  partnerPill: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
  },
  partnerPillText: {
    fontSize: 13,
  },
  subTabsWrapper: {
    marginBottom: 10,
  },
  subTabsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  subTabPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
  },
  subTabText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  contentScroll: {
    paddingHorizontal: 16,
    paddingBottom:
      Platform.OS === 'web'
        ? ('calc(40px + env(safe-area-inset-bottom, 0px))' as any)
        : 40,
  },
});
