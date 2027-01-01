import type { Dart } from './darts.ts';

/** Die Felder bei Cricket. 25 ist das Bull: aussen 1 Treffer (S25), Bullseye 2 (D25). */
export const TARGETS = [20, 19, 18, 17, 16, 15, 25] as const;
export type Target = (typeof TARGETS)[number];

/** Treffer pro Feld, höchstens 3. Mit 3 ist das Feld geschlossen. */
export type Marks = Record<Target, number>;
export const noMarks = (): Marks => ({ 15: 0, 16: 0, 17: 0, 18: 0, 19: 0, 20: 0, 25: 0 });

type Side = { score: number; marks: Marks };

/**
 * Wirft diese Darts für einen Spieler und gibt seinen neuen Stand zurück. Nach dem Sieg zählt kein Dart mehr,
 * darts enthält nur die gezählten. hits sind die Treffer, die etwas brachten (Feld schliessen oder Punkte).
 */
export function followCricket(player: Side, others: Side[], thrown: Dart[]) {
  const marks = { ...player.marks };
  const darts: Dart[] = [];
  let { score } = player;
  let hits = 0;
  let won = false;
  for (const dart of thrown) {
    if (won) break;
    darts.push(dart);
    const target = TARGETS.find((t) => t === Number(dart.slice(1)));
    if (!target) continue;
    for (let i = { S: 1, D: 2, T: 3 }[dart[0] as 'S' | 'D' | 'T']; i > 0; i--) {
      if (marks[target] < 3) marks[target] += 1;
      else if (others.some((o) => o.marks[target] < 3)) score += target;
      else break; // überall geschlossen: bringt nichts mehr
      hits += 1;
    }
    won = TARGETS.every((t) => marks[t] === 3) && others.every((o) => o.score <= score);
  }
  return { darts, marks, score, hits, won };
}
