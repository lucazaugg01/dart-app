import { createMatch, endVisit, play, throwDart, type Match, type Turn } from './game.ts';
import { COLORS, newPlayer, PALETTES, type Player } from './players.ts';

/**
 * Macht aus gespeicherten Daten wieder ein Spiel, auch aus älteren Versionen der App. Unbrauchbares ergibt null.
 * Früher galt Out für alle Spieler (config.out), und "kein Doppel" stand als doubleHit: false in der Aufnahme.
 */
export function restoreMatch(data: any): Match | null {
  try {
    const { config, turns, visit = [] } = data;
    const { startScore, legsPerSet, setsToWin } = config;
    const count = (n: unknown) => Number.isInteger(n) && (n as number) > 0;
    if (![301, 501].includes(startScore) || !count(legsPerSet) || !count(setsToWin) || !config.players.length) return null;

    const players = config.players.map((p: any, i: number): Player => {
      if (typeof p.id !== 'string' || typeof p.name !== 'string') throw new Error('Spieler unlesbar');
      const out = p.out ?? config.out;
      return {
        id: p.id,
        name: p.name,
        color: COLORS.includes(p.color) ? p.color : newPlayer(i).color,
        out: out === 'single' ? 'single' : 'double',
        input: p.input === 'darts' ? 'darts' : 'total',
      };
    });

    // Alles nochmals durchspielen: Eine unmögliche Aufnahme fällt so auf, statt später die App zu stören.
    let match = createMatch({
      startScore, legsPerSet, setsToWin, players,
      palette: PALETTES.includes(config.palette) ? config.palette : 'spieler',
    });
    for (const { points, darts, bust, doubleHit, thrown } of turns) {
      const turn: Turn = { points };
      if (darts) turn.darts = darts;
      if (bust || doubleHit === false) turn.bust = true;
      match = thrown ? endVisit(thrown.reduce(throwDart, match)) : play(match, turn);
    }
    for (const dart of visit) match = throwDart(match, dart);
    return match;
  } catch {
    return null;
  }
}
