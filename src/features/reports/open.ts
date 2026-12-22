import type { Href } from 'expo-router';

/** The name and time are only for the heading, so the caregiver can see which visit it is. */
export const reportHref = (shiftId: number, name: string, when: string): Href => ({
  pathname: '/report/[shiftId]',
  params: { shiftId: String(shiftId), name, when },
});
