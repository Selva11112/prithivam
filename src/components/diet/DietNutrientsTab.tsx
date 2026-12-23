import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { DAILY_NUTRIENT_TARGETS, KEY_NUTRIENTS } from '../../data/dietSeed';
import { darkTheme, lightTheme, typography } from '../../theme/tokens';
import { GlassCard } from '../common/GlassCard';

interface DietNutrientsTabProps {
  themeMode: 'dark' | 'light';
}

export const DietNutrientsTab: React.FC<DietNutrientsTabProps> = ({ themeMode }) => {
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  return (
    <View style={styles.container}>
      {/* Daily Nutritional Targets Table */}
      <GlassCard borderRadius={22} borderColor={theme.borderGold} style={styles.card}>
        <Text style={[styles.title, { color: theme.gold }]}>Daily Nutritional Targets</Text>
        {DAILY_NUTRIENT_TARGETS.map((row, idx) => (
          <View
            key={row.nutrient}
            style={[
              styles.tableRow,
              idx < DAILY_NUTRIENT_TARGETS.length - 1 && {
                borderBottomWidth: 1,
                borderBottomColor: theme.borderGold,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.nutName, { color: theme.textMain }]}>{row.nutrient}</Text>
              <Text style={[styles.nutNote, { color: theme.textMuted }]}>{row.note}</Text>
            </View>
            <Text style={[styles.nutTarget, { color: theme.goldBright }, typography.tabularNums]}>
              {row.target}
            </Text>
          </View>
        ))}
      </GlassCard>

      {/* Iron Absorption Callout */}
      <View style={[styles.callout, { borderColor: 'rgba(52, 211, 153, 0.4)' }]}>
        <Text style={[styles.calloutTitle, { color: theme.emerald }]}>
          Plant-Iron Absorption Tip
        </Text>
        <Text style={[styles.calloutTxt, { color: theme.textMain }]}>
          Add lemon juice to chickpeas, dal & spinach to boost plant-iron absorption. Avoid tea/coffee right after iron-rich meals.
        </Text>
      </View>

      {/* Key Micronutrients Grid */}
      <Text style={[styles.title, { color: theme.gold, marginTop: 4 }]}>
        Essential Micronutrients Guide
      </Text>
      {KEY_NUTRIENTS.map((item) => (
        <GlassCard key={item.name} borderRadius={18} borderColor={theme.borderGold} style={styles.microCard}>
          <Text style={[styles.microTitle, { color: theme.goldBright }]}>{item.name}</Text>
          <Text style={[styles.microBenefit, { color: theme.rose }]}>{item.benefit}</Text>
          <Text style={[styles.microFoods, { color: theme.textMain }]}>{item.foods}</Text>
        </GlassCard>
      ))}

      {/* Wellness Note */}
      <Text style={[styles.disclaimer, { color: theme.textMuted }]}>
        Note: Values are approximate estimates for general healthy maintenance; adjust portions to hunger and activity, and introduce high-fibre legumes gradually.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 12 },
  card: { padding: 16 },
  title: { fontSize: 20, fontFamily: 'CormorantGaramond_600SemiBold', marginBottom: 8 },
  tableRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  nutName: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  nutNote: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 1 },
  nutTarget: { fontSize: 14, fontFamily: 'Inter_700Bold' },
  callout: { padding: 14, borderRadius: 18, borderWidth: 1, backgroundColor: 'rgba(52, 211, 153, 0.08)' },
  calloutTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold', marginBottom: 4 },
  calloutTxt: { fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  microCard: { padding: 14 },
  microTitle: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  microBenefit: { fontSize: 11, fontFamily: 'Inter_500Medium', marginTop: 2, marginBottom: 4 },
  microFoods: { fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 17 },
  disclaimer: { fontSize: 11, fontFamily: 'Inter_400Regular', lineHeight: 16, textAlign: 'center', marginTop: 4 },
});
