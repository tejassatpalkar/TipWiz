import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AVAILABLE_TIP_PERCENTS,
  CHALLENGE_OPTIONS,
  type AnswerGrade,
  type ChallengeType,
  type GameMode,
  type GameSettings,
  type PlayStage,
  type QuestionResult,
  type SessionRecord,
  type TipQuestion,
} from '../types';
import {
  formatMoney,
  generateQuestion,
  roundMoney,
  scoreAnswer,
} from '../lib/gameMath';
import { playGradeFeedback, playKeyTap, playSessionComplete } from '../lib/sound';
import { triggerHaptic } from '../lib/pwa';
import { NumericKeypad } from './NumericKeypad';

interface PlayViewProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  stage: PlayStage;
  onStageChange: (stage: PlayStage) => void;
  onSessionComplete: (record: SessionRecord) => void;
  recentSessions: SessionRecord[];
  onViewProgress: () => void;
}

function gradeStyles(grade: AnswerGrade): { text: string; bg: string } {
  switch (grade) {
    case 'spot_on':
      return { text: 'text-teal-800', bg: 'bg-teal-50 border-teal-200' };
    case 'close':
      return { text: 'text-emerald-800', bg: 'bg-emerald-50 border-emerald-200' };
    case 'good':
      return { text: 'text-amber-800', bg: 'bg-amber-50 border-amber-200' };
    case 'rough':
      return { text: 'text-orange-800', bg: 'bg-orange-50 border-orange-200' };
    case 'miss':
    default:
      return { text: 'text-rose-800', bg: 'bg-rose-50 border-rose-200' };
  }
}

