export interface AttendanceLike { date: number; is_present: boolean; }

/** Consecutive latest sessions missed (newest first until a present), and the date that streak began. */
export function absenceStreak(records: AttendanceLike[]): { streak: number; since: number } {
  const sorted = [...records].sort((a, b) => b.date - a.date);
  let n = 0;
  while (n < sorted.length && !sorted[n].is_present) n++;
  return { streak: n, since: n ? sorted[n - 1].date : 0 };
}
