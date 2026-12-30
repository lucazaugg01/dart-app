// Was ist mit höchstens drei Darts überhaupt möglich?
const singles = [...Array.from({ length: 20 }, (_, i) => i + 1), 25];
const doubles = singles.map((n) => n * 2);
const triples = singles.filter((n) => n !== 25).map((n) => n * 3);
const darts = [0, ...singles, ...doubles, ...triples];

export type Out = 'single' | 'double';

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

// Namen der Felder für den Checkout-Vorschlag, hohe Felder zuerst.
type Field = [points: number, label: string];
const numbers = Array.from({ length: 20 }, (_, i) => 20 - i);
const singleFields: Field[] = [...numbers.map((n): Field => [n, `${n}`]), [25, '25']];
const doubleFields: Field[] = [...numbers.map((n): Field => [n * 2, `D${n}`]), [50, 'Bull']];
const tripleFields: Field[] = numbers.map((n): Field => [n * 3, `T${n}`]);
const scoring: Field[] = [...tripleFields, [50, 'Bull'], ...singleFields];

/** Ein Weg, den Rest mit möglichst wenigen Darts zu beenden, sonst null. */
export function checkout(rest: number, out: Out): string[] | null {
  const last = out === 'double' ? doubleFields : [...singleFields, ...doubleFields, ...tripleFields];
  for (const c of last) if (c[0] === rest) return [c[1]];
  for (const a of scoring) for (const c of last) if (a[0] + c[0] === rest) return [a[1], c[1]];
  for (const a of scoring) for (const b of scoring) for (const c of last) {
    if (a[0] + b[0] + c[0] === rest) return [a[1], b[1], c[1]];
  }
  return null;
}
