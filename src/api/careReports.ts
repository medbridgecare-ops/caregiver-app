import { api } from './client';

export type CareReportStatus = 'draft' | 'submitted' | 'returned' | 'approved';

export type ReportSections = { activities: string; observations: string; comments: string };

export type CareReport = {
  id: number;
  shift_id: number;
  status: CareReportStatus;
  activities: string | null;
  observations: string | null;
  comments: string | null;
  latest_version: number;
  /** The administrator's comment. Null until the report is returned. */
  decision_comment: string | null;
  decided_at: string | null;
  updated_at: string;
};

const path = (shiftId: number) => `/caregiver/shifts/${shiftId}/care-report`;

/** Null until the first save. */
export const getCareReport = async (shiftId: number, signal?: AbortSignal) =>
  (await api<CareReport | null>(path(shiftId), { signal })).data;

export const saveCareReport = async (shiftId: number, sections: ReportSections) =>
  (await api<CareReport>(path(shiftId), { method: 'PUT', body: sections })).data;

/** Locks what was last saved and sends it for review. */
export const submitCareReport = async (shiftId: number) =>
  (await api<CareReport>(`${path(shiftId)}/submission`, { method: 'POST' })).data;
