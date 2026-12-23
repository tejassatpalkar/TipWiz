import type { AnswerGrade, GameMode, QuestionResult, TipQuestion } from '../types';

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMoney(value: number): string {
  return `$${roundMoney(value).toFixed(2)}`;
}

export function buildMentalMathHint(bill: number, tipPercent: number): string {
  const ten = roundMoney(bill * 0.1);
  const one = roundMoney(bill * 0.01);
  const five = roundMoney(ten / 2);
  const two = roundMoney(one * 2);
  const exact = roundMoney((bill * tipPercent) / 100);

  switch (tipPercent) {
    case 10:
      return `Shift decimal left one spot: ${formatMoney(ten)}.`;
    case 12:
      return `10% (${formatMoney(ten)}) + 2% (${formatMoney(two)}) ≈ ${formatMoney(exact)}.`;
    case 15:
      return `10% (${formatMoney(ten)}) + half (${formatMoney(five)}) = ${formatMoney(exact)}.`;
    case 18:
      return `20% (${formatMoney(ten * 2)}) − 2% (${formatMoney(two)}) ≈ ${formatMoney(exact)}.`;
    case 20:
      return `10% (${formatMoney(ten)}) × 2 = ${formatMoney(exact)}.`;
    case 22:
      return `20% (${formatMoney(ten * 2)}) + 2% (${formatMoney(two)}) ≈ ${formatMoney(exact)}.`;
    case 25:
      return `Quarter of bill: 20% (${formatMoney(ten * 2)}) + 5% (${formatMoney(five)}) = ${formatMoney(exact)}.`;
    default:
      return `${tipPercent}% of ${formatMoney(bill)} = ${formatMoney(exact)}.`;
  }
}

export function generateQuestion(
  allowedPercents: number[],
  mode: GameMode,
  previousBill?: number
): TipQuestion {
  const percents = allowedPercents.length > 0 ? allowedPercents : [15, 18, 20];
  const tipPercent = percents[Math.floor(Math.random() * percents.length)];

  let bill = 0;
  for (let attempt = 0; attempt < 5; attempt++) {
    const tier = Math.random();
    let rawDollars: number;
    if (tier < 0.35) {
      // Coffee / lunch check ($12 - $38)
      rawDollars = 12 + Math.random() * 26;
    } else if (tier < 0.8) {
      // Standard dinner ($38 - $115)
      rawDollars = 38 + Math.random() * 77;
    } else {
      // Group dinner ($115 - $220)
      rawDollars = 115 + Math.random() * 105;
    }

    if (mode === 'estimate') {
      // Realistic restaurant cents (.00, .25, .49, .50, .75, .85, .95, etc.)
      const centsPool = [0, 0.25, 0.4, 0.49, 0.5, 0.65, 0.75, 0.8, 0.9, 0.95, 0.99];
      const cents =
        Math.random() < 0.7
          ? centsPool[Math.floor(Math.random() * centsPool.length)]
          : Math.round(Math.random() * 99) / 100;
      bill = roundMoney(Math.floor(rawDollars) + cents);
    } else {
      // Slightly cleaner totals for exact mental math practice
      const cleanCents = Math.random() < 0.55 ? 0 : Math.random() < 0.5 ? 0.5 : 0.2;
      bill = roundMoney(Math.floor(rawDollars) + cleanCents);
    }

    if (!previousBill || Math.abs(bill - previousBill) > 4) {
      break;
    }
  }

  const exactTip = roundMoney((bill * tipPercent) / 100);
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    bill,
    tipPercent,
    exactTip,
    hint: buildMentalMathHint(bill, tipPercent),
  };
}

export function scoreAnswer(
  question: TipQuestion,
  guessRaw: number,
  timeSeconds: number,
  mode: GameMode
): QuestionResult {
  const guess = roundMoney(Math.max(0, guessRaw));
  const diffDollars = roundMoney(Math.abs(guess - question.exactTip));
  const errorPercent =
    question.exactTip > 0
      ? Math.round((diffDollars / question.exactTip) * 1000) / 10
      : 0;
  const clampedTime = Math.max(0.2, Math.round(timeSeconds * 100) / 100);

  let accuracyPoints = 0;
  let speedBonus = 0;
  let grade: AnswerGrade = 'miss';
  let gradeLabel = 'Off target';

  if (mode === 'exact') {
    if (diffDollars <= 0.01) {
      accuracyPoints = 100;
      const speedRatio = Math.max(0, Math.min(1, (15 - clampedTime) / 12));
      speedBonus = Math.round(speedRatio * 50);
      grade = 'spot_on';
      gradeLabel = 'Exact';
    } else if (diffDollars <= 0.05) {
      accuracyPoints = 60;
      const speedRatio = Math.max(0, Math.min(1, (15 - clampedTime) / 12));
      speedBonus = Math.round(speedRatio * 25);
      grade = 'close';
      gradeLabel = 'Within 5¢';
    } else {
      accuracyPoints = 0;
      speedBonus = 0;
      grade = 'miss';
      gradeLabel = 'Missed';
    }
  } else {
    // Rough estimate mode: rewards close-enough real-world rounding + speed
    if (diffDollars <= 0.15 || errorPercent <= 2) {
      accuracyPoints = 100;
      grade = 'spot_on';
      gradeLabel = 'Spot on';
    } else if (errorPercent < 25) {
      accuracyPoints = Math.round(Math.max(10, 100 - errorPercent * 3.6));
      if (errorPercent <= 6) {
        grade = 'close';
        gradeLabel = 'Close';
      } else if (errorPercent <= 12) {
        grade = 'good';
        gradeLabel = 'Good estimate';
      } else {
        grade = 'rough';
        gradeLabel = 'Rough';
      }
    } else {
      accuracyPoints = 0;
      grade = 'miss';
      gradeLabel = 'Too far off';
    }

    if (accuracyPoints > 0) {
      // Max speed bonus at <= 2s, tapering smoothly to 0 at 12s
      const speedRatio = Math.max(0, Math.min(1, (12 - clampedTime) / 10));
      speedBonus = Math.round(speedRatio * 50);
    }
  }

  return {
    question,
    guess,
    diffDollars,
    errorPercent,
    timeSeconds: clampedTime,
    accuracyPoints,
    speedBonus,
    totalPoints: accuracyPoints + speedBonus,
    grade,
    gradeLabel,
  };
}
