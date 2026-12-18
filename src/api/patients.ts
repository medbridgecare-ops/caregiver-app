import { api } from './client';

export type AssignedPatient = {
  id: number;
  full_legal_name: string;
  preferred_name: string | null;
  date_of_birth: string;
  gender: string | null;
  phone: string | null;
};

export type AllergyCategory = 'medication' | 'food' | 'environmental';
export type SupportLevel = 'self_administers' | 'needs_reminders' | 'needs_assistance';

export type PatientAllergy = {
  id: number;
  substance: string;
  category: AllergyCategory;
  reaction: string | null;
};

export type PatientMedication = {
  id: number;
  name: string;
  dosage: string;
  frequency: string;
  route: string;
  support_level: SupportLevel;
};

export type Activity =
  | 'bathing'
  | 'dressing'
  | 'toileting'
  | 'transferring'
  | 'continence'
  | 'feeding'
  | 'telephone'
  | 'shopping'
  | 'food_preparation'
  | 'housekeeping'
  | 'laundry'
  | 'transport'
  | 'medication'
  | 'finances';
export type AssistanceLevel =
  'independent' | 'needs_prompting' | 'partial_assistance' | 'total_care';

export type PatientAssessment = {
  id: number;
  assessed_on: string;
  activities: Partial<Record<Activity, AssistanceLevel>>;
  mobility_aids: string | null;
  falls_past_six_months: number | null;
  weight_bearing_status: string | null;
  dietary_restrictions: string | null;
  cognitive_status: string | null;
  behavioural_status: string | null;
  sensory_impairments: string | null;
};

export type PatientCard = AssignedPatient & {
  allergies: PatientAllergy[];
  medications: PatientMedication[];
  /** The newest only. */
  assessment: PatientAssessment | null;
};

export type PageMeta = { current_page: number; last_page: number; per_page: number; total: number };

export async function listPatients(page: number, search: string, signal?: AbortSignal) {
  const res = await api<AssignedPatient[]>('/caregiver/patients', {
    query: { page, per_page: 20, search: search.trim() || undefined },
    signal,
  });
  return { patients: res.data, meta: res.meta as unknown as PageMeta };
}

export const getPatient = async (id: number, signal?: AbortSignal) =>
  (await api<PatientCard>(`/caregiver/patients/${id}`, { signal })).data;
