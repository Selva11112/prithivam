import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { safeImpact } from '../../utils/haptics';
import { useAppStore } from '../../store/useAppStore';
import { darkTheme, lightTheme } from '../../theme/tokens';

const QUICK_REPLIES = [
  "Can't wait for tonight ✨",
  "On my way home ❤️",
  "Pick you up in 10? 🚗",
  "Checking our budget 📊",
  "Sending you hugs 🫶",
  "Look at our portfolio! 📈",
];

interface QuickReplyChipsProps {
  onSelect: (text: string) => void;
}

export const QuickReplyChips: React.FC<QuickReplyChipsProps> = ({ onSelect }) => {
  const { themeMode } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const handlePress = (reply: string) => {
    safeImpact();
    onSelect(reply);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {QUICK_REPLIES.map((reply, i) => (
          <TouchableOpacity
            key={i}
            onPress={() => handlePress(reply)}
            style={[
              styles.chip,
              {
                backgroundColor:
                  themeMode === 'dark'
                    ? 'rgba(20, 20, 29, 0.75)'
                    : 'rgba(255, 255, 255, 0.9)',
                borderColor: theme.borderGold,
              },
            ]}
          >
            <Text style={[styles.chipText, { color: theme.goldBright }]}>
              {reply}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 6,
  },
  scroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
});
