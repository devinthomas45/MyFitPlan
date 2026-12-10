/** Helpers for an in-progress (possibly incomplete) profile form. */
import type { Profile } from '@/types/models';

export type ProfileDraft = Partial<Profile>;

/** Returns a full Profile if all required fields are present, else null. */
export function completeProfile(d: ProfileDraft): Profile | null {
  if (!d.goal || !d.trainingDays?.length || !d.sessionMinutes || !d.level || !d.equipment) {
    return null;
  }
  return d as Profile;
}

/** Did any field that affects plan generation change? */
export function trainingFieldsChanged(a: Profile, b: Profile): boolean {
  return (
    a.goal !== b.goal ||
    a.sessionMinutes !== b.sessionMinutes ||
    a.level !== b.level ||
    a.equipment !== b.equipment ||
    [...a.trainingDays].sort().join() !== [...b.trainingDays].sort().join()
  );
}
