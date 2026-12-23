import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { safeImpact } from '../../utils/haptics';
import { useAppStore } from '../../store/useAppStore';
import { MoodType } from '../../types';
import { darkTheme, lightTheme } from '../../theme/tokens';

const MOODS: { label: MoodType; emoji: string }[] = [
  { label: 'Missing you', emoji: '💌' },
  { label: 'Coffee break', emoji: '☕' },
  { label: 'Working', emoji: '💻' },
  { label: 'On my way', emoji: '🚗' },
  { label: 'Date mode', emoji: '✨' },
];

export const MoodStrip: React.FC = () => {
  const { presence, setMyMood, themeMode } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const handleSelectMood = (mood: MoodType) => {
    safeImpact();
    setMyMood(mood);
  };

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
        MY CURRENT VIBE
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {MOODS.map((item) => {
          const isSelected = presence.myMood === item.label;
          return (
            <TouchableOpacity
              key={item.label}
              onPress={() => handleSelectMood(item.label)}
              activeOpacity={0.8}
              style={[
                styles.moodPill,
                {
                  backgroundColor: isSelected
                    ? 'rgba(217, 185, 120, 0.18)'
                    : themeMode === 'dark'
                    ? 'rgba(20, 20, 29, 0.65)'
                    : 'rgba(255, 255, 255, 0.85)',
                  borderColor: isSelected ? theme.gold : theme.borderGold,
                },
              ]}
            >
              <Text style={styles.emoji}>{item.emoji}</Text>
              <Text
                style={[
                  styles.label,
                  {
                    color: isSelected ? theme.goldBright : theme.textMuted,
                    fontFamily: isSelected ? 'Inter_600SemiBold' : 'Inter_400Regular',
                  },
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginVertical: 6,
  },
  sectionLabel: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.5,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 10,
  },
  moodPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  emoji: {
    fontSize: 14,
  },
  label: {
    fontSize: 12,
    letterSpacing: 0.3,
  },
});
