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
