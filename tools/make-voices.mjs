// Erzeugt alle Ansagen mit Kokoro (Apache 2.0). Nicht Teil der App.
// Ausführen in einem eigenen Ordner mit "npm install kokoro-js":
//   node make-voices.mjs <Stimme, z. B. bm_george> <Zielordner>
// Danach mit macOS verkleinern: afconvert -f m4af -d aac -b 48000 x.wav x.m4a
import { env } from '@huggingface/transformers';
import { KokoroTTS } from 'kokoro-js';

env.cacheDir = new URL('./models/', import.meta.url).pathname;
const [voice, out] = process.argv.slice(2);

const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const below100 = (n) => (n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? `-${ones[n % 10]}` : ''));
const words = (n) => (n < 100 ? below100(n) : `one hundred${n % 100 ? ` and ${below100(n % 100)}` : ''}`);

const impossible = [163, 166, 169, 172, 173, 175, 176, 178, 179];
const clips = { 0: 'No score.', leg: 'Game shot, and the leg!', set: 'Game shot, and the set!', match: 'Game shot, and the match!' };
for (let n = 1; n <= 180; n++) {
  if (impossible.includes(n)) continue;
  const text = words(n);
  clips[n] = text[0].toUpperCase() + text.slice(1) + (n >= 100 ? '!' : '.');
}

const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' });
for (const [name, text] of Object.entries(clips)) {
  const audio = await tts.generate(text, { voice });
  // Stille am Anfang und Ende wegschneiden, damit die Ansage sofort kommt.
  const data = audio.audio;
  let start = 0;
  let end = data.length;
  while (start < end && Math.abs(data[start]) < 0.01) start++;
  while (end > start && Math.abs(data[end - 1]) < 0.01) end--;
  audio.audio = data.slice(Math.max(0, start - 500), Math.min(data.length, end + 2000));
  await audio.save(`${out}/${name}.wav`);
}
console.log(Object.keys(clips).length, 'Ansagen erzeugt');
