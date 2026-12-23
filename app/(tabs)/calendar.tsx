import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Platform,
  Modal,
} from 'react-native';
import { safeImpact, safeNotification } from '../../src/utils/haptics';
import { useAppStore } from '../../src/store/useAppStore';
import { AddPlanModal } from '../../src/components/calendar/AddPlanModal';
import { GlassCard } from '../../src/components/common/GlassCard';
import { LuxuryIcon } from '../../src/components/common/LuxuryIcon';
import { darkTheme, lightTheme } from '../../src/theme/tokens';
import { PlanItem, PlanPerson } from '../../src/types';

type PersonFilter = 'All' | PlanPerson;

const getPersonBadgeColors = (person: PlanPerson = 'Both') => {
  switch (person) {
    case 'Me':
      return { color: '#D9B978', bg: 'rgba(217, 185, 120, 0.16)' };
    case 'Girlfriend':
      return { color: '#E5A5A5', bg: 'rgba(229, 165, 165, 0.16)' };
    default:
      return { color: '#34D399', bg: 'rgba(52, 211, 153, 0.14)' };
  }
};

export default function CalendarScreen() {
  const { plans, deleteCalendarPlan, themeMode } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [viewDate, setViewDate] = useState<Date>(new Date());
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [editingPlan, setEditingPlan] = useState<PlanItem | null>(null);
  const [planToDelete, setPlanToDelete] = useState<PlanItem | null>(null);
  const [personFilter, setPersonFilter] = useState<PersonFilter>('All');
  const [errorToast, setErrorToast] = useState<string | null>(null);

  const showErrorToast = (msg: string) => {
    setErrorToast(msg);
    setTimeout(() => {
      setErrorToast((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  // Month Grid Calculations
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 is Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const handlePrevMonth = () => {
    safeImpact();
    setViewDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    safeImpact();
    setViewDate(new Date(year, month + 1, 1));
  };

  const handleSelectDay = (day: number) => {
    safeImpact();
    const dateFormatted = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setSelectedDate(dateFormatted);
  };

  const handleOpenNewPlan = () => {
    safeImpact();
    setEditingPlan(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEditPlan = (plan: PlanItem) => {
    safeImpact();
    setSelectedDate(plan.date);
    const [pYear, pMonth] = plan.date.split('-').map((n) => parseInt(n, 10));
    if (!isNaN(pYear) && !isNaN(pMonth)) {
      setViewDate(new Date(pYear, pMonth - 1, 1));
    }
    setEditingPlan(plan);
    setIsAddModalOpen(true);
  };

  const handleRequestDeletePlan = (plan: PlanItem) => {
    safeImpact();
    setPlanToDelete(plan);
  };

  const handleConfirmDelete = async () => {
    if (!planToDelete) return;
    const target = planToDelete;
    setPlanToDelete(null);
    safeNotification();
    const res = await deleteCalendarPlan(target.id);
    if (res?.error) {
      showErrorToast(`Could not delete "${target.title}": ${res.error}`);
    }
  };

  // Filtered plans based on person filter
  const filteredPlans = plans.filter((p) => {
    if (personFilter === 'All') return true;
    return (p.forPerson || 'Both') === personFilter;
  });

  // Plans on selected date
  const selectedDatePlans = filteredPlans.filter((p) => p.date === selectedDate);

  // Set of dates with plans in this month
  const planDatesSet = new Set(filteredPlans.map((p) => p.date));

  // Build grid days
  const gridCells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    gridCells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    gridCells.push(d);
  }

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: themeMode === 'dark' ? theme.bgOuter : theme.bgApp },
      ]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.headerSubtitle, { color: theme.textMuted }]}>
              OUR SHARED CALENDAR
            </Text>
            <Text style={[styles.headerTitle, { color: theme.gold }]}>
              {monthNames[month]} {year}
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleOpenNewPlan}
            style={[styles.addBtn, { backgroundColor: theme.gold }]}
          >
            <LuxuryIcon name="plus" size={16} strokeColor="#050508" />
            <Text style={styles.addBtnText}>New Plan</Text>
          </TouchableOpacity>
        </View>

        {/* Person Filter Bar */}
        <View style={styles.filterBar}>
          {(['All', 'Me', 'Girlfriend', 'Both'] as PersonFilter[]).map((opt) => {
            const active = personFilter === opt;
            const badgeStyle =
              opt === 'All'
                ? { color: theme.gold, bg: 'rgba(217, 185, 120, 0.16)' }
                : getPersonBadgeColors(opt);
            return (
              <TouchableOpacity
                key={opt}
                onPress={() => {
                  safeImpact();
                  setPersonFilter(opt);
                }}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active
                      ? badgeStyle.bg
                      : themeMode === 'dark'
                        ? 'rgba(20, 20, 29, 0.6)'
                        : 'rgba(255, 255, 255, 0.8)',
                    borderColor: active ? badgeStyle.color : theme.borderGold,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    {
                      color: active ? badgeStyle.color : theme.textMuted,
                      fontFamily: active ? 'Inter_600SemiBold' : 'Inter_400Regular',
                    },
                  ]}
                >
                  {opt}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Month Navigation & Grid */}
        <View style={styles.gridOuter}>
          <GlassCard
            borderRadius={24}
            borderColor={theme.borderGold}
            style={styles.gridCard}
          >
            <View style={styles.gridCardInner}>
              {/* Prev / Next Month Bar */}
              <View style={styles.monthNavBar}>
                <TouchableOpacity
                  onPress={handlePrevMonth}
                  style={[styles.arrowBtn, { borderColor: theme.borderGold }]}
                >
                  <LuxuryIcon
                    name="arrow-left"
                    size={16}
                    strokeColor={theme.gold}
                  />
                </TouchableOpacity>

                <Text style={[styles.navMonthLabel, { color: theme.textMain }]}>
                  {monthNames[month]} {year}
                </Text>

                <TouchableOpacity
                  onPress={handleNextMonth}
                  style={[styles.arrowBtn, { borderColor: theme.borderGold }]}
                >
                  <LuxuryIcon
                    name="chevron-right"
                    size={16}
                    strokeColor={theme.gold}
                  />
                </TouchableOpacity>
              </View>

              {/* Day of Week Labels */}
              <View style={styles.weekRow}>
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((wd, i) => (
                  <Text
                    key={i}
                    style={[styles.weekdayLabel, { color: theme.textMuted }]}
                  >
                    {wd}
                  </Text>
                ))}
              </View>

              {/* Month Day Matrix */}
              <View style={styles.matrix}>
                {gridCells.map((dayNum, idx) => {
                  if (dayNum === null) {
                    return <View key={idx} style={styles.dayCell} />;
                  }

                  const cellDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                  const isSelected = selectedDate === cellDateStr;
                  const isToday = todayStr === cellDateStr;
                  const hasPlan = planDatesSet.has(cellDateStr);

                  return (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => handleSelectDay(dayNum)}
                      style={[
                        styles.dayCell,
                        isSelected && [
                          styles.dayCellSelected,
                          {
                            backgroundColor: theme.gold,
                            borderColor: theme.gold,
                          },
                        ],
                        !isSelected && isToday && {
                          borderColor: 'rgba(217, 185, 120, 0.4)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          {
                            color: isSelected
                              ? '#050508'
                              : isToday
                              ? theme.goldBright
                              : theme.textMain,
                            fontFamily: isSelected || isToday
                              ? 'Inter_600SemiBold'
                              : 'Inter_400Regular',
                          },
                        ]}
                      >
                        {dayNum}
                      </Text>

                      {/* Rose-Gold Plan Indicator Dot */}
                      {hasPlan && (
                        <View
                          style={[
                            styles.planDot,
                            {
                              backgroundColor: isSelected ? '#050508' : theme.rose,
                            },
                          ]}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </GlassCard>
        </View>

        {/* Selected Date Panel */}
        <View style={styles.plansSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionHeading, { color: theme.gold }]}>
              Plans for {selectedDate}
            </Text>
            <Text style={[styles.planCount, { color: theme.textMuted }]}>
              {selectedDatePlans.length} {selectedDatePlans.length === 1 ? 'event' : 'events'}
            </Text>
          </View>

          {selectedDatePlans.length === 0 ? (
            <GlassCard
              borderRadius={20}
              borderColor={theme.borderGold}
              style={styles.emptyCard}
            >
              <View style={styles.emptyInner}>
                <LuxuryIcon name="sparkle" size={24} strokeColor={theme.gold} />
                <Text style={[styles.emptyPrompt, { color: theme.textMain }]}>
                  No plans scheduled for this date.
                </Text>
                <TouchableOpacity
                  onPress={handleOpenNewPlan}
                  style={[styles.emptyCta, { borderColor: theme.gold }]}
                >
                  <Text style={[styles.emptyCtaText, { color: theme.gold }]}>
                    + Add a Plan for This Date
                  </Text>
                </TouchableOpacity>
              </View>
            </GlassCard>
          ) : (
            <View style={styles.planList}>
              {selectedDatePlans.map((plan: PlanItem) => (
                <GlassCard
                  key={plan.id}
                  borderRadius={18}
                  borderColor={theme.borderGold}
                  style={styles.planCard}
                >
                  <View style={styles.planCardInner}>
                    <TouchableOpacity
                      style={styles.planLeft}
                      activeOpacity={0.75}
                      onPress={() => handleOpenEditPlan(plan)}
                    >
                      <View style={styles.planBadgeRow}>
                        <View
                          style={[
                            styles.catBadge,
                            { backgroundColor: 'rgba(217, 185, 120, 0.15)' },
                          ]}
                        >
                          <Text
                            style={[styles.catBadgeText, { color: theme.goldBright }]}
                          >
                            {plan.category}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.personBadge,
                            { backgroundColor: getPersonBadgeColors(plan.forPerson).bg },
                          ]}
                        >
                          <Text
                            style={[
                              styles.personBadgeText,
                              { color: getPersonBadgeColors(plan.forPerson).color },
                            ]}
                          >
                            {plan.forPerson || 'Both'}
                          </Text>
                        </View>
                        <Text style={[styles.planTime, { color: theme.rose }]}>
                          {plan.time}
                        </Text>
                      </View>

                      <Text
                        style={[styles.planTitle, { color: theme.textMain }]}
                      >
                        {plan.title}
                      </Text>

                      {plan.location ? (
                        <Text
                          style={[styles.planLocation, { color: theme.textMuted }]}
                        >
                          📍 {plan.location}
                        </Text>
                      ) : null}

                      {plan.note ? (
                        <Text style={[styles.planNote, { color: theme.gold }]}>
                          "{plan.note}"
                        </Text>
                      ) : null}
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleRequestDeletePlan(plan)}
                      style={[styles.deleteBtn, { borderColor: theme.borderGold }]}
                    >
                      <LuxuryIcon
                        name="trash"
                        size={15}
                        strokeColor={theme.coral}
                      />
                    </TouchableOpacity>
                  </View>
                </GlassCard>
              ))}
            </View>
          )}
        </View>

        {/* All Upcoming Couple Plans Feed */}
        <View style={styles.upcomingFeed}>
          <Text style={[styles.sectionHeading, { color: theme.gold, marginHorizontal: 20 }]}>
            All Upcoming Experiences
          </Text>
          <View style={styles.upcomingList}>
            {filteredPlans.map((p) => {
              const pColors = getPersonBadgeColors(p.forPerson);
              return (
              <TouchableOpacity
                key={p.id}
                onPress={() => handleOpenEditPlan(p)}
                activeOpacity={0.8}
                style={[
                  styles.upcomingRow,
                  {
                    backgroundColor:
                      themeMode === 'dark'
                        ? 'rgba(20, 20, 29, 0.65)'
                        : 'rgba(255, 255, 255, 0.9)',
                    borderColor: theme.borderGold,
                  },
                ]}
              >
                <View style={styles.upcomingDateBox}>
                  <Text style={[styles.upDateText, { color: theme.gold }]}>
                    {p.date.split('-')[2]}
                  </Text>
                  <Text style={[styles.upMonthText, { color: theme.textMuted }]}>
                    {monthNames[parseInt(p.date.split('-')[1], 10) - 1].slice(0, 3)}
                  </Text>
                </View>

                <View style={styles.upInfo}>
                  <View style={styles.upTitleRow}>
                    <Text
                      style={[styles.upTitle, { color: theme.textMain, flexShrink: 1 }]}
                      numberOfLines={1}
                    >
                      {p.title}
                    </Text>
                    <View
                      style={[
                        styles.personBadge,
                        { backgroundColor: pColors.bg },
                      ]}
                    >
                      <Text style={[styles.personBadgeText, { color: pColors.color }]}>
                        {p.forPerson || 'Both'}
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[styles.upSub, { color: theme.textMuted }]}
                    numberOfLines={1}
                  >
                    {p.category} · {p.time} {p.location ? `· ${p.location}` : ''}
                  </Text>
                </View>

                <LuxuryIcon
                  name="chevron-right"
                  size={16}
                  strokeColor={theme.textMuted}
                />
              </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Error Toast */}
      {errorToast ? (
        <View style={styles.errorToast}>
          <Text style={styles.errorToastText}>{errorToast}</Text>
        </View>
      ) : null}

      {/* Add / Edit Plan Modal */}
      <AddPlanModal
        visible={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingPlan(null);
        }}
        initialDate={selectedDate}
        editingPlan={editingPlan}
        onRequestDelete={handleRequestDeletePlan}
        onError={showErrorToast}
      />

      {/* Custom Web & iOS Delete Confirmation Modal */}
      <Modal
        visible={Boolean(planToDelete)}
        transparent
        animationType="fade"
        onRequestClose={() => setPlanToDelete(null)}
      >
        <View style={styles.confirmOverlay}>
          <View
            style={[
              styles.confirmCard,
              {
                backgroundColor: themeMode === 'dark' ? '#12121A' : '#FFFFFF',
                borderColor: theme.borderGold,
              },
            ]}
          >
            <Text style={[styles.confirmTitle, { color: theme.gold }]}>
              Remove Plan
            </Text>
            <Text style={[styles.confirmMessage, { color: theme.textMain }]}>
              Are you sure you want to remove "{planToDelete?.title}"?
            </Text>
            <View style={styles.confirmActions}>
              <TouchableOpacity
                onPress={() => setPlanToDelete(null)}
                style={[styles.confirmCancelBtn, { borderColor: theme.borderGold }]}
              >
                <Text style={[styles.confirmCancelText, { color: theme.textMuted }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleConfirmDelete}
                style={styles.confirmDeleteBtn}
              >
                <Text style={styles.confirmDeleteText}>Remove</Text>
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
    paddingTop:
      Platform.OS === 'web'
        ? ('env(safe-area-inset-top, 0px)' as any)
        : Platform.OS === 'android'
          ? 30
          : 0,
  },
  scroll: {
    paddingBottom: 110, // above floating tab dock
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
  },
  headerSubtitle: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1.5,
  },
  headerTitle: {
    fontSize: 26,
    fontFamily: 'CormorantGaramond_600SemiBold',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  addBtnText: {
    color: '#050508',
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  gridOuter: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  gridCard: {
    width: '100%',
  },
  gridCardInner: {
    padding: 16,
  },
  monthNavBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  arrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navMonthLabel: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.5,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(217, 185, 120, 0.12)',
  },
  weekdayLabel: {
    width: 38,
    textAlign: 'center',
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  matrix: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingTop: 8,
  },
  dayCell: {
    width: `${100 / 7}%`,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    position: 'relative',
    marginVertical: 1,
  },
  dayCellSelected: {
    shadowColor: '#D9B978',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 3,
  },
  dayText: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  planDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    position: 'absolute',
    bottom: 4,
  },
  plansSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionHeading: {
    fontSize: 18,
    fontFamily: 'CormorantGaramond_600SemiBold',
  },
  planCount: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
  },
  emptyCard: {
    width: '100%',
  },
  emptyInner: {
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyPrompt: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    marginTop: 4,
  },
  emptyCta: {
    marginTop: 8,
    borderWidth: 1,
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: 16,
  },
  emptyCtaText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  planList: {
    gap: 10,
  },
  planCard: {
    width: '100%',
  },
  planCardInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
  },
  planLeft: {
    flex: 1,
    gap: 4,
  },
  planBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catBadge: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  catBadgeText: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
  },
  planTime: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
  },
  planTitle: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    marginTop: 2,
  },
  planLocation: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  planNote: {
    fontSize: 11,
    fontStyle: 'italic',
    fontFamily: 'Inter_400Regular',
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  upcomingFeed: {
    marginTop: 8,
  },
  upcomingList: {
    paddingHorizontal: 20,
    marginTop: 10,
    gap: 8,
  },
  upcomingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  upcomingDateBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.25)',
    backgroundColor: 'rgba(217, 185, 120, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  upDateText: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    lineHeight: 18,
  },
  upMonthText: {
    fontSize: 9,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1,
  },
  upInfo: {
    flex: 1,
  },
  upTitle: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  upSub: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  errorToast: {
    position: 'absolute',
    top: Platform.OS === 'web' ? 20 : 54,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(127, 29, 29, 0.95)',
    borderWidth: 1,
    borderColor: '#FB7185',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    zIndex: 50,
  },
  errorToastText: {
    color: '#FFE4E6',
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    textAlign: 'center',
  },
  confirmOverlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 5, 8, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
  },
  confirmTitle: {
    fontSize: 20,
    fontFamily: 'CormorantGaramond_600SemiBold',
    marginBottom: 8,
  },
  confirmMessage: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    lineHeight: 20,
    marginBottom: 22,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 12,
  },
  confirmCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCancelText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
  },
  confirmDeleteBtn: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FB7185',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDeleteText: {
    color: '#050508',
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  filterBar: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 14,
  },
  filterPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillText: {
    fontSize: 11,
  },
  personBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  personBadgeText: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
  },
  upTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
