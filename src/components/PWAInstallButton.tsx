import { useState } from 'react';
import { Download, Share } from 'lucide-react';
import { usePWAInstall } from '../lib/pwa';

interface PWAInstallButtonProps {
  variant?: 'default' | 'compact';
}

export function PWAInstallButton({
  variant = 'default',
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className={
          variant === 'compact'
            ? 'min-h-[38px] px-3 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-neutral-800 hover:bg-neutral-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer'
            : 'min-h-[46px] px-4 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer'
        }
      >
        <Download className="w-4 h-4" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'compact'
              ? 'min-h-[38px] px-3 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-neutral-800 hover:bg-neutral-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer'
              : 'min-h-[46px] px-4 rounded-xl border border-neutral-200 bg-white text-sm font-semibold text-neutral-900 hover:bg-neutral-50 inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer'
          }
        >
          <Share className="w-4 h-4" />
          Add to iPhone Home
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Add TipWiz to iPhone Home Screen"
          >
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 border border-neutral-200">
              <h3 className="text-lg font-bold text-neutral-900">
                Add TipWiz to Home Screen
              </h3>
              <ol className="mt-3 space-y-2 text-sm text-neutral-600 list-decimal list-inside leading-relaxed">
                <li>
                  Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and select <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong>Add</strong> to launch TipWiz full-screen and
                  offline.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[46px] rounded-xl bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
