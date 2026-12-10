/**
 * Unit conversion. Storage is metric (kg / cm); these helpers convert at the
 * UI boundary based on the user's chosen weight unit.
 */
import type { WeightUnit } from '@/types/models';

export const KG_PER_LB = 0.45359237;
export const CM_PER_INCH = 2.54;

/** Rounds to the nearest `step` and trims float noise (e.g. 0.1 + 0.2). */
export function roundTo(value: number, step: number): number {
  return Math.round(Math.round(value / step) * step * 100) / 100;
}

/** kg -> display unit, rounded to a sensible increment. */
export function kgToDisplay(kg: number, unit: WeightUnit): number {
  return unit === 'kg' ? roundTo(kg, 0.25) : roundTo(kg / KG_PER_LB, 0.5);
}

/** Display unit -> kg (kept at full precision so round-trips are stable). */
export function displayToKg(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : value * KG_PER_LB;
}

export function formatWeight(kg: number, unit: WeightUnit): string {
  return `${kgToDisplay(kg, unit)} ${unit}`;
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const totalIn = Math.round(cm / CM_PER_INCH);
  return { feet: Math.floor(totalIn / 12), inches: totalIn % 12 };
}

export function feetInchesToCm(feet: number, inches: number): number {
  return (feet * 12 + inches) * CM_PER_INCH;
}

/** Parses user-typed numbers ("12", "12.5", "12,5"); returns null if invalid. */
export function parseNumber(text: string): number | null {
  const n = Number(text.replace(',', '.').trim());
  return text.trim() !== '' && Number.isFinite(n) ? n : null;
}
