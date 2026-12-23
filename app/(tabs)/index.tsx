import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { safeImpact } from '../../src/utils/haptics';
import { useAppStore } from '../../src/store/useAppStore';
import { PartnerPresence } from '../../src/components/pulse/PartnerPresence';
import { MoodStrip } from '../../src/components/pulse/MoodStrip';
import { WealthPulseCard } from '../../src/components/pulse/WealthPulseCard';
import { MilestoneRing } from '../../src/components/pulse/MilestoneRing';
import { SpendSnapshot } from '../../src/components/pulse/SpendSnapshot';
import { DietPulseCard } from '../../src/components/pulse/DietPulseCard';
import { LogSpendModal } from '../../src/components/spend/LogSpendModal';
import { LuxuryIcon } from '../../src/components/common/LuxuryIcon';
import { darkTheme, lightTheme } from '../../src/theme/tokens';

export default function PulseScreen() {
  const router = useRouter();
  const { themeMode } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const [isLogSpendOpen, setIsLogSpendOpen] = useState(false);

  const handleQuickAction = (action: 'whisper' | 'calendar' | 'log_spend' | 'diet' | 'stats') => {
    safeImpact();
    switch (action) {
      case 'whisper':
        router.push('/(tabs)/chat');
        break;
      case 'calendar':
        router.push('/(tabs)/calendar');
        break;
      case 'log_spend':
        setIsLogSpendOpen(true);
        break;
      case 'diet':
        router.push('/diet');
        break;
      case 'stats':
        router.push('/(tabs)/spend');
        break;
    }
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: themeMode === 'dark' ? theme.bgOuter : theme.bgApp },
      ]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContainer}
      >
        {/* Living Header & Presence Pill */}
        <PartnerPresence />

        {/* My Mood Strip */}
        <MoodStrip />

        {/* Live Wealth Pulse Card */}
        <WealthPulseCard />

        {/* Diet & Protein Pulse Card */}
        <DietPulseCard />

        {/* Quick Action Dock */}
        <View style={styles.quickDockWrapper}>
          {[
            { id: 'whisper', label: 'Whisper', icon: 'chat', color: theme.rose },
            { id: 'calendar', label: 'Calendar', icon: 'calendar', color: theme.gold },
            { id: 'log_spend', label: 'Spend', icon: 'spend', color: theme.emerald },
            { id: 'diet', label: 'Diet', icon: 'sparkle', color: theme.emerald },
            { id: 'stats', label: 'Stats', icon: 'trending', color: theme.goldBright },
          ].map((btn) => (
            <TouchableOpacity
              key={btn.id}
              activeOpacity={0.8}
              onPress={() => handleQuickAction(btn.id as any)}
              style={[
                styles.quickDockBtn,
                {
                  backgroundColor:
                    themeMode === 'dark'
                      ? 'rgba(20, 20, 29, 0.75)'
                      : 'rgba(255, 255, 255, 0.9)',
                  borderColor: theme.borderGold,
                },
              ]}
            >
              <View
                style={[
                  styles.btnIconWrap,
                  { backgroundColor: 'rgba(217, 185, 120, 0.1)' },
                ]}
              >
                <LuxuryIcon
                  name={btn.icon as any}
                  size={18}
                  strokeColor={btn.color}
                />
              </View>
              <Text style={[styles.btnLabel, { color: theme.textMain }]}>
                {btn.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Next Milestone Countdown Ring */}
        <MilestoneRing />

        {/* Monthly Spend Snapshot */}
        <SpendSnapshot />
      </ScrollView>

      {/* Shared Log Spend Modal */}
      <LogSpendModal
        visible={isLogSpendOpen}
        onClose={() => setIsLogSpendOpen(false)}
      />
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
  scrollContainer: {
    paddingBottom: 110,
  },
  quickDockWrapper: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginVertical: 10,
    gap: 6,
  },
  quickDockBtn: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 3,
  },
  btnIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnLabel: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
});
