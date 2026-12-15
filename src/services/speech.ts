/** Text-to-speech fallback when a step has no recorded voice note. */
export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

let current: HTMLAudioElement | null = null;

export function stopSpeaking() {
  if (speechSupported()) window.speechSynthesis.cancel();
  if (current) {
    current.pause();
    current = null;
  }
}

export function speak(text: string, rate = 0.9): Promise<void> {
  stopSpeaking();
  if (!speechSupported()) return Promise.resolve();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.rate = rate;
    u.lang = document.documentElement.lang || 'en';
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export function playUrl(url: string): Promise<void> {
  stopSpeaking();
  const audio = new Audio(url);
  current = audio;
  return audio.play().catch(() => undefined);
}

/** A soft two-note chime made with Web Audio, used only when the client opts in. */
export function chime() {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  [523.25, 659.25].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const t = ctx.currentTime + i * 0.35;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.15, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 1.3);
  });
}
