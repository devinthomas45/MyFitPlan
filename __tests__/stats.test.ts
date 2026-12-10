/** Stage 5: chart aggregations. */
import { toDateKey } from '@/logic/dates';
import { caloriesVsGoal, niceCeiling, tidySections, strengthSeries, summarizeCalories, workoutsPerWeek } from '@/logic/stats';

// Local-time ISO strings so week bucketing is time-zone independent.
const at = (y: number, m: number, d: number) => new Date(y, m - 1, d, 18).toISOString();

describe('workoutsPerWeek', () => {
  it('buckets by Monday-start week, oldest first, with empty weeks as 0', () => {
    const weeks = workoutsPerWeek(
      [at(2026, 12, 7), at(2026, 12, 9), at(2026, 12, 10), at(2026, 11, 30), at(2026, 10, 1)],
      3,
      '2026-12-10',
    );
    expect(weeks.map((w) => [w.weekStart, w.count])).toEqual([
      ['2026-11-23', 0],
      ['2026-11-30', 1],
      ['2026-12-07', 3],
    ]);
    expect(weeks[2].label).toBe('12/7');
  });
});

describe('caloriesVsGoal', () => {
  it('skips unlogged days and applies the historical goal', () => {
    const points = caloriesVsGoal(
      { '2026-12-03': 2100, '2026-12-08': 1800, '2026-12-10': 900 },
      [{ effectiveDate: '2026-12-01', goal: 2200 }, { effectiveDate: '2026-12-06', goal: 2000 }],
      1900,
      7,
      '2026-12-10',
    );
    expect(points).toEqual([
      { date: '2026-12-08', total: 1800, goal: 2000 },
      { date: '2026-12-10', total: 900, goal: 1900 },
    ]);
    expect(summarizeCalories(points)).toEqual({ loggedDays: 2, average: 1350, daysWithinGoal: 2 });
  });
});

describe('strength + axis helpers', () => {
  it('converts max weights to display units', () => {
    const s = strengthSeries([{ startedAt: at(2026, 12, 1), maxKg: 20 }], 'lbs');
    expect(s).toEqual([{ date: toDateKey(new Date(at(2026, 12, 1))), value: 44 }]);
  });
  it('rounds axis ceilings to tidy values', () => {
    expect(niceCeiling(2730)).toBe(3000);
    expect(niceCeiling(47)).toBe(50);
    expect(niceCeiling(4)).toBe(4);
    expect(niceCeiling(0)).toBe(1);
  });
  it('picks y-axis sections with tidy steps', () => {
    expect(tidySections(30)).toBe(3);
    expect(tidySections(4000)).toBe(4);
    expect(tidySections(25)).toBe(5);
  });
});
