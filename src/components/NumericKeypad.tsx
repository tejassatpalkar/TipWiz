import { Delete, CornerDownLeft } from 'lucide-react';

interface NumericKeypadProps {
  onDigit: (value: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onSubmit: () => void;
  submitLabel?: string;
  submitDisabled?: boolean;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'BACK'];

export function NumericKeypad({
  onDigit,
  onBackspace,
  onClear,
  onSubmit,
  submitLabel = 'Submit',
  submitDisabled = false,
}: NumericKeypadProps) {
  return (
    <div className="select-none" aria-label="Numeric keypad">
      <div className="grid grid-cols-3 gap-2">
        {KEYS.map((key) => {
          if (key === 'BACK') {
            return (
              <button
                key={key}
                type="button"
                onClick={onBackspace}
                onDoubleClick={onClear}
                aria-label="Backspace"
                className="min-h-[54px] rounded-xl border border-neutral-200 bg-white text-neutral-700 flex items-center justify-center transition-transform duration-100 active:scale-[0.96] active:bg-neutral-100 hover:bg-neutral-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                <Delete className="w-5 h-5" />
              </button>
            );
          }

          return (
            <button
              key={key}
              type="button"
              onClick={() => onDigit(key)}
              className="min-h-[54px] rounded-xl border border-neutral-200 bg-white font-mono text-xl font-medium text-neutral-900 tabular-nums flex items-center justify-center transition-transform duration-100 active:scale-[0.96] active:bg-neutral-100 hover:bg-neutral-50 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              {key}
            </button>
          );
        })}
      </div>

      <div className="mt-2 grid grid-cols-[auto_1fr] gap-2">
        <button
          type="button"
          onClick={onClear}
          className="min-h-[52px] px-4 rounded-xl border border-neutral-200 bg-white text-sm font-medium text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50 active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          Clear
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={submitDisabled}
          className="min-h-[52px] px-5 rounded-xl bg-neutral-900 text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-neutral-800 disabled:bg-neutral-300 disabled:text-neutral-500 disabled:cursor-not-allowed active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          <span>{submitLabel}</span>
          <CornerDownLeft className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
