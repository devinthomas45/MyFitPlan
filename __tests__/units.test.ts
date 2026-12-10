import { addDays, dateRange, formatClock, startOfWeek } from '@/logic/dates';
import { cmToFeetInches, displayToKg, feetInchesToCm, kgToDisplay, parseNumber } from '@/logic/units';

describe('units', () => {
  it('round-trips lbs <-> kg at display precision', () => {
    for (const lbs of [0, 5, 45, 135, 137.5, 315]) {
      expect(kgToDisplay(displayToKg(lbs, 'lbs'), 'lbs')).toBe(lbs);
    }
    expect(kgToDisplay(20, 'kg')).toBe(20);
  });
  it('converts height', () => {
    expect(cmToFeetInches(feetInchesToCm(5, 10))).toEqual({ feet: 5, inches: 10 });
  });
  it('parses user input', () => {
    expect(parseNumber('12,5')).toBe(12.5);
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
  });
});

describe('dates', () => {
  it('handles month boundaries and weeks starting Monday', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(startOfWeek('2026-12-10')).toBe('2026-12-07'); // Thu -> Mon
    expect(startOfWeek('2026-12-13')).toBe('2026-12-07'); // Sun -> previous Mon
    expect(dateRange('2026-12-30', '2027-01-02')).toHaveLength(4);
  });
  it('formats clocks', () => {
    expect(formatClock(75)).toBe('1:15');
  });
});
