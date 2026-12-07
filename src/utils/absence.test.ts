import { absenceStreak } from './absence';

const r = (day: number, p: boolean) => ({ date: day * 86400000, is_present: p });

test('no records means no streak', () => {
  expect(absenceStreak([])).toEqual({ streak: 0, since: 0 });
});
test('latest present means no streak even if earlier absences', () => {
  expect(absenceStreak([r(1, false), r(2, false), r(3, true)]).streak).toBe(0);
});
test('counts consecutive latest absences regardless of input order', () => {
  const out = absenceStreak([r(3, false), r(1, true), r(5, false), r(4, false), r(2, true)]);
  expect(out.streak).toBe(3);
  expect(out.since).toBe(3 * 86400000);   // absence run started on day 3
});
test('a present day in the middle ends the run', () => {
  expect(absenceStreak([r(5, false), r(4, true), r(3, false)]).streak).toBe(1);
});
test('all absent counts every record', () => {
  expect(absenceStreak([r(1, false), r(2, false)])).toEqual({ streak: 2, since: 86400000 });
});
