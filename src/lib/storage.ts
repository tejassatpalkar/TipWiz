import type {
  DailyAdState,
  GameMode,
  GameSettings,
  SessionRecord,
} from '../types';

const SETTINGS_KEY = 'tipzip_settings_v1';
const SESSIONS_KEY = 'tipzip_sessions_v1';
const DAILY_AD_KEY = 'tipzip_daily_ad_v1';
const MAX_STORED_SESSIONS = 200;

export const DEFAULT_SETTINGS: GameSettings = {
  mode: 'estimate',
  challenge: '60s',
  tipPercents: [15, 18, 20],
  soundEnabled: true,
  showHints: true,
};

export function getTodayLocalDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const validPercents = Array.isArray(parsed.tipPercents)
      ? parsed.tipPercents.filter((n) => typeof n === 'number' && n > 0 && n <= 50)
      : DEFAULT_SETTINGS.tipPercents;

    return {
      mode: parsed.mode === 'exact' ? 'exact' : 'estimate',
      challenge:
        parsed.challenge === '30s' ||
        parsed.challenge === '60s' ||
        parsed.challenge === '5q' ||
        parsed.challenge === '10q'
          ? parsed.challenge
          : '60s',
      tipPercents: validPercents.length > 0 ? validPercents : DEFAULT_SETTINGS.tipPercents,
      soundEnabled: parsed.soundEnabled ?? true,
      showHints: parsed.showHints ?? true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota issues on restricted browsers
  }
}

export function loadSessions(): SessionRecord[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SessionRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveSession(record: SessionRecord): SessionRecord[] {
  const existing = loadSessions();
  const updated = [record, ...existing].slice(0, MAX_STORED_SESSIONS);
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));
  } catch {
    // Keep going in memory even if localStorage is full
  }
  return updated;
}

export function clearAllSessions(): void {
  try {
    localStorage.removeItem(SESSIONS_KEY);
  } catch {
    // Ignore
  }
}

export function loadDailyAdState(): DailyAdState {
  try {
    const raw = localStorage.getItem(DAILY_AD_KEY);
    if (!raw) return { enabled: false, lastShownDate: null };
    const parsed = JSON.parse(raw) as Partial<DailyAdState>;
    return {
      enabled: Boolean(parsed.enabled),
      lastShownDate: typeof parsed.lastShownDate === 'string' ? parsed.lastShownDate : null,
    };
  } catch {
    return { enabled: false, lastShownDate: null };
  }
}

export function saveDailyAdState(state: DailyAdState): void {
  try {
    localStorage.setItem(DAILY_AD_KEY, JSON.stringify(state));
  } catch {
    // Ignore
  }
}

export function canShowDailyAdToday(state: DailyAdState): boolean {
  return state.lastShownDate !== getTodayLocalDate();
}

export interface BackupPayload {
  app: 'TipWiz';
  version: 1;
  exportedAt: string;
  settings: GameSettings;
  sessions: SessionRecord[];
}

export function exportBackupJson(): string {
  const payload: BackupPayload = {
    app: 'TipWiz',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: loadSettings(),
    sessions: loadSessions(),
  };
  return JSON.stringify(payload, null, 2);
}

export function importBackupJson(raw: string): {
  ok: boolean;
  error?: string;
  sessions?: SessionRecord[];
  settings?: GameSettings;
} {
  try {
    const parsed = JSON.parse(raw) as Partial<BackupPayload>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid backup file format.' };
    }
    if (!Array.isArray(parsed.sessions)) {
      return { ok: false, error: 'Backup file is missing session history.' };
    }

    const validSessions = parsed.sessions.filter(
      (s): s is SessionRecord =>
        Boolean(s) &&
        typeof s === 'object' &&
        typeof s.id === 'string' &&
        typeof s.timestamp === 'number' &&
        (s.mode === 'estimate' || s.mode === 'exact') &&
        typeof s.score === 'number' &&
        typeof s.questionsAnswered === 'number'
    );

    const capped = validSessions.slice(0, MAX_STORED_SESSIONS);
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(capped));

    let nextSettings: GameSettings | undefined;
    if (parsed.settings && typeof parsed.settings === 'object') {
      saveSettings({
        mode: parsed.settings.mode === 'exact' ? 'exact' : 'estimate',
        challenge:
          parsed.settings.challenge === '30s' ||
          parsed.settings.challenge === '60s' ||
          parsed.settings.challenge === '5q' ||
          parsed.settings.challenge === '10q'
            ? parsed.settings.challenge
            : '60s',
        tipPercents:
          Array.isArray(parsed.settings.tipPercents) &&
          parsed.settings.tipPercents.length > 0
            ? parsed.settings.tipPercents.filter(
                (n) => typeof n === 'number' && n > 0 && n <= 50
              )
            : DEFAULT_SETTINGS.tipPercents,
        soundEnabled: parsed.settings.soundEnabled ?? true,
        showHints: parsed.settings.showHints ?? true,
      });
      nextSettings = loadSettings();
    }

    return { ok: true, sessions: capped, settings: nextSettings };
  } catch {
    return { ok: false, error: 'Could not read backup JSON file.' };
  }
}

export interface ProgressStats {
  totalGames: number;
  totalQuestions: number;
  bestScore: number;
  avgTimeSeconds: number;
  avgErrorPercent: number;
  streakDays: number;
  bestByMode: Record<GameMode, number>;
}

function dateKeyFromTimestamp(ts: number): string {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeStats(sessions: SessionRecord[]): ProgressStats {
  if (sessions.length === 0) {
    return {
      totalGames: 0,
      totalQuestions: 0,
      bestScore: 0,
      avgTimeSeconds: 0,
      avgErrorPercent: 0,
      streakDays: 0,
      bestByMode: { estimate: 0, exact: 0 },
    };
  }

  let totalQuestions = 0;
  let weightedTime = 0;
  let weightedError = 0;
  let bestScore = 0;
  let bestEstimate = 0;
  let bestExact = 0;

  const uniqueDays = new Set<string>();

  for (const s of sessions) {
    totalQuestions += s.questionsAnswered;
    weightedTime += s.avgTimeSeconds * s.questionsAnswered;
    weightedError += s.avgErrorPercent * s.questionsAnswered;
    if (s.score > bestScore) bestScore = s.score;
    if (s.mode === 'estimate' && s.score > bestEstimate) bestEstimate = s.score;
    if (s.mode === 'exact' && s.score > bestExact) bestExact = s.score;
    uniqueDays.add(dateKeyFromTimestamp(s.timestamp));
  }

  // Compute consecutive local-day streak ending today or yesterday
  let streakDays = 0;
  const cursor = new Date();
  const todayKey = dateKeyFromTimestamp(cursor.getTime());
  if (!uniqueDays.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (uniqueDays.has(dateKeyFromTimestamp(cursor.getTime()))) {
    streakDays++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    totalGames: sessions.length,
    totalQuestions,
    bestScore,
    avgTimeSeconds:
      totalQuestions > 0 ? Math.round((weightedTime / totalQuestions) * 100) / 100 : 0,
    avgErrorPercent:
      totalQuestions > 0 ? Math.round((weightedError / totalQuestions) * 10) / 10 : 0,
    streakDays,
    bestByMode: {
      estimate: bestEstimate,
      exact: bestExact,
    },
  };
}
