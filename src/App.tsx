/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { BarChart3, Calculator, Smartphone } from 'lucide-react';
import type {
  AppTab,
  DailyAdState,
  GameSettings,
  PlayStage,
  SessionRecord,
} from './types';
import {
  clearAllSessions,
  loadDailyAdState,
  loadSessions,
  loadSettings,
  saveDailyAdState,
  saveSession,
  saveSettings,
} from './lib/storage';
import { PlayView } from './components/PlayView';
import { ProgressView } from './components/ProgressView';
import { AndroidNotesView } from './components/AndroidNotesView';
import { PWAInstallButton } from './components/PWAInstallButton';

export default function App() {
  const [tab, setTab] = useState<AppTab>('play');
  const [playStage, setPlayStage] = useState<PlayStage>('setup');
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [sessions, setSessions] = useState<SessionRecord[]>(() =>
    loadSessions()
  );
  const [adState, setAdState] = useState<DailyAdState>(() => loadDailyAdState());

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleSessionComplete = (record: SessionRecord) => {
    const updated = saveSession(record);
    setSessions(updated);
  };

  const handleClearHistory = () => {
    clearAllSessions();
    setSessions([]);
  };

  const handleImportBackup = (
    restoredSessions: SessionRecord[],
    restoredSettings?: GameSettings
  ) => {
    setSessions(restoredSessions);
    if (restoredSettings) {
      setSettings(restoredSettings);
    }
  };

  const handleUpdateAdState = (next: DailyAdState) => {
    setAdState(next);
    saveDailyAdState(next);
  };

  const handleStartPractice = () => {
    setTab('play');
    setPlayStage('setup');
  };

  const navItems: { id: AppTab; label: string; icon: typeof Calculator }[] = [
    { id: 'play', label: 'Play', icon: Calculator },
    { id: 'progress', label: 'Progress', icon: BarChart3 },
    { id: 'android', label: 'Store', icon: Smartphone },
  ];

  const isPlaying = tab === 'play' && playStage === 'playing';

  return (
    <div className="min-h-dvh flex flex-col bg-[#F7F8FA] text-neutral-900">
      {/* Compact top navigation bar with iOS notch safe-area support */}
      <header className="sticky top-0 z-30 safe-top bg-white/95 backdrop-blur-sm border-b border-neutral-200">
        <div className="max-w-5xl mx-auto h-[52px] md:h-16 px-4 sm:px-6 safe-x flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={handleStartPractice}
            className="text-lg font-bold tracking-tight text-neutral-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            TipWiz
          </button>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Primary navigation"
          >
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    if (item.id === 'play' && playStage === 'summary') {
                      setPlayStage('setup');
                    }
                  }}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-teal-700 text-neutral-900'
                      : 'border-transparent text-neutral-500 hover:text-neutral-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <div className="md:hidden">
              {!isPlaying && <PWAInstallButton variant="compact" />}
            </div>
            <button
              type="button"
              onClick={() => {
                setTab('play');
                setPlayStage('setup');
              }}
              className="hidden md:inline-flex items-center justify-center min-h-[38px] px-4 rounded-lg bg-neutral-900 text-white text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? 'Setup' : 'New Round'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 safe-x py-5 sm:py-8 ${
          isPlaying ? 'pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]' : 'pb-[calc(5rem+env(safe-area-inset-bottom,0px))] md:pb-10'
        }`}
      >
        {tab === 'play' && (
          <PlayView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            stage={playStage}
            onStageChange={setPlayStage}
            onSessionComplete={handleSessionComplete}
            recentSessions={sessions}
            onViewProgress={() => setTab('progress')}
          />
        )}

        {tab === 'progress' && (
          <ProgressView
            sessions={sessions}
            onClearHistory={handleClearHistory}
            onImportBackup={handleImportBackup}
            onStartPractice={handleStartPractice}
          />
        )}

        {tab === 'android' && (
          <AndroidNotesView
            adState={adState}
            onUpdateAdState={handleUpdateAdState}
          />
        )}
      </main>

      {/* Mobile bottom tab navigation with iOS home-indicator safe area */}
      {!isPlaying && (
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-sm border-t border-neutral-200 safe-bottom"
          aria-label="Mobile navigation"
        >
          <div className="h-14 grid grid-cols-3 safe-x">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    if (item.id === 'play' && playStage === 'summary') {
                      setPlayStage('setup');
                    }
                  }}
                  className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
                    active ? 'text-teal-700' : 'text-neutral-500'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.8} />
                  <span className="leading-none">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
