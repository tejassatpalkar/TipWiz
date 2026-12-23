import { useState } from 'react';
import type { DailyAdState } from '../types';
import { canShowDailyAdToday, getTodayLocalDate } from '../lib/storage';

interface AndroidNotesViewProps {
  adState: DailyAdState;
  onUpdateAdState: (next: DailyAdState) => void;
}

const ARCH_MAP = [
  {
    web: 'Tip % toggles & mode selector',
    android: 'Jetpack Compose FilterChip + SegmentedButton',
  },
  {
    web: 'Custom 3×4 thumb keypad',
    android: 'LazyVerticalGrid / Row buttons with HapticFeedback',
  },
  {
    web: 'localStorage sessions & stats',
    android: 'Room database (rounds) + DataStore (settings)',
  },
  {
    web: 'Web countdown timer',
    android: 'Coroutine ticker in ViewModel (StateFlow)',
  },
  {
    web: 'Daily Ad date check',
    android: 'AdMob App Open Ad gated by SharedPreferences date',
  },
];

export function AndroidNotesView({
  adState,
  onUpdateAdState,
}: AndroidNotesViewProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const eligibleToday = canShowDailyAdToday(adState);
  const today = getTodayLocalDate();

  const handleToggleEnabled = () => {
    onUpdateAdState({ ...adState, enabled: !adState.enabled });
  };

  const handlePreviewAd = () => {
    if (!eligibleToday) return;
    setPreviewOpen(true);
  };

  const handleDismissPreview = () => {
    setPreviewOpen(false);
    onUpdateAdState({ ...adState, lastShownDate: today });
  };

  const handleResetDate = () => {
    onUpdateAdState({ ...adState, lastShownDate: null });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      {/* Daily Ad Gate Prototype */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
        <h1 className="text-lg font-bold text-neutral-900">
          Once-a-day ad gate
        </h1>
        <p className="mt-1 text-sm text-neutral-600 leading-relaxed">
          Prototype of your planned Google Play monetization logic. It stores
          one local date string so an ad can only show once per calendar day —
          zero tracking, no network calls while playing.
        </p>

        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between gap-4 py-3 border-y border-neutral-100">
            <div>
              <div className="text-sm font-semibold text-neutral-900">
                Enable daily start ad
              </div>
              <div className="text-xs text-neutral-500">
                Off by default in this bare-bones build
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={adState.enabled}
              onClick={handleToggleEnabled}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                adState.enabled
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              {adState.enabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-neutral-500">Today (local)</dt>
              <dd className="mt-0.5 font-mono font-semibold text-neutral-900 tabular-nums">
                {today}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-neutral-500">Last shown</dt>
              <dd className="mt-0.5 font-mono font-semibold text-neutral-900 tabular-nums">
                {adState.lastShownDate ?? 'Never'}
              </dd>
            </div>
          </dl>

          <div className="text-xs text-neutral-600">
            Status:{' '}
            <span className="font-semibold text-neutral-900">
              {eligibleToday
                ? 'Eligible to show once today'
                : 'Already shown today (blocked until tomorrow)'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              disabled={!eligibleToday}
              onClick={handlePreviewAd}
              className="min-h-[44px] px-4 rounded-xl bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 disabled:bg-neutral-200 disabled:text-neutral-500 disabled:cursor-not-allowed cursor-pointer"
            >
              Preview Daily Ad
            </button>
            <button
              type="button"
              onClick={handleResetDate}
              className="min-h-[44px] px-4 rounded-xl border border-neutral-200 bg-white text-sm font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer"
            >
              Reset Date
            </button>
          </div>
        </div>
      </section>

      {/* Android Learning Map */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-bold text-neutral-900">
          Android port guide
        </h2>
        <p className="mt-1 text-sm text-neutral-600 leading-relaxed">
          Each piece of this web prototype maps cleanly to a minimal native
          Kotlin + Jetpack Compose app you can publish on Google Play.
        </p>

        <ul className="mt-5 divide-y divide-neutral-100">
          {ARCH_MAP.map((row) => (
            <li key={row.web} className="py-3 text-sm">
              <div className="text-neutral-500 text-xs">{row.web}</div>
              <div className="mt-0.5 font-medium text-neutral-900">
                {row.android}
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-5 pt-4 border-t border-neutral-100 text-xs text-neutral-500 leading-relaxed">
          Tip: Start with one single screen and a hardcoded 15% tip in Android
          Studio, then add Room persistence and the AdMob SDK last.
        </div>
      </section>

      {/* Manual-only Ad Slot Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Daily ad slot preview"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 border border-neutral-200 text-center">
            <div className="text-xs font-medium text-neutral-500">
              AdMob App Open placeholder
            </div>
            <h3 className="mt-2 text-lg font-bold text-neutral-900">
              Once-a-day ad slot
            </h3>
            <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
              In your Play Store build, Google AdMob renders a real ad here only
              when today&apos;s date differs from the last shown date.
            </p>
            <button
              type="button"
              onClick={handleDismissPreview}
              className="mt-6 w-full min-h-[48px] rounded-xl bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 cursor-pointer"
            >
              Continue to TipWiz
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
