import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { DailyAdState } from '../types';
import { canShowDailyAdToday, getTodayLocalDate } from '../lib/storage';
import { getAdPlatformNote } from '../lib/adGate';
import { getPlatformLabel } from '../lib/pwa';
import { PWAInstallButton } from './PWAInstallButton';

interface AndroidNotesViewProps {
  adState: DailyAdState;
  onUpdateAdState: (next: DailyAdState) => void;
}

const RELEASE_CHECKLIST = [
  {
    item: 'Offline-first PWA & service worker',
    detail: 'vite-plugin-pwa precaches app shell and fonts for airplane-mode use.',
  },
  {
    item: 'iOS & Android icon pack',
    detail: '1024px store icon, 180px Apple Touch icon, 192px/512px & maskable PNGs.',
  },
  {
    item: 'Safe-area & touch polish',
    detail: 'Notch/home-bar insets, 44px+ hit targets, zero overscroll bounce.',
  },
  {
    item: 'Capacitor wrapper configured',
    detail: 'capacitor.config.ts ready for Android Studio and Xcode builds.',
  },
  {
    item: 'Privacy policy & local backups',
    detail: 'Zero backend data collection; JSON export/import built into Progress.',
  },
];

export function AndroidNotesView({
  adState,
  onUpdateAdState,
}: AndroidNotesViewProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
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
    <div className="space-y-6">
      {/* Install & App Identity Card */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src="/pwa-192x192.png"
              alt="TipWiz app icon"
              width={60}
              height={60}
              referrerPolicy="no-referrer"
              className="w-[60px] h-[60px] rounded-2xl border border-neutral-200 shrink-0 object-cover bg-[#0B706A]"
            />
            <div>
              <h1 className="text-xl font-bold text-neutral-900">TipWiz</h1>
              <p className="text-xs text-neutral-500">
                com.tipwiz.app · {getPlatformLabel()} · Offline-first
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="min-h-[46px] px-4 rounded-xl border border-neutral-200 bg-white text-sm font-medium text-neutral-800 hover:bg-neutral-50 inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 text-teal-700" />
              Privacy Policy
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        {/* Daily Ad Gate Prototype */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-bold text-neutral-900">
            Once-a-day ad gate
          </h2>
          <p className="mt-1 text-sm text-neutral-600 leading-relaxed">
            {getAdPlatformNote()}
          </p>

          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between gap-4 py-3 border-y border-neutral-100">
              <div>
                <div className="text-sm font-semibold text-neutral-900">
                  Enable daily start ad
                </div>
                <div className="text-xs text-neutral-500">
                  Off by default while testing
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

        {/* Cross-platform Release Checklist */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-bold text-neutral-900">
            Store readiness
          </h2>
          <p className="mt-1 text-sm text-neutral-600 leading-relaxed">
            Built to ship to both Google Play and the Apple App Store from one
            codebase. See <span className="font-mono text-xs">STORE_RELEASE.md</span>{' '}
            for exact build commands.
          </p>

          <ul className="mt-5 divide-y divide-neutral-100">
            {RELEASE_CHECKLIST.map((row) => (
              <li key={row.item} className="py-3 text-sm">
                <div className="font-medium text-neutral-900">{row.item}</div>
                <div className="mt-0.5 text-neutral-500 text-xs">
                  {row.detail}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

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
              In your App Store and Google Play builds, Google AdMob renders a
              real ad here only when today&apos;s date differs from the last
              shown date.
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

      {/* Privacy Policy Modal */}
      {privacyOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="TipWiz Privacy Policy"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 border border-neutral-200 max-h-[85dvh] overflow-y-auto">
            <h3 className="text-lg font-bold text-neutral-900">
              Privacy Policy
            </h3>
            <div className="mt-3 space-y-3 text-sm text-neutral-600 leading-relaxed">
              <p>
                TipWiz does not require an account, does not collect personal
                information, and does not send your scores or preferences to any
                server.
              </p>
              <p>
                All game settings, practice history, streaks, and your daily ad
                date check are stored strictly locally on your device. You can
                export or delete this data anytime from the Progress tab.
              </p>
              <p>
                If optional advertising (Google AdMob) is enabled in a store
                release, Google may process device identifiers in accordance
                with its privacy policy and platform consent prompts (Apple ATT
                on iOS and UMP consent on Android).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPrivacyOpen(false)}
              className="mt-6 w-full min-h-[48px] rounded-xl bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
