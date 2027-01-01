import { isDart, type Dart } from './darts.ts';
import { createMatch, play, type Config, type Match, type Turn } from './game.ts';
import { COLORS, MAX_PLAYERS, newPlayer, PALETTES, type Player } from './players.ts';

/** Prüft gespeicherte Einstellungen. Unbrauchbares ergibt null. Früher galt Out für alle Spieler (config.out). */
export function restoreConfig(config: any): Config | null {
  try {
    const { mode, startScore, legsPerSet, setsToWin, palette } = config;
    const count = (n: unknown) => Number.isInteger(n) && (n as number) > 0;
    if (mode !== undefined && mode !== 'cricket') return null;
    if (![301, 501].includes(startScore) || !count(legsPerSet) || !count(setsToWin)) return null;
    if (!config.players.length || config.players.length > MAX_PLAYERS) return null;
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
    return { ...(mode && { mode }), startScore, legsPerSet, setsToWin, players, palette: PALETTES.includes(palette) ? palette : 'spieler' };
  } catch {
    return null;
  }
}

/**
 * Macht aus gespeicherten Daten wieder ein Spiel, auch aus älteren Versionen der App. Unbrauchbares ergibt null.
 * Früher stand "kein Doppel" als doubleHit: false in der Aufnahme.
 */
export function restoreMatch(data: any): Match | null {
  try {
    const { turns, visit = [], first = 0 } = data;
    const config = restoreConfig(data.config);
    if (!config || (first !== null && !config.players[first])) return null;

    // Alles nochmals durchspielen: Eine unmögliche Aufnahme fällt so auf, statt später die App zu stören.
    let match = createMatch(config, first);
    const isVisit = (darts: Dart[]) => darts.length <= 3 && darts.every(isDart);
    for (const { points, darts, bust, doubleHit, thrown, out } of turns) {
      const turn: Turn = { points };
      if (darts) turn.darts = darts;
      if (bust || doubleHit === false) turn.bust = true;
      if (out === 'single' || out === 'double') turn.out = out;
      if (thrown) {
        if (!isVisit(thrown)) return null;
        turn.thrown = thrown;
      }
      match = play(match, turn);
    }
    return isVisit(visit) && !(first === null && visit.length) ? { ...match, visit } : null;
  } catch {
    return null;
  }
}
