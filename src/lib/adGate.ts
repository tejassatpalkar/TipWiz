import { Capacitor } from '@capacitor/core';
import type { DailyAdState } from '../types';
import {
  canShowDailyAdToday,
  getTodayLocalDate,
  loadDailyAdState,
  saveDailyAdState,
} from './storage';

/**
 * Platform-aware once-a-day ad gate.
 *
 * Web / PWA: enforces the calendar-day check cleanly with zero network calls.
 * Native iOS / Android (Capacitor): wire @capacitor-community/admob inside
 * `showNativeAppOpenAd()` using your own AdMob App IDs and UMP/ATT consent
 * prompts before calling `markDailyAdShown()`.
 */
export function isDailyAdEligible(state?: DailyAdState): boolean {
  const current = state ?? loadDailyAdState();
  return current.enabled && canShowDailyAdToday(current);
}

export function markDailyAdShown(): DailyAdState {
  const current = loadDailyAdState();
  const next: DailyAdState = {
    ...current,
    lastShownDate: getTodayLocalDate(),
  };
  saveDailyAdState(next);
  return next;
}

export function getAdPlatformNote(): string {
  if (Capacitor.isNativePlatform()) {
    return Capacitor.getPlatform() === 'ios'
      ? 'Ready for AdMob iOS SDK + App Tracking Transparency prompt.'
      : 'Ready for AdMob Android SDK + UMP consent prompt.';
  }
  return 'Active locally via date gate. Plug in @capacitor-community/admob after exporting to Xcode / Android Studio.';
}
