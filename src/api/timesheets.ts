import { api } from './client';

export type TimesheetVisit = {
  shift_id: number;
  /** Null once the caregiver is no longer assigned to the patient. */
  patient: { id: number; full_legal_name: string; preferred_name: string | null } | null;
  scheduled_starts_at: string;
  scheduled_ends_at: string;
  clocked_in_at: string | null;
  clocked_out_at: string | null;
  scheduled_minutes: number;
  worked_minutes: number;
};

export type Timesheet = {
  week_starts_on: string;
  week_ends_on: string;
  status: 'open' | 'reviewed' | 'approved';
  scheduled_minutes: number;
  worked_minutes: number;
  visits: TimesheetVisit[];
};

/** `week` is any date in it, as YYYY-MM-DD. */
export const getTimesheet = async (week: string, signal?: AbortSignal) =>
  (await api<Timesheet>(`/caregiver/timesheets/${week}`, { signal })).data;
