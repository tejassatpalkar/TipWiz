let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  durationMs: number,
  type: OscillatorType = 'sine',
  volume = 0.06,
  delayMs = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const start = ctx.currentTime + delayMs / 1000;
  const end = start + durationMs / 1000;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(end + 0.02);
}

export function playKeyTap(enabled: boolean): void {
  if (!enabled) return;
  playTone(520, 32, 'triangle', 0.025);
}

export function playGradeFeedback(
  enabled: boolean,
  grade: 'spot_on' | 'close' | 'good' | 'rough' | 'miss'
): void {
  if (!enabled) return;
  if (grade === 'spot_on') {
    playTone(587.33, 90, 'sine', 0.06, 0);
    playTone(880, 140, 'sine', 0.06, 70);
  } else if (grade === 'close' || grade === 'good') {
    playTone(523.25, 110, 'sine', 0.05, 0);
  } else if (grade === 'rough') {
    playTone(392, 110, 'triangle', 0.045, 0);
  } else {
    playTone(220, 170, 'triangle', 0.05, 0);
  }
}

export function playSessionComplete(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 120, 'sine', 0.055, 0);
  playTone(659.25, 120, 'sine', 0.055, 90);
  playTone(783.99, 220, 'sine', 0.06, 180);
}
