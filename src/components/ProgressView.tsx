import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { SessionRecord } from '../types';
import { computeStats, formatDateShort } from './progressUtils';
import { formatMoney } from '../lib/gameMath';

interface ProgressViewProps {
  sessions: SessionRecord[];
  onClearHistory: () => void;
  onStartPractice: () => void;
}

function ScoreTrendChart({ sessions }: { sessions: SessionRecord[] }) {
  // Show chronological oldest -> newest for up to 14 recent games
  const recent = [...sessions].slice(0, 14).reverse();
  if (recent.length < 2) {
    return (
      <div className="h-44 flex items-center justify-center text-sm text-neutral-500">
        Play at least 2 rounds to see your score trend.
      </div>
    );
  }

  const width = 560;
  const height = 160;
  const padX = 28;
  const padY = 20;
  const maxScore = Math.max(...recent.map((r) => r.score), 100);
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = recent.map((s, i) => {
    const x = padX + (i / (recent.length - 1)) * innerW;
    const y = padY + innerH - (s.score / maxScore) * innerH;
    return { x, y, score: s.score, mode: s.mode };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-44 min-w-[300px]"
        role="img"
        aria-label="Recent round scores trend"
      >
        <line
          x1={padX}
          y1={padY}
          x2={width - padX}
          y2={padY}
          stroke="#e5e7eb"
          strokeDasharray="3 3"
        />
        <line
          x1={padX}
          y1={padY + innerH / 2}
          x2={width - padX}
          y2={padY + innerH / 2}
          stroke="#e5e7eb"
          strokeDasharray="3 3"
        />
        <line
          x1={padX}
          y1={padY + innerH}
          x2={width - padX}
          y2={padY + innerH}
          stroke="#d1d5db"
        />

        <text
          x={padX - 6}
          y={padY + 4}
          textAnchor="end"
          fontSize="10"
          fill="#6b7280"
          fontFamily="JetBrains Mono, monospace"
        >
          {maxScore}
        </text>
        <text
          x={padX - 6}
          y={padY + innerH + 3}
          textAnchor="end"
          fontSize="10"
          fill="#6b7280"
          fontFamily="JetBrains Mono, monospace"
        >
          0
        </text>

        <path
          d={linePath}
          fill="none"
          stroke="#0f766e"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {points.map((p, idx) => (
          <g key={idx}>
            <circle cx={p.x} cy={p.y} r="4" fill="#ffffff" stroke="#0f766e" strokeWidth="2.2" />
          </g>
        ))}
      </svg>
    </div>
  );
}

export function ProgressView({
  sessions,
  onClearHistory,
  onStartPractice,
}: ProgressViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const stats = computeStats(sessions);

  if (sessions.length === 0) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-8 text-center">
        <h1 className="text-xl font-bold text-neutral-900">No rounds recorded yet</h1>
        <p className="mt-2 text-sm text-neutral-600 max-w-md mx-auto">
          All progress stays stored locally on your device. Complete one round to
          start tracking speed, error margin, and streaks.
        </p>
        <button
          type="button"
          onClick={onStartPractice}
          className="mt-6 min-h-[48px] px-6 rounded-xl bg-neutral-900 text-white text-sm font-semibold hover:bg-neutral-800 cursor-pointer"
        >
          Start First Round
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="text-xs text-neutral-500">Best score</div>
          <div className="mt-1 font-mono text-2xl font-bold text-neutral-900 tabular-nums">
            {stats.bestScore}
          </div>
          <div className="mt-1 text-xs text-neutral-500 tabular-nums">
            Est {stats.bestByMode.estimate || '—'} · Exact {stats.bestByMode.exact || '—'}
          </div>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="text-xs text-neutral-500">Avg speed</div>
          <div className="mt-1 font-mono text-2xl font-bold text-neutral-900 tabular-nums">
            {stats.avgTimeSeconds.toFixed(1)}s
          </div>
          <div className="mt-1 text-xs text-neutral-500">Per check</div>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="text-xs text-neutral-500">Avg error</div>
          <div className="mt-1 font-mono text-2xl font-bold text-neutral-900 tabular-nums">
            {stats.avgErrorPercent.toFixed(1)}%
          </div>
          <div className="mt-1 text-xs text-neutral-500">
            Across {stats.totalQuestions} checks
          </div>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="text-xs text-neutral-500">Daily streak</div>
          <div className="mt-1 font-mono text-2xl font-bold text-teal-700 tabular-nums">
            {stats.streakDays} {stats.streakDays === 1 ? 'day' : 'days'}
          </div>
          <div className="mt-1 text-xs text-neutral-500">
            {stats.totalGames} {stats.totalGames === 1 ? 'round' : 'rounds'} total
          </div>
        </div>
      </section>

      {/* Trend Chart */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-neutral-900">
            Recent score trend
          </h2>
          <span className="text-xs text-neutral-500">
            Last {Math.min(sessions.length, 14)} rounds
          </span>
        </div>
        <ScoreTrendChart sessions={sessions} />
      </section>

      {/* History List */}
      <section className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-neutral-900">
            Saved history
          </h2>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-neutral-500 hover:text-rose-700 hover:bg-rose-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-neutral-600 hover:bg-neutral-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="min-h-[36px] px-3 rounded-lg text-xs font-semibold bg-rose-700 text-white hover:bg-rose-800 cursor-pointer"
              >
                Confirm delete
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-neutral-50 text-xs font-medium text-neutral-500">
              <tr>
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">Mode</th>
                <th className="py-2.5 px-4">Tip %</th>
                <th className="py-2.5 px-4">Checks</th>
                <th className="py-2.5 px-4">Avg time</th>
                <th className="py-2.5 px-4">Avg diff</th>
                <th className="py-2.5 px-4 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 tabular-nums">
              {sessions.slice(0, 30).map((s) => (
                <tr key={s.id} className="hover:bg-neutral-50/70">
                  <td className="py-3 px-4 text-neutral-600 whitespace-nowrap">
                    {formatDateShort(s.timestamp)}
                  </td>
                  <td className="py-3 px-4 font-medium text-neutral-900 whitespace-nowrap">
                    {s.mode === 'estimate' ? 'Estimate' : 'Exact'} · {s.challenge}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-neutral-600 whitespace-nowrap">
                    {s.tipPercents.map((p) => `${p}%`).join(', ')}
                  </td>
                  <td className="py-3 px-4 font-mono text-neutral-700">
                    {s.questionsAnswered}
                  </td>
                  <td className="py-3 px-4 font-mono text-neutral-700">
                    {s.avgTimeSeconds.toFixed(1)}s
                  </td>
                  <td className="py-3 px-4 font-mono text-neutral-700">
                    {formatMoney(s.avgDollarError)} ({s.avgErrorPercent.toFixed(1)}%)
                  </td>
                  <td className="py-3 px-4 font-mono text-right font-semibold text-neutral-900">
                    {s.score}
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
