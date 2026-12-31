import { useEffect, useState, type CSSProperties } from 'react';
import { DiscPicture } from './Disc';

// Zeichentrick vor dem Ausbullen. Die Vorlage stammt vom Nutzer (bullseye.zip) und rechnet in 1600 x 900.
// Jede Figur ist ein eigenes Bild, das nur verschoben und gedreht wird. Der Kreide-Effekt ist aufwendig:
// prepareScene() zeichnet ihn einmal im Voraus, damit der alte Chromecast ihn nicht bei jedem Bild neu rechnet.
const CHALK = '#ece8dc';
const COAT = '#283a32';
const DARK = '#1d2b25';
const GOLD = '#e2b33c';
const STAR = 'M0-22L6-7L22-7L9 3L14 19L0 9L-14 19L-9 3L-22-7L-6-7Z';
const outline = `fill="${COAT}" stroke="${CHALK}" stroke-width="6" stroke-linejoin="round"`;
const line = (d: string, width: number, more = '') => `<path d="${d}" fill="none" stroke="${CHALK}" stroke-width="${width}" stroke-linecap="round" ${more}/>`;
const star = (x: number, y: number, scale: number, color: string) => `<path d="${STAR}" transform="translate(${x} ${y}) scale(${scale})" fill="${color}" stroke="${DARK}" stroke-width="2"/>`;

type Layer = { box: [x: number, y: number, width: number, height: number]; art: string; src: string };

