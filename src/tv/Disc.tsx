import { memo } from 'react';

// Dartscheibe. Ringe etwas breiter als echt, damit sie aus 3 m erkennbar sind.
const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const RINGS = { inner: [24, 88], T: [91, 111], outer: [114, 149], D: [152, 172] } as const;
const VIEW = '-210 -210 420 420';

function field(index: number, [r1, r2]: readonly [number, number]) {
  const at = (r: number, degrees: number) => {
    const angle = ((index * 18 + degrees - 90) * Math.PI) / 180;
    return `${(r * Math.cos(angle)).toFixed(1)} ${(r * Math.sin(angle)).toFixed(1)}`;
  };
  return `M${at(r1, -8.6)}L${at(r2, -8.6)}A${r2} ${r2} 0 0 1 ${at(r2, 8.6)}L${at(r1, 8.6)}A${r1} ${r1} 0 0 0 ${at(r1, -8.6)}Z`;
}

// Die leere Scheibe ist ein einziges Bild für alle Spieler. So hat die Seite nicht 80 Formen pro Spieler,
// was den alten Chromecast bremsen würde. Nur die Felder des Checkouts kommen als Formen darüber.
// Bilder kennen die Farbvariablen nicht: Die Farbe hier ist --foreground aus theme.css.
const shape = (d: string, opacity: number) => `<path d="${d}" opacity="${opacity}"/>`;
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW}" width="420" height="420" fill="#ece7da">${ORDER.map((_, i) => {
    const odd = i % 2;
    return shape(field(i, RINGS.inner), odd ? 0.15 : 0.07) + shape(field(i, RINGS.outer), odd ? 0.15 : 0.07)
      + shape(field(i, RINGS.T), odd ? 0.36 : 0.2) + shape(field(i, RINGS.D), odd ? 0.36 : 0.2);
  }).join('')}<circle r="21" opacity="0.2"/><circle r="10" opacity="0.36"/></svg>`,
)}`;

/** Leere Scheibe ohne Zahlen, als Hintergrund. */
export const DiscPicture = () => <img className="disc-back" src={PICTURE} alt="" />;

/** Scheibe mit Zahlen. way: Felder des Checkouts, durch Leerzeichen getrennt (Text, damit memo vergleichen kann). */
export const Disc = memo(function Disc({ way }: { way: string }) {
  const hits = way.split(' ');
  return (
    <div className="disc">
      <img src={PICTURE} alt="" />
      <svg viewBox={VIEW} aria-hidden="true">
        {ORDER.map((n, i) => {
          const single = hits.includes(`${n}`);
          const triple = hits.includes(`T${n}`);
          const double = hits.includes(`D${n}`);
          const angle = (i * Math.PI) / 10;
          return (
            <g key={n} className={single || triple || double ? 'hit' : ''}>
              {single && <path d={field(i, RINGS.inner) + field(i, RINGS.outer)} />}
              {triple && <path d={field(i, RINGS.T)} />}
              {double && <path d={field(i, RINGS.D)} />}
              <text x={194 * Math.sin(angle)} y={-194 * Math.cos(angle)}>{n}</text>
            </g>
          );
        })}
        {hits.includes('25') && <path className="hit" fillRule="evenodd" d="M-21 0a21 21 0 1 0 42 0a21 21 0 1 0-42 0M-10 0a10 10 0 1 0 20 0a10 10 0 1 0-20 0" />}
        {hits.includes('Bull') && <circle className="hit" r="10" />}
      </svg>
    </div>
  );
});
