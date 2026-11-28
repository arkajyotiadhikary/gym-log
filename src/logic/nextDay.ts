import type { DayId, DayRef } from './types';

/**
 * days: every day of the active program, hidden ones included, in any order.
 * lastFinishedDayId: the day of the most recent finished session whose day belongs to the active
 * program, or null when there is none.
 * Returns the first visible day after lastFinishedDayId by position, wrapping around.
 * Returns the first visible day when lastFinishedDayId is null or not in `days`.
 * Returns null when there is no visible day.
 */
export function nextDay(days: readonly DayRef[], lastFinishedDayId: DayId | null): DayId | null {
  const visible = days.filter((d) => !d.archived).sort((a, b) => a.position - b.position);
  const first = visible[0];
  if (first === undefined) return null;
  const last = days.find((d) => d.id === lastFinishedDayId);
  if (last === undefined) return first.id;
  const after = visible.find((d) => d.position > last.position);
  return (after ?? first).id;
}
