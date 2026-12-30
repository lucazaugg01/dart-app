import type { Board } from '../cast/protocol';
import { isPossibleTurn } from '../core/darts.ts';

// Sprachpaket austauschen: neuen Ordner unter public/sounds/ anlegen und hier eintragen.
const VOICE = 'george';

// Vorerst abgeschaltet: Auf dem alten Chromecast ruckelte die Anzeige. Zum Einschalten auf true setzen.
const SOUND_ON: boolean = false;

/** Welche Ansage gehört zum neuen Stand? Nur bei genau einer neuen Aufnahme, sonst keine. */
export function clipFor(before: Board | null, board: Board | null): string | null {
  const last = board?.last;
  if (!before || !board || !last || board.turns !== before.turns + 1) return null;
  if (last.result === 'bust') return '0';
  if (last.result === 'score') return String(last.points);
  return last.result; // leg, set oder match
}

// Der alte Chromecast verträgt nicht viele Audio-Player. Darum gibt es genau einen Tonkanal
// (Web Audio), und die Dateien werden im Voraus geholt.
let context: AudioContext | null = null;
let current: AudioBufferSourceNode | null = null;
let latest = 0;
const files = new Map<string, Promise<ArrayBuffer>>();

function load(clip: string): Promise<ArrayBuffer> {
  let file = files.get(clip);
  if (!file) {
    file = fetch(`./sounds/${VOICE}/${clip}.m4a`).then((response) => {
      if (!response.ok) throw new Error(`Ansage fehlt: ${clip}`);
      return response.arrayBuffer();
    });
    file.catch(() => files.delete(clip)); // später nochmals versuchen
    files.set(clip, file);
  }
  return file;
}

/** Holt beim Start alle Ansagen, eine nach der anderen, die häufigen zuerst. */
export async function preload() {
  if (!SOUND_ON) return;
  const common = [26, 45, 60, 41, 85, 100, 0, 43, 81, 140, 180].map(String);
  const all = [...common, ...Array.from({ length: 181 }, (_, n) => n).filter(isPossibleTurn).map(String), 'leg', 'set', 'match'];
  for (const clip of all) await load(clip).catch(() => {});
}

export async function announce(clip: string) {
  if (!SOUND_ON) return;
  const turn = ++latest;
  try {
    context ??= new AudioContext();
    await context.resume();
    // decodeAudioData verbraucht den Puffer, darum eine Kopie.
    const sound = await context.decodeAudioData((await load(clip)).slice(0));
    if (turn !== latest) return; // inzwischen wurde eine neuere Aufnahme eingetragen
    current?.stop(); // nie zwei Ansagen übereinander
    current = context.createBufferSource();
    current.buffer = sound;
    current.connect(context.destination);
    current.start();
  } catch {
    // Ohne Ton läuft die Anzeige normal weiter.
  }
}
