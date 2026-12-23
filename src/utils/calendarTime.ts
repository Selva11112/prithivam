import { PlanItem, PlanPerson } from '../types';

/**
 * Normalizes 12-hour ("8:00 pm", "08:00 PM") or 24-hour ("20:00", "08:00")
 * time strings into minutes since midnight (0..1439). Returns null if unparseable.
 */
export function normalizeTimeToMinutes(timeStr: string): number | null {
  if (!timeStr) return null;
  const cleaned = timeStr.trim().toLowerCase();

  // Match HH:MM (optional AM/PM) or H (AM/PM)
  const match = cleaned.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const minutes = match[2] ? parseInt(match[2], 10) : 0;
  const meridiem = match[3]?.toLowerCase();

  if (isNaN(hours) || isNaN(minutes) || minutes < 0 || minutes > 59) {
    return null;
  }

  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    if (meridiem === 'pm' && hours !== 12) hours += 12;
    if (meridiem === 'am' && hours === 12) hours = 0;
  } else {
    if (hours < 0 || hours > 23) return null;
  }

  return hours * 60 + minutes;
}

export function doPlanPersonsConflict(
  personA: PlanPerson = 'Both',
  personB: PlanPerson = 'Both'
): boolean {
  if (personA === 'Both' || personB === 'Both') return true;
  return personA === personB;
}

export function findPlanConflict(
  plans: PlanItem[],
  candidate: { date: string; time: string; forPerson?: PlanPerson },
  excludeId?: string
): PlanItem | null {
  const candidateDate = candidate.date.trim();
  const candidateMinutes = normalizeTimeToMinutes(candidate.time);
  const candidatePerson: PlanPerson = candidate.forPerson || 'Both';

  for (const plan of plans) {
    if (excludeId && plan.id === excludeId) continue;
    if (plan.date !== candidateDate) continue;

    const existingMinutes = normalizeTimeToMinutes(plan.time);
    const sameTime =
      candidateMinutes !== null && existingMinutes !== null
        ? candidateMinutes === existingMinutes
        : plan.time.trim().toLowerCase() === candidate.time.trim().toLowerCase();

    if (!sameTime) continue;

    const existingPerson: PlanPerson = plan.forPerson || 'Both';
    if (doPlanPersonsConflict(candidatePerson, existingPerson)) {
      return plan;
    }
  }

  return null;
}