export function PlayView({
  settings,
  onUpdateSettings,
  stage,
  onStageChange,
  onSessionComplete,
  recentSessions,
  onViewProgress,
}: PlayViewProps) {
  const challengeMeta =
    CHALLENGE_OPTIONS.find((c) => c.id === settings.challenge) ??
    CHALLENGE_OPTIONS[1];

  const [question, setQuestion] = useState<TipQuestion | null>(null);
  const [input, setInput] = useState('');
  const [results, setResults] = useState<QuestionResult[]>([]);
  const [feedback, setFeedback] = useState<QuestionResult | null>(null);
  const [timeLeftMs, setTimeLeftMs] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [lastSession, setLastSession] = useState<SessionRecord | null>(null);

  const questionStartRef = useRef<number>(0);
  const resultsRef = useRef<QuestionResult[]>([]);
  const finishCalledRef = useRef(false);

  const finalizeSession = useCallback(
    (finalResults: QuestionResult[]) => {
      if (finishCalledRef.current) return;
      finishCalledRef.current = true;

      if (finalResults.length === 0) {
        onStageChange('setup');
        return;
      }

      const count = finalResults.length;
      const totalScore = finalResults.reduce((acc, r) => acc + r.totalPoints, 0);
      const avgTime =
        Math.round(
          (finalResults.reduce((acc, r) => acc + r.timeSeconds, 0) / count) * 100
        ) / 100;
      const avgErrorPct =
        Math.round(
          (finalResults.reduce((acc, r) => acc + r.errorPercent, 0) / count) * 10
        ) / 10;
      const avgDollarError = roundMoney(
        finalResults.reduce((acc, r) => acc + r.diffDollars, 0) / count
      );
      const spotOnCount = finalResults.filter(
        (r) => r.grade === 'spot_on'
      ).length;

      const record: SessionRecord = {
        id: `${Date.now()}`,
        timestamp: Date.now(),
        mode: settings.mode,
        challenge: settings.challenge,
        tipPercents: [...settings.tipPercents].sort((a, b) => a - b),
        score: totalScore,
        questionsAnswered: count,
        avgTimeSeconds: avgTime,
        avgErrorPercent: avgErrorPct,
        avgDollarError,
        spotOnCount,
        results: finalResults,
      };

      playSessionComplete(settings.soundEnabled);
      setLastSession(record);
      onSessionComplete(record);
      onStageChange('summary');
    },
    [onSessionComplete, onStageChange, settings]
  );

  const startRound = useCallback(() => {
    const first = generateQuestion(settings.tipPercents, settings.mode);
    finishCalledRef.current = false;
    resultsRef.current = [];
    setResults([]);
    setFeedback(null);
    setInput('');
    setQuestion(first);
    setElapsedSec(0);
    setTimeLeftMs(
      challengeMeta.durationSec ? challengeMeta.durationSec * 1000 : 0
    );
    questionStartRef.current = performance.now();
    onStageChange('playing');
  }, [challengeMeta.durationSec, onStageChange, settings.mode, settings.tipPercents]);

  // Countdown & elapsed timer — pauses cleanly while viewing answer feedback
  useEffect(() => {
    if (stage !== 'playing' || feedback !== null) return;

    const tickMs = 100;
    let lastTick = performance.now();

    const id = window.setInterval(() => {
      const now = performance.now();
      const delta = now - lastTick;
      lastTick = now;

      setElapsedSec((now - questionStartRef.current) / 1000);

      if (challengeMeta.durationSec) {
        setTimeLeftMs((prev) => Math.max(0, prev - delta));
      }
    }, tickMs);

    return () => window.clearInterval(id);
  }, [challengeMeta.durationSec, feedback, stage]);

  useEffect(() => {
    if (
      stage === 'playing' &&
      challengeMeta.durationSec &&
      timeLeftMs <= 0 &&
      feedback === null &&
      !finishCalledRef.current
    ) {
      finalizeSession(resultsRef.current);
    }
  }, [challengeMeta.durationSec, feedback, finalizeSession, stage, timeLeftMs]);

  const handleDigit = useCallback(
    (char: string) => {
      if (stage !== 'playing' || feedback !== null) return;
      playKeyTap(settings.soundEnabled);
      triggerHaptic(6);
      setInput((prev) => {
        if (char === '.') {
          if (prev.includes('.')) return prev;
          return prev === '' ? '0.' : `${prev}.`;
        }
        // Prevent excessive digits or more than 2 decimal places
        if (prev.includes('.')) {
          const [, dec] = prev.split('.');
          if (dec && dec.length >= 2) return prev;
        }
        if (prev === '0') return char;
        if (prev.length >= 7) return prev;
        return `${prev}${char}`;
      });
    },
    [feedback, settings.soundEnabled, stage]
  );

  const handleBackspace = useCallback(() => {
    if (stage !== 'playing' || feedback !== null) return;
    playKeyTap(settings.soundEnabled);
    triggerHaptic(6);
    setInput((prev) => prev.slice(0, -1));
  }, [feedback, settings.soundEnabled, stage]);

  const handleClear = useCallback(() => {
    if (stage !== 'playing' || feedback !== null) return;
    playKeyTap(settings.soundEnabled);
    triggerHaptic(10);
    setInput('');
  }, [feedback, settings.soundEnabled, stage]);

  const handleSubmit = useCallback(() => {
    if (stage !== 'playing' || !question || feedback !== null) return;
    if (input.trim() === '' || input === '.') return;

    const guessVal = parseFloat(input);
    if (Number.isNaN(guessVal)) return;

    const timeSec = (performance.now() - questionStartRef.current) / 1000;
    const res = scoreAnswer(question, guessVal, timeSec, settings.mode);

    const updated = [...resultsRef.current, res];
    resultsRef.current = updated;
    setResults(updated);
    setFeedback(res);
    playGradeFeedback(settings.soundEnabled, res.grade);
  }, [feedback, input, question, settings.mode, settings.soundEnabled, stage]);

  const handleNext = useCallback(() => {
    if (stage !== 'playing' || !feedback) return;

    if (
      challengeMeta.questionCount &&
      resultsRef.current.length >= challengeMeta.questionCount
    ) {
      finalizeSession(resultsRef.current);
      return;
    }

    const nextQ = generateQuestion(
      settings.tipPercents,
      settings.mode,
      question?.bill
    );
    setQuestion(nextQ);
    setInput('');
    setFeedback(null);
    setElapsedSec(0);
    questionStartRef.current = performance.now();
  }, [
    challengeMeta.questionCount,
    feedback,
    finalizeSession,
    question?.bill,
    settings.mode,
    settings.tipPercents,
    stage,
  ]);

  // Full physical keyboard support for fast desktop practice
  useEffect(() => {
    if (stage !== 'playing') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        handleDigit('.');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (feedback) {
          handleNext();
        } else {
          handleSubmit();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    feedback,
    handleBackspace,
    handleClear,
    handleDigit,
    handleNext,
    handleSubmit,
    stage,
  ]);

  const toggleTipPercent = (pct: number) => {
    const exists = settings.tipPercents.includes(pct);
    let next: number[];
    if (exists) {
      // Keep at least one percentage selected
      if (settings.tipPercents.length === 1) return;
      next = settings.tipPercents.filter((p) => p !== pct);
    } else {
      next = [...settings.tipPercents, pct].sort((a, b) => a - b);
    }
    onUpdateSettings({ ...settings, tipPercents: next });
  };

  const setMode = (mode: GameMode) => {
    onUpdateSettings({ ...settings, mode });
  };

  const setChallenge = (challenge: ChallengeType) => {
    onUpdateSettings({ ...settings, challenge });
  };

  // --- SETUP STAGE ---
  if (stage === 'setup') {
    const runningBest = recentSessions.reduce(
      (max, s) => (s.mode === settings.mode && s.score > max ? s.score : max),
      0
    );

    return (
      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr] lg:items-start">
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
              Practice quick tips
            </h1>
            <p className="mt-1 text-sm text-neutral-600 leading-relaxed">
              Toggle your target percentages, pick a mode, and beat the clock.
              Everything saves locally on this device.
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="mb-6">
            <label className="block text-xs font-semibold text-neutral-500 mb-2">
              Mode
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-neutral-100">
              <button
                type="button"
                onClick={() => setMode('estimate')}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  settings.mode === 'estimate'
                    ? 'bg-white text-neutral-900 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Rough Estimate
              </button>
              <button
                type="button"
                onClick={() => setMode('exact')}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  settings.mode === 'exact'
                    ? 'bg-white text-neutral-900 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Exact Tip
              </button>
            </div>
            <p className="mt-2 text-xs text-neutral-500">
              {settings.mode === 'estimate'
                ? 'Score up to 150 pts per check based on how close and how fast you estimate.'
                : 'Penny-accurate practice (±$0.01 for full 100 accuracy pts, plus speed bonus).'}
            </p>
          </div>

          {/* Tip Percentage Toggles */}
          <div className="mb-6">
            <div className="flex items-baseline justify-between mb-2">
              <label className="text-xs font-semibold text-neutral-500">
                Tip percentages
              </label>
              <span className="text-xs text-neutral-500 tabular-nums">
                {settings.tipPercents.length} active
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_TIP_PERCENTS.map((pct) => {
                const active = settings.tipPercents.includes(pct);
                return (
                  <button
                    key={pct}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTipPercent(pct)}
                    className={`min-h-[44px] min-w-[58px] px-3 rounded-xl border font-mono text-sm font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                    }`}
                  >
                    {pct}%
                  </button>
                );
              })}
            </div>
          </div>

          {/* Timed Challenge Selector */}
          <div className="mb-6">
            <label className="block text-xs font-semibold text-neutral-500 mb-2">
              Challenge length
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CHALLENGE_OPTIONS.map((opt) => {
                const active = settings.challenge === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setChallenge(opt.id)}
                    className={`min-h-[52px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-neutral-900 bg-neutral-900 text-white'
                        : 'border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50'
                    }`}
                  >
                    <div className="text-sm font-semibold whitespace-nowrap">
                      {opt.label}
                    </div>
                    <div
                      className={`text-xs ${
                        active ? 'text-neutral-300' : 'text-neutral-500'
                      }`}
                    >
                      {opt.detail}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Minimal Preferences Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-neutral-100 mb-6">
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  showHints: !settings.showHints,
                })
              }
              className="min-h-[44px] inline-flex items-center gap-2 text-sm text-neutral-700 hover:text-neutral-900 cursor-pointer"
            >
              <span
                className={`w-5 h-5 rounded border flex items-center justify-center ${
                  settings.showHints
                    ? 'bg-teal-700 border-teal-700 text-white'
                    : 'bg-white border-neutral-300'
                }`}
              >
                {settings.showHints && <Check className="w-3.5 h-3.5" />}
              </span>
              Show math shortcuts after each check
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  soundEnabled: !settings.soundEnabled,
                })
              }
              className="min-h-[44px] px-3 rounded-lg inline-flex items-center gap-1.5 text-sm text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer"
            >
              {settings.soundEnabled ? (
                <>
                  <Volume2 className="w-4 h-4" />
                  Sound on
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4" />
                  Muted
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={startRound}
            className="w-full min-h-[54px] rounded-xl bg-neutral-900 text-white text-base font-semibold hover:bg-neutral-800 active:scale-[0.99] transition-transform cursor-pointer flex items-center justify-center gap-2"
          >
            <span>Start Round</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>

        {/* Side summary panel (shown cleanly alongside on desktop, stacked below on mobile) */}
        <aside className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-neutral-900">
              Local snapshot
            </h2>
            <button
              type="button"
              onClick={onViewProgress}
              className="text-xs font-medium text-teal-700 hover:text-teal-800 hover:underline cursor-pointer"
            >
              View progress
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 pb-5 border-b border-neutral-100">
            <div>
              <div className="text-xs text-neutral-500">
                Best ({settings.mode === 'estimate' ? 'Estimate' : 'Exact'})
              </div>
              <div className="mt-1 font-mono text-2xl font-bold text-neutral-900 tabular-nums">
                {runningBest > 0 ? runningBest : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-neutral-500">Rounds saved</div>
              <div className="mt-1 font-mono text-2xl font-bold text-neutral-900 tabular-nums">
                {recentSessions.length}
              </div>
            </div>
          </div>

          <div className="mt-5">
            <h3 className="text-xs font-semibold text-neutral-500 mb-3">
              Recent rounds
            </h3>
            {recentSessions.length === 0 ? (
              <p className="text-sm text-neutral-500 leading-relaxed">
                Finish your first round to see your score, speed, and average
                error saved here.
              </p>
            ) : (
              <ul className="divide-y divide-neutral-100">
                {recentSessions.slice(0, 4).map((s) => (
                  <li
                    key={s.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-neutral-900 truncate">
                        {s.mode === 'estimate' ? 'Estimate' : 'Exact'} ·{' '}
                        {s.challenge}
                      </div>
                      <div className="text-xs text-neutral-500 tabular-nums">
                        {s.questionsAnswered} checks · {s.avgTimeSeconds.toFixed(1)}s avg
                      </div>
                    </div>
                    <div className="font-mono font-semibold text-neutral-900 tabular-nums shrink-0">
                      {s.score}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    );
  }

  // --- PLAYING STAGE ---
  if (stage === 'playing' && question) {
    const runningScore = results.reduce((sum, r) => sum + r.totalPoints, 0);
    const remainingSeconds = Math.ceil(timeLeftMs / 1000);
    const lowTime = Boolean(challengeMeta.durationSec && remainingSeconds <= 10);
    const progressLabel = challengeMeta.durationSec
      ? `${remainingSeconds}s`
      : `${Math.min(results.length + (feedback ? 0 : 1), challengeMeta.questionCount ?? 1)} / ${challengeMeta.questionCount}`;

    const feedbackStyle = feedback ? gradeStyles(feedback.grade) : null;

    return (
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        {/* Receipt Prompt Card */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
          {/* HUD Bar */}
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-neutral-100">
            <button
              type="button"
              onClick={() => finalizeSession(resultsRef.current)}
              aria-label="End round"
              className="min-h-[40px] min-w-[40px] -ml-2 rounded-lg flex items-center justify-center text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4 text-sm font-mono tabular-nums">
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  lowTime ? 'text-rose-700' : 'text-neutral-900'
                }`}
              >
                <Clock className="w-4 h-4" />
                {progressLabel}
                {feedback && challengeMeta.durationSec && (
                  <span className="font-sans text-xs font-normal text-neutral-500">
                    paused
                  </span>
                )}
              </span>
              <span className="text-neutral-300" aria-hidden="true">
                |
              </span>
              <span className="font-semibold text-teal-800">
                {runningScore} pts
              </span>
            </div>
          </div>

          {/* Receipt Body */}
          <div className="py-6 sm:py-8 text-center">
            <div className="text-xs font-medium text-neutral-500">
              {settings.mode === 'estimate' ? 'Estimate the tip' : 'Exact tip amount'}
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">{elapsedSec.toFixed(1)}s</span>
            </div>

            <div className="mt-4 font-mono text-4xl sm:text-5xl font-bold tracking-tight text-neutral-900 tabular-nums">
              {formatMoney(question.bill)}
            </div>

            <div className="mt-2 text-base font-medium text-neutral-600">
              Tip{' '}
              <span className="font-mono font-bold text-teal-700 tabular-nums">
                {question.tipPercent}%
              </span>
            </div>

            {/* Typed Input Display */}
            <div className="mt-7 mx-auto max-w-xs rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3.5">
              <div className="text-[11px] font-medium text-neutral-500">
                Your tip
              </div>
              <div className="mt-0.5 font-mono text-3xl font-bold text-neutral-900 tabular-nums min-h-[38px]">
                {input ? `$${input}` : <span className="text-neutral-300">$0.00</span>}
              </div>
            </div>
          </div>

          {/* Instant Feedback Strip */}
          {feedback && feedbackStyle && (
            <div
              className={`animate-slide-up rounded-xl border p-4 ${feedbackStyle.bg}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className={`text-sm font-bold ${feedbackStyle.text}`}>
                    {feedback.gradeLabel} · +{feedback.totalPoints} pts
                  </div>
                  <div className="mt-1 text-xs text-neutral-700 tabular-nums">
                    Actual tip:{' '}
                    <span className="font-mono font-semibold">
                      {formatMoney(feedback.question.exactTip)}
                    </span>
                    <span aria-hidden="true"> · </span>
                    Off by{' '}
                    <span className="font-mono font-semibold">
                      {formatMoney(feedback.diffDollars)}
                    </span>
                    <span aria-hidden="true"> ({feedback.errorPercent.toFixed(1)}%)</span>
                  </div>
                </div>

                <div className="text-right font-mono text-xs text-neutral-600 tabular-nums shrink-0">
                  <div>{feedback.timeSeconds.toFixed(1)}s</div>
                  <div>
                    {feedback.accuracyPoints} + {feedback.speedBonus} speed
                  </div>
                </div>
              </div>

              {settings.showHints && (
                <div className="mt-2.5 pt-2.5 border-t border-black/5 text-xs text-neutral-700">
                  Shortcut: {feedback.question.hint}
                </div>
              )}

              <button
                type="button"
                onClick={handleNext}
                className="mt-3 w-full min-h-[48px] rounded-xl bg-neutral-900 text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-neutral-800 active:scale-[0.99] transition-transform cursor-pointer"
              >
                <span>
                  {challengeMeta.questionCount &&
                  results.length >= challengeMeta.questionCount
                    ? 'See Results'
                    : 'Next Check'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </section>

        {/* Thumb-friendly Android Keypad */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between text-xs text-neutral-500">
            <span>Keypad</span>
            <span className="hidden sm:inline">Keyboard works too (Enter to submit)</span>
          </div>
          <NumericKeypad
            onDigit={handleDigit}
            onBackspace={handleBackspace}
            onClear={handleClear}
            onSubmit={feedback ? handleNext : handleSubmit}
            submitLabel={feedback ? 'Next Check' : 'Submit Tip'}
            submitDisabled={!feedback && (input === '' || input === '.')}
          />
        </section>
      </div>
    );
  }

  // --- SUMMARY STAGE ---
  if (stage === 'summary' && lastSession) {
    return (
      <div className="space-y-6">
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-neutral-100">
            <div>
              <div className="text-xs font-medium text-neutral-500">
                Round complete ·{' '}
                {lastSession.mode === 'estimate' ? 'Rough Estimate' : 'Exact Tip'}{' '}
                · {lastSession.challenge}
              </div>
              <div className="mt-1 font-mono text-4xl font-bold text-neutral-900 tabular-nums">
                {lastSession.score} pts
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={startRound}
                className="min-h-[46px] px-5 rounded-xl bg-neutral-900 text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-neutral-800 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                type="button"
                onClick={() => onStageChange('setup')}
                className="min-h-[46px] px-4 rounded-xl border border-neutral-200 bg-white text-sm font-semibold text-neutral-800 hover:bg-neutral-50 cursor-pointer whitespace-nowrap"
              >
                Change Setup
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-6">
            <div>
              <div className="text-xs text-neutral-500">Checks answered</div>
              <div className="mt-1 font-mono text-2xl font-bold text-neutral-900 tabular-nums">
                {lastSession.questionsAnswered}
              </div>
            </div>
            <div>
              <div className="text-xs text-neutral-500">Avg speed</div>
              <div className="mt-1 font-mono text-2xl font-bold text-neutral-900 tabular-nums">
                {lastSession.avgTimeSeconds.toFixed(1)}s
              </div>
            </div>
            <div>
              <div className="text-xs text-neutral-500">Avg error</div>
              <div className="mt-1 font-mono text-2xl font-bold text-neutral-900 tabular-nums">
                {lastSession.avgErrorPercent.toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-xs text-neutral-500">Spot on</div>
              <div className="mt-1 font-mono text-2xl font-bold text-teal-700 tabular-nums">
                {lastSession.spotOnCount}/{lastSession.questionsAnswered}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-100">
            <h2 className="text-sm font-semibold text-neutral-900">
              Check-by-check breakdown
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-neutral-50 text-xs font-medium text-neutral-500">
                <tr>
                  <th className="py-2.5 px-4">Bill</th>
                  <th className="py-2.5 px-4">Rate</th>
                  <th className="py-2.5 px-4">Your tip</th>
                  <th className="py-2.5 px-4">Actual</th>
                  <th className="py-2.5 px-4">Time</th>
                  <th className="py-2.5 px-4">Result</th>
                  <th className="py-2.5 px-4 text-right">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-mono tabular-nums">
                {lastSession.results.map((r) => (
                  <tr key={r.question.id} className="hover:bg-neutral-50/70">
                    <td className="py-3 px-4 text-neutral-900">
                      {formatMoney(r.question.bill)}
                    </td>
                    <td className="py-3 px-4 text-neutral-600">
                      {r.question.tipPercent}%
                    </td>
                    <td className="py-3 px-4 text-neutral-900 font-medium">
                      {formatMoney(r.guess)}
                    </td>
                    <td className="py-3 px-4 text-neutral-600">
                      {formatMoney(r.question.exactTip)}
                    </td>
                    <td className="py-3 px-4 text-neutral-600">
                      {r.timeSeconds.toFixed(1)}s
                    </td>
                    <td className="py-3 px-4 font-sans text-xs font-medium text-neutral-700 whitespace-nowrap">
                      {r.gradeLabel}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-neutral-900">
                      +{r.totalPoints}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  return null;
}