function layer(x: number, y: number, width: number, height: number, art: string): Layer {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${width} ${height}" width="${width}" height="${height}"><filter id="c" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4"/></filter><g filter="url(#c)">${art}</g></svg>`;
  return { box: [x, y, width, height], art, src: `data:image/svg+xml,${encodeURIComponent(svg)}` };
}

const LAYERS = {
  cop: layer(500, 300, 400, 620,
    `<path d="M560 622Q700 592 840 622L885 910L515 910Z" ${outline}/>${line('M645 612L700 684L755 612', 6)}<path d="M700 684L686 770L700 800L714 770Z" fill="${CHALK}"/>`
    + `${star(792, 712, 1.25, GOLD)}<circle cx="700" cy="842" r="9" fill="${CHALK}"/>${line('M605 700v60h-30', 5, 'opacity=".6"')}`
    + `<circle cx="552" cy="485" r="30" ${outline}/><circle cx="848" cy="485" r="30" ${outline}/><circle cx="700" cy="470" r="152" ${outline}/>`
    + `${line('M605 392Q640 376 672 390', 7)}${line('M728 390Q760 376 795 392', 7)}<ellipse cx="640" cy="446" rx="30" ry="36" fill="${CHALK}"/>`
    + `<ellipse cx="700" cy="505" rx="24" ry="19" ${outline}/><path d="M608 552Q652 520 700 545Q748 520 792 552Q748 572 700 555Q652 572 608 552Z" fill="${CHALK}"/>`),
  happy: layer(660, 400, 140, 220, `<ellipse cx="760" cy="446" rx="30" ry="36" fill="${CHALK}"/>${line('M668 588Q700 608 732 588', 6)}`),
  hit: layer(660, 400, 140, 230, `${line('M738 424L782 468M782 424L738 468', 8)}<ellipse cx="700" cy="596" rx="16" ry="20" fill="${DARK}" stroke="${CHALK}" stroke-width="5"/>`),
  cap: layer(545, 270, 310, 175,
    `<path d="M556 372Q700 236 844 372L826 398L574 398Z" ${outline}/><rect x="574" y="382" width="252" height="24" fill="${DARK}" stroke="${CHALK}" stroke-width="5"/>`
    + `<path d="M560 404Q700 452 840 404Q700 426 560 404Z" fill="${CHALK}"/>${star(700, 336, 1, GOLD)}`),
  stars: layer(530, 130, 340, 340, star(560, 290, 1, GOLD) + star(840, 290, 0.8, CHALK) + star(700, 210, 0.9, GOLD)),
  notes: layer(765, 520, 100, 90,
    `<g fill="${CHALK}"><ellipse cx="780" cy="596" rx="11" ry="8"/><ellipse cx="822" cy="556" rx="8" ry="6"/><ellipse cx="846" cy="552" rx="8" ry="6"/></g>`
    + line('M789 594V558Q802 562 802 576', 5) + line('M829 554V530L853 526V550', 4)),
  dart: layer(-5, -48, 285, 96,
    `<path d="M0 0H52" stroke="${CHALK}" stroke-width="5" stroke-linecap="round"/><rect x="50" y="-11" width="82" height="22" rx="7" fill="${GOLD}" stroke="${DARK}" stroke-width="2"/>`
    + `<path d="M66-11v22M80-11v22M94-11v22M108-11v22" stroke="${DARK}" stroke-width="2.5" opacity=".55"/><rect x="130" y="-4" width="72" height="8" rx="3" fill="${CHALK}"/>`
    + `<path d="M192 0L250-44L276-44L234 0L276 44L250 44Z" fill="#c7382f" stroke="${CHALK}" stroke-width="3" stroke-linejoin="round"/>`),
};

/** Zeichnet alle Figuren einmal als fertige Bilder. Klappt das nicht, bleiben die Zeichnungen selbst. */
export async function prepareScene() {
  const scale = Math.min(2, window.innerWidth / 1600);
  for (const item of Object.values(LAYERS)) {
    try {
      const image = new Image();
      image.src = item.src;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(item.box[2] * scale);
      canvas.height = Math.ceil(item.box[3] * scale);
      canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done));
      if (blob) item.src = URL.createObjectURL(blob);
    } catch {
      // Zeichnung bleibt.
    }
  }
}

const rem = (units: number) => `${units / 16}rem`;

function Figure({ name, className = '', placed = true }: { name: keyof typeof LAYERS; className?: string; placed?: boolean }) {
  const { box: [x, y, width, height], src } = LAYERS[name];
  return <img className={className} src={src} alt="" style={{ width: rem(width), height: rem(height), ...(placed && { left: rem(x), top: rem(y) }) }} />;
}

const DUST = [[14, -70, -60], [10, 60, -80], [12, 90, 10], [8, -80, 40], [9, 20, 85], [6, -30, -95]];

function Scene() {
  return (
    <div className="scene">
      <div className="group enter">
        <div className="group tumble">
          <Figure name="cop" />
          <i className="pupil" style={{ left: rem(630), top: rem(440) }} />
          <div className="group before"><Figure name="happy" /><i className="pupil" style={{ left: rem(750), top: rem(440) }} /></div>
          <div className="group after"><Figure name="hit" /><Figure name="dart" className="dart stuck" placed={false} /></div>
          <Figure name="cap" className="cap" />
          <div className="group stars"><Figure name="stars" /></div>
        </div>
      </div>
      <Figure name="notes" className="notes" />
      <div className="dust">
        {DUST.map(([r, x, y], i) => (
          <i key={i} style={{ left: rem(-r), top: rem(-r), width: rem(2 * r), height: rem(2 * r), '--dx': rem(x), '--dy': rem(y) } as CSSProperties} />
        ))}
      </div>
      <div className="thunk">Thunk!</div>
      <Figure name="dart" className="dart flyer" placed={false} />
    </div>
  );
}

const SCENE_MS = 5200;

/** Warten auf das Ausbullen. Der Film läuft einmal und wird danach ganz entfernt. */
export function BullOff({ intro }: { intro: boolean }) {
  const [playing, setPlaying] = useState(intro);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setPlaying(false), SCENE_MS);
    return () => clearTimeout(timer);
  }, [playing]);
  return (
    <div className={`full wait bulloff ${playing ? 'intro' : ''}`}>
      <DiscPicture />
      {playing && <Scene />}
      <div className="cut"><h1>Ausbullen</h1></div>
      <p>Wer am nächsten beim Bull ist, beginnt</p>
    </div>
  );
}
