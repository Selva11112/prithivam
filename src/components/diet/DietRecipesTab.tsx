import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { DIET_RECIPES, MEAL_PREP_ROUTINE } from '../../data/dietSeed';
import { useDietStore } from '../../store/useDietStore';
import { darkTheme, lightTheme, typography } from '../../theme/tokens';
import { GlassCard } from '../common/GlassCard';
import { safeImpact, safeNotification } from '../../utils/haptics';

interface DietRecipesTabProps {
  themeMode: 'dark' | 'light';
}

export const DietRecipesTab: React.FC<DietRecipesTabProps> = ({ themeMode }) => {
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;
  const { activePartner, selectedDate, logAdHocEntry } = useDietStore();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    safeImpact();
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLogAlt = (title: string, proteinG: number, fibreG: number) => {
    safeNotification();
    logAdHocEntry(activePartner, { title, proteinG, fibreG }, selectedDate);
    setToastMsg(`Logged "${title}" (+${proteinG}g P) for ${activePartner} ✓`);
    setTimeout(() => setToastMsg(null), 3000);
  };

  return (
    <View style={styles.container}>
      {toastMsg ? (
        <View style={styles.toast}>
          <Text style={styles.toastTxt}>{toastMsg}</Text>
        </View>
      ) : null}

      <Text style={[styles.sectionTitle, { color: theme.gold }]}>
        PG & Office-Friendly Recipes
      </Text>

      {DIET_RECIPES.map((recipe) => (
        <GlassCard key={recipe.id} borderRadius={20} borderColor={theme.borderGold} style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={[styles.recipeTitle, { color: theme.textMain }]}>{recipe.title}</Text>
            <View style={[styles.timeBadge, { borderColor: theme.borderGold }]}>
              <Text style={[styles.timeBadgeTxt, { color: theme.goldBright }]}>{recipe.prepTime}</Text>
            </View>
          </View>

          <Text style={[styles.subLbl, { color: theme.textMuted }]}>INGREDIENTS</Text>
          <Text style={[styles.bodyTxt, { color: theme.textMain }]}>
            {recipe.ingredients.join(' · ')}
          </Text>

          <Text style={[styles.subLbl, { color: theme.textMuted, marginTop: 8 }]}>QUICK STEPS</Text>
          {recipe.steps.map((step, i) => (
            <Text key={i} style={[styles.stepTxt, { color: theme.textMuted }]}>
              {i + 1}. {step}
            </Text>
          ))}

          <View style={[styles.footer, { borderTopColor: theme.borderGold }]}>
            <Text style={[styles.footerMacro, { color: theme.gold }, typography.tabularNums]}>
              Protein: {recipe.proteinG} g
            </Text>
            <Text style={[styles.footerMacro, { color: theme.emerald }, typography.tabularNums]}>
              Fibre: {recipe.fibreG} g
            </Text>
            <TouchableOpacity
              onPress={() => toggleExpand(recipe.id)}
              style={[styles.altToggle, { borderColor: theme.borderGold }]}
            >
              <Text style={[styles.altToggleTxt, { color: theme.goldBright }]}>
                Alternatives ({recipe.alternatives.length}) {expanded[recipe.id] ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>
          </View>

          {expanded[recipe.id] ? (
            <View style={styles.altList}>
              {recipe.alternatives.map((alt) => (
                <View key={alt.id} style={[styles.altRow, { borderColor: theme.borderGold }]}>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.altTitle, { color: theme.textMain }]}>{alt.title}</Text>
                    <Text style={[styles.altMeta, { color: theme.textMuted }, typography.tabularNums]}>
                      {alt.prepTime} · {alt.proteinG}g P · {alt.fibreG}g F
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleLogAlt(alt.title, alt.proteinG, alt.fibreG)}
                    style={[styles.logAltBtn, { borderColor: theme.emerald }]}
                  >
                    <Text style={[styles.logAltTxt, { color: theme.emerald }]}>Log / Use</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : null}
        </GlassCard>
      ))}

      {/* PG & Office Meal Prep Routine */}
      <GlassCard borderRadius={20} borderColor={theme.borderGold} style={styles.card}>
        <Text style={[styles.recipeTitle, { color: theme.gold, marginBottom: 10 }]}>
          Daily PG & Office Prep Routine
        </Text>
        {MEAL_PREP_ROUTINE.map((item) => (
          <View key={item.window} style={styles.prepRow}>
            <Text style={[styles.prepWindow, { color: theme.rose }]}>{item.window}</Text>
            <Text style={[styles.prepTask, { color: theme.textMain }]}>{item.task}</Text>
          </View>
        ))}

        <View style={[styles.safetyBox, { borderColor: 'rgba(229, 165, 165, 0.35)' }]}>
          <Text style={[styles.safetyTitle, { color: theme.rose }]}>Food Safety Reminder</Text>
          <Text style={[styles.safetyTxt, { color: theme.textMuted }]}>
            Keep overnight oats, boiled eggs, paneer, and curd chilled using an insulated lunch bag with an ice pack or your office refrigerator until mealtime.
          </Text>
        </View>
      </GlassCard>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 12 },
  sectionTitle: { fontSize: 20, fontFamily: 'CormorantGaramond_600SemiBold' },
  card: { padding: 16 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  recipeTitle: { fontSize: 17, fontFamily: 'CormorantGaramond_600SemiBold' },
  timeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, backgroundColor: 'rgba(217, 185, 120, 0.14)' },
  timeBadgeTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  subLbl: { fontSize: 9, fontFamily: 'Inter_600SemiBold', letterSpacing: 1.2, marginBottom: 3 },
  bodyTxt: { fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 18 },
  stepTxt: { fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 18, marginTop: 2 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12, paddingTop: 10, borderTopWidth: 1, flexWrap: 'wrap' },
  footerMacro: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  altToggle: { marginLeft: 'auto' as any, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, borderWidth: 1, backgroundColor: 'rgba(217,185,120,0.1)' },
  altToggleTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  altList: { marginTop: 10, gap: 8 },
  altRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, borderWidth: 1, backgroundColor: 'rgba(10,10,15,0.45)' },
  altTitle: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  altMeta: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },
  logAltBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 1, backgroundColor: 'rgba(52,211,153,0.12)' },
  logAltTxt: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  toast: { padding: 10, borderRadius: 14, backgroundColor: 'rgba(52, 211, 153, 0.16)', borderWidth: 1, borderColor: '#34D399' },
  toastTxt: { color: '#34D399', fontSize: 12, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  prepRow: { marginBottom: 10 },
  prepWindow: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  prepTask: { fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 18, marginTop: 2 },
  safetyBox: { marginTop: 8, padding: 12, borderRadius: 14, borderWidth: 1, backgroundColor: 'rgba(229, 165, 165, 0.08)' },
  safetyTitle: { fontSize: 12, fontFamily: 'Inter_600SemiBold', marginBottom: 4 },
  safetyTxt: { fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 17 },
});
