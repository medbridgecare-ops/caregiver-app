import { useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';

export const motion = {
  enter: 320,
  stagger: 70,
  maxStaggered: 8,
  rise: 32,
  tabSlide: 280,
} as const;

let reduced = false;
const listeners = new Set<() => void>();

function set(value: boolean) {
  reduced = value;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  void AccessibilityInfo.isReduceMotionEnabled()?.then(set);
  const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', set);
  return () => {
    listeners.delete(listener);
    sub?.remove();
  };
}

/** True when the phone's "reduce motion" setting is on. */
export const useReducedMotion = () => useSyncExternalStore(subscribe, () => reduced);

/** Screen transition for stacks: slides in from the right (iOS uses its own slide). */
export const useStackAnimation = () =>
  useReducedMotion() ? ('none' as const) : ('slide_from_right' as const);
