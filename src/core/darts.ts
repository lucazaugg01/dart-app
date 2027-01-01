// Was ist mit höchstens drei Darts überhaupt möglich?
const singles = [...Array.from({ length: 20 }, (_, i) => i + 1), 25];
const doubles = singles.map((n) => n * 2);
const triples = singles.filter((n) => n !== 25).map((n) => n * 3);
const darts = [0, ...singles, ...doubles, ...triples];

export type Out = 'single' | 'double';

/** Ein einzelner Dart: '0' (Miss) oder Feld mit S/D/T, z. B. 'S20', 'D25' (Bull), 'T19'. */
export type Dart = '0' | `${'S' | 'D' | 'T'}${number}`;

export function isDart(dart: string): dart is Dart {
  return dart === '0' || /^([SDT]([1-9]|1\d|20)|[SD]25)$/.test(dart);
}

export function dartPoints(dart: Dart): number {
  return dart === '0' ? 0 : { S: 1, D: 2, T: 3 }[dart[0] as 'S' | 'D' | 'T'] * Number(dart.slice(1));
}

/** So heisst ein Dart auf Handy und TV: 20, D20, T20, 25, Bull oder Miss. */
export const dartLabel = (dart: Dart) => (dart === '0' ? 'Miss' : dart === 'D25' ? 'Bull' : dart[0] === 'S' ? dart.slice(1) : dart);

/** Kleinste Anzahl Darts, mit der genau diese Punkte als Finish möglich sind, sonst null. */
export function minFinishDarts(points: number, out: Out): 1 | 2 | 3 | null {
  const last = out === 'double' ? doubles : darts.filter((d) => d > 0);
  if (last.includes(points)) return 1;
  if (last.some((l) => darts.includes(points - l))) return 2;
  if (last.some((l) => darts.some((d) => darts.includes(points - l - d)))) return 3;
  return null;
}

/** Ist das eine mögliche Summe einer Aufnahme (0 bis 180)? */
export function isPossibleTurn(points: number): boolean {
  return points === 0 || minFinishDarts(points, 'single') !== null;
}

// Felder für den Checkout-Vorschlag. "effort" sagt, wie ungern man das Feld wählt (klein = beliebt).
type Field = { points: number; label: string; effort: number };
const numbers = Array.from({ length: 20 }, (_, i) => 20 - i);
const singleFields: Field[] = [...numbers.map((n) => ({ points: n, label: `${n}`, effort: 0 })), { points: 25, label: '25', effort: 4 }];
const tripleFields: Field[] = numbers.map((n) => ({ points: n * 3, label: `T${n}`, effort: n >= 17 ? 21 - n : 25 - n }));
// Beliebte Doppel zuerst: Sie lassen sich nach einem Fehlwurf gut halbieren.
const doubleFields: Field[] = [
  ...[20, 16, 18, 12, 8, 10, 14, 4, 6, 15, 17, 19, 13, 11, 9, 7, 5, 2, 3, 1].map((n, rank) => ({ points: n * 2, label: `D${n}`, effort: rank })),
  { points: 50, label: 'Bull', effort: 14 },
];
const scoring = [...tripleFields, doubleFields[20], ...singleFields];

const known = new Map<string, string[] | null>();

/** Ein üblicher Weg, den Rest mit möglichst wenigen Darts zu beenden, sonst null. */
export function checkout(rest: number, out: Out): string[] | null {
  const key = `${out}${rest}`;
  let way = known.get(key);
  if (way === undefined) known.set(key, way = findCheckout(rest, out)); // jeder Rest wird nur einmal berechnet
  return way;
}

function findCheckout(rest: number, out: Out): string[] | null {
  const count = minFinishDarts(rest, out);
  if (!count) return null;
  const last = out === 'double' ? doubleFields : [...singleFields, ...doubleFields, ...tripleFields];
  let best: Field[] = [];
  let bestEffort = Infinity;
  const search = (way: Field[], left: number, effort: number) => {
    const isLast = way.length === count - 1;
    for (const field of isLast ? last : scoring) {
      const total = effort + field.effort;
      if (total >= bestEffort || (isLast ? field.points !== left : field.points >= left)) continue;
      if (isLast) [best, bestEffort] = [[...way, field], total];
      else search([...way, field], left - field.points, total);
    }
  };
  search([], rest, 0);
  return best.map((field) => field.label);
}
