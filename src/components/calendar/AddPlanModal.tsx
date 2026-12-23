import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { safeImpact, safeNotification } from '../../utils/haptics';
import { useAppStore } from '../../store/useAppStore';
import { PlanCategory, PlanItem, PlanPerson } from '../../types';
import { LuxuryIcon } from '../common/LuxuryIcon';
import { darkTheme, lightTheme } from '../../theme/tokens';

interface AddPlanModalProps {
  visible: boolean;
  onClose: () => void;
  initialDate?: string;
  editingPlan?: PlanItem | null;
  onRequestDelete?: (plan: PlanItem) => void;
  onError?: (message: string) => void;
}

const CATEGORIES: { label: PlanCategory; icon: string; color: string }[] = [
  { label: 'Date Night', icon: 'heart', color: '#E5A5A5' },
  { label: 'Trip', icon: 'sparkle', color: '#D9B978' },
  { label: 'Anniversary', icon: 'heart-filled', color: '#F3D9A4' },
  { label: 'Movie / Outing', icon: 'camera', color: '#34D399' },
];

const PERSON_OPTIONS: { label: PlanPerson; color: string; bg: string }[] = [
  { label: 'Me', color: '#D9B978', bg: 'rgba(217, 185, 120, 0.18)' },
  { label: 'Girlfriend', color: '#E5A5A5', bg: 'rgba(229, 165, 165, 0.18)' },
  { label: 'Both', color: '#34D399', bg: 'rgba(52, 211, 153, 0.16)' },
];

