import type { Out } from './darts.ts';

export const COLORS = ['blau', 'rot', 'gruen', 'violett', 'tuerkis', 'orange', 'pink', 'grau'] as const;
export type Color = (typeof COLORS)[number];

/** Farbstil: jeder Spieler in seiner Farbe oder alles in einem Ton. */
export const PALETTES = ['spieler', 'blau', 'rot', 'gruen', 'schiefer'] as const;
export type Palette = (typeof PALETTES)[number];

/** Eingabe auf dem Handy: Summe der Aufnahme oder jeder Dart einzeln. */
export type InputMode = 'total' | 'darts';

export type Player = { id: string; name: string; color: Color; out: Out; input: InputMode };

/** Neuer Spieler an dieser Stelle der Liste (0 = erster), mit den üblichen Einstellungen. */
export const newPlayer = (index: number): Player => ({
  id: `p${index + 1}`, name: `Spieler ${index + 1}`, color: COLORS[index % COLORS.length], out: 'double', input: 'total',
});

// Die erste Testversion hat 2 Spieler. Weitere kommen einfach in die Liste.
export const defaultPlayers: Player[] = [newPlayer(0), newPlayer(1)];
