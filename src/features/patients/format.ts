import type { AllergyCategory, AssignedPatient, SupportLevel } from '@/api/patients';

/** What the caregiver calls the patient: the preferred name when there is one. */
export const displayName = (p: Pick<AssignedPatient, 'full_legal_name' | 'preferred_name'>) =>
  p.preferred_name?.trim() || p.full_legal_name;

export function ageFrom(dateOfBirth: string, now = new Date()): number {
  const [y, m, d] = dateOfBirth.split('-').map(Number);
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age -= 1;
  return age;
}

export const supportLabel: Record<SupportLevel, string> = {
  self_administers: 'Takes their own medication',
  needs_reminders: 'Needs reminders',
  needs_assistance: 'Needs help to take it',
};

export const allergyCategoryLabel: Record<AllergyCategory, string> = {
  medication: 'Medication',
  food: 'Food',
  environmental: 'Environmental',
};