export const AddPlanModal: React.FC<AddPlanModalProps> = ({
  visible,
  onClose,
  initialDate,
  editingPlan,
  onRequestDelete,
  onError,
}) => {
  const { addCalendarPlan, updateCalendarPlan, themeMode, currentRole } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const getLocalToday = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate || getLocalToday());
  const [time, setTime] = useState('08:00 PM');
  const [category, setCategory] = useState<PlanCategory>('Date Night');
  const [forPerson, setForPerson] = useState<PlanPerson>('Both');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const [validationError, setValidationError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setValidationError('');
    if (editingPlan) {
      setTitle(editingPlan.title);
      setDate(editingPlan.date);
      setTime(editingPlan.time || '08:00 PM');
      setCategory(editingPlan.category || 'Date Night');
      setForPerson(editingPlan.forPerson || 'Both');
      setLocation(editingPlan.location || '');
      setNote(editingPlan.note || '');
    } else {
      setTitle('');
      setDate(initialDate || getLocalToday());
      setTime('08:00 PM');
      setCategory('Date Night');
      setForPerson(currentRole === 'girlfriend' ? 'Girlfriend' : 'Me');
      setLocation('');
      setNote('');
    }
  }, [visible, editingPlan, initialDate]);

  const handleSave = async () => {
    if (!title.trim()) {
      setValidationError('Please enter a title for your shared plan.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
      setValidationError('Please enter a valid date in YYYY-MM-DD format.');
      return;
    }

    const payload = {
      title: title.trim(),
      date: date.trim(),
      time: time.trim() || '08:00 PM',
      category,
      forPerson,
      location: location.trim() || undefined,
      note: note.trim() || undefined,
    };

    setIsSaving(true);
    try {
      const res = editingPlan
        ? await updateCalendarPlan(editingPlan.id, payload)
        : await addCalendarPlan(payload);

      if (res?.error) {
        setValidationError(res.error);
        return;
      }

      safeNotification();
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: themeMode === 'dark' ? '#0E0E14' : '#FFFFFF',
              borderColor: theme.borderGold,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <LuxuryIcon name="calendar" size={20} focused />
              <Text style={[styles.headerTitle, { color: theme.gold }]}>
                {editingPlan ? 'Edit Shared Plan' : 'Add Shared Couple Plan'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeBtn, { borderColor: theme.borderGold }]}
            >
              <LuxuryIcon name="close" size={16} strokeColor={theme.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            {/* Title */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              PLAN TITLE
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Candlelight Rooftop Dinner"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.textInput,
                {
                  color: theme.textMain,
                  backgroundColor:
                    themeMode === 'dark'
                      ? 'rgba(20, 20, 29, 0.7)'
                      : 'rgba(244, 238, 229, 0.5)',
                  borderColor: theme.borderGold,
                },
              ]}
              autoFocus
            />

            {/* Category Selector */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              CATEGORY
            </Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((cat) => {
                const isSelected = category === cat.label;
                return (
                  <TouchableOpacity
                    key={cat.label}
                    onPress={() => {
                      safeImpact();
                      setCategory(cat.label);
                    }}
                    style={[
                      styles.categoryCard,
                      {
                        backgroundColor: isSelected
                          ? 'rgba(217, 185, 120, 0.18)'
                          : 'rgba(20, 20, 29, 0.5)',
                        borderColor: isSelected ? theme.gold : theme.borderGold,
                      },
                    ]}
                  >
                    <LuxuryIcon
                      name={cat.icon as any}
                      size={18}
                      strokeColor={cat.color}
                    />
                    <Text
                      style={[
                        styles.catText,
                        {
                          color: isSelected ? theme.goldBright : theme.textMuted,
                          fontFamily: isSelected
                            ? 'Inter_600SemiBold'
                            : 'Inter_400Regular',
                        },
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* For Person 3-Pill Selector */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              FOR PERSON
            </Text>
            <View style={styles.personRow}>
              {PERSON_OPTIONS.map((opt) => {
                const isSelected = forPerson === opt.label;
                return (
                  <TouchableOpacity
                    key={opt.label}
                    onPress={() => {
                      safeImpact();
                      setForPerson(opt.label);
                      setValidationError('');
                    }}
                    style={[
                      styles.personPill,
                      {
                        backgroundColor: isSelected
                          ? opt.bg
                          : 'rgba(20, 20, 29, 0.5)',
                        borderColor: isSelected ? opt.color : theme.borderGold,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.personPillText,
                        {
                          color: isSelected ? opt.color : theme.textMuted,
                          fontFamily: isSelected
                            ? 'Inter_600SemiBold'
                            : 'Inter_400Regular',
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Date & Time Row */}
            <View style={styles.twoColRow}>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                  DATE (YYYY-MM-DD)
                </Text>
                <TextInput
                  value={date}
                  onChangeText={setDate}
                  placeholder="2026-11-28"
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.textInput,
                    {
                      color: theme.textMain,
                      backgroundColor:
                        themeMode === 'dark'
                          ? 'rgba(20, 20, 29, 0.7)'
                          : 'rgba(244, 238, 229, 0.5)',
                      borderColor: theme.borderGold,
                    },
                  ]}
                />
              </View>

              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                  TIME
                </Text>
                <TextInput
                  value={time}
                  onChangeText={setTime}
                  placeholder="08:00 PM"
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.textInput,
                    {
                      color: theme.textMain,
                      backgroundColor:
                        themeMode === 'dark'
                          ? 'rgba(20, 20, 29, 0.7)'
                          : 'rgba(244, 238, 229, 0.5)',
                      borderColor: theme.borderGold,
                    },
                  ]}
                />
              </View>
            </View>

            {/* Location */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              LOCATION / VENUE
            </Text>
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="e.g. Jamavar, The Leela Palace"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.textInput,
                {
                  color: theme.textMain,
                  backgroundColor:
                    themeMode === 'dark'
                      ? 'rgba(20, 20, 29, 0.7)'
                      : 'rgba(244, 238, 229, 0.5)',
                  borderColor: theme.borderGold,
                },
              ]}
            />

            {/* Note */}
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
              ROMANTIC NOTE / ATTIRE
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="e.g. Wear black velvet gown & gold watch"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.textInput,
                {
                  color: theme.textMain,
                  backgroundColor:
                    themeMode === 'dark'
                      ? 'rgba(20, 20, 29, 0.7)'
                      : 'rgba(244, 238, 229, 0.5)',
                  borderColor: theme.borderGold,
                },
              ]}
            />

            {validationError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{validationError}</Text>
              </View>
            ) : null}

            {/* Save Button */}
            <TouchableOpacity
              onPress={handleSave}
              activeOpacity={0.8}
              style={[styles.saveBtn, { backgroundColor: theme.gold }]}
            >
              <Text style={styles.saveBtnText}>
                {editingPlan ? 'Update Plan' : 'Save Plan to Calendar'}
              </Text>
            </TouchableOpacity>

            {/* Delete Button inside Edit Modal */}
            {editingPlan && onRequestDelete ? (
              <TouchableOpacity
                onPress={() => {
                  safeImpact();
                  onClose();
                  onRequestDelete(editingPlan);
                }}
                activeOpacity={0.8}
                style={styles.deleteModalBtn}
              >
                <LuxuryIcon name="trash" size={15} strokeColor={theme.coral} />
                <Text style={[styles.deleteModalBtnText, { color: theme.coral }]}>
                  Delete Plan
                </Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  sheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderWidth: 1,
    borderBottomWidth: 0,
    maxHeight: '90%',
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'CormorantGaramond_600SemiBold',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20, 20, 29, 0.5)',
  },
  scrollBody: {
    paddingBottom: 40,
  },
  fieldLabel: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.2,
    marginTop: 14,
    marginBottom: 8,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  catText: {
    fontSize: 12,
  },
  personRow: {
    flexDirection: 'row',
    gap: 8,
  },
  personPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  personPillText: {
    fontSize: 12,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  col: {
    flex: 1,
    minWidth: 0,
  },
  textInput: {
    width: '100%',
    minWidth: 0,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
  },
  saveBtn: {
    marginTop: 24,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#D9B978',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  saveBtnText: {
    color: '#050508',
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.5,
  },
  errorBox: {
    marginTop: 14,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(251, 113, 133, 0.35)',
    backgroundColor: 'rgba(251, 113, 133, 0.12)',
  },
  errorText: {
    color: '#FB7185',
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    textAlign: 'center',
  },
  deleteModalBtn: {
    marginTop: 12,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: 'rgba(251, 113, 133, 0.35)',
    backgroundColor: 'rgba(251, 113, 133, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  deleteModalBtnText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
});
