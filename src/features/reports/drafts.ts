import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ReportSections } from '@/api/careReports';

// Writing not yet saved to the office, kept so a lost signal or a closed app does not lose it.
const PREFIX = 'report-draft:';
const OWNER = 'report-draft-owner';
const key = (shiftId: number) => `${PREFIX}${shiftId}`;

export async function readDraft(shiftId: number): Promise<ReportSections | null> {
  try {
    const raw = await AsyncStorage.getItem(key(shiftId));
    return raw ? (JSON.parse(raw) as ReportSections) : null;
  } catch {
    return null;
  }
}

export const writeDraft = (shiftId: number, sections: ReportSections) =>
  AsyncStorage.setItem(key(shiftId), JSON.stringify(sections)).catch(() => {});

export const removeDraft = (shiftId: number) =>
  AsyncStorage.removeItem(key(shiftId)).catch(() => {});

/**
 * Call at sign-in. Drafts survive an expired session for the same caregiver, and are deleted
 * before a different caregiver can see them.
 */
export async function claimDrafts(caregiverId: number) {
  const owner = String(caregiverId);
  if ((await AsyncStorage.getItem(OWNER)) === owner) return;
  const keys = await AsyncStorage.getAllKeys();
  await Promise.all(
    keys.filter((k) => k.startsWith(PREFIX)).map((k) => AsyncStorage.removeItem(k)),
  );
  await AsyncStorage.setItem(OWNER, owner);
}
