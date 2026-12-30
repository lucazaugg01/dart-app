import type { Board } from '../cast/protocol';

// Sprachpaket austauschen: neuen Ordner unter public/sounds/ anlegen und hier eintragen.
const VOICE = 'george';

/** Welche Ansage gehört zum neuen Stand? Nur bei genau einer neuen Aufnahme, sonst keine. */
export function clipFor(before: Board | null, board: Board | null): string | null {
  const last = board?.last;
  if (!before || !board || !last || board.turns !== before.turns + 1) return null;
  if (last.result === 'bust') return '0';
  if (last.result === 'score') return String(last.points);
  return last.result; // leg, set oder match
}

let current: HTMLAudioElement | null = null;

export function announce(clip: string) {
  current?.pause(); // nie zwei Ansagen übereinander
  current = new Audio(`./sounds/${VOICE}/${clip}.m4a`);
  // Ohne Ton (z. B. Autoplay gesperrt) läuft die Anzeige normal weiter.
  current.play().catch(() => {});
}
