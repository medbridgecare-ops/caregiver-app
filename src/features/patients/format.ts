import type {
  Activity,
  AllergyCategory,
  AssignedPatient,
  AssistanceLevel,
  SupportLevel,
} from '@/api/patients';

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

export const levelLabel: Record<AssistanceLevel, string> = {
  independent: 'Independent',
  needs_prompting: 'Needs prompting',
  partial_assistance: 'Needs some help',
  total_care: 'Needs full care',
};

/** Display order: personal care first, then household and admin tasks. */
export const activityLabel: Record<Activity, string> = {
  bathing: 'Bathing',
  dressing: 'Dressing',
  toileting: 'Toileting',
  transferring: 'Moving between bed or chair',
  continence: 'Continence',
  feeding: 'Eating',
  medication: 'Managing medication',
  food_preparation: 'Preparing food',
  housekeeping: 'Housekeeping',
  laundry: 'Laundry',
  shopping: 'Shopping',
  transport: 'Getting around outside',
  telephone: 'Using the telephone',
  finances: 'Managing money',
};
