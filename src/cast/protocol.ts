// Gemeinsam für Handy und TV: Wer mit wem spricht und wie eine Nachricht aussieht.
import { getState, type Match, type MatchState } from '../core/game';

export const CAST_APP_ID = 'CBFF89FC';
export const CAST_NAMESPACE = 'urn:x-cast:dartscorer';

export type Board = MatchState & { title: string; turns: number };

/** board ist null, solange kein Spiel läuft. */
export type StateMessage = { type: 'state'; board: Board | null };

export function toBoard(match: Match | null): Board | null {
  if (!match) return null;
  const { startScore, out, setsToWin, legsPerSet } = match.config;
  const sets = setsToWin === 1 ? '1 Set' : `${setsToWin} Sets`;
  const legs = legsPerSet === 1 ? '1 Leg' : `${legsPerSet} Legs`;
  return {
    ...getState(match),
    title: `${startScore} · ${out === 'double' ? 'Double' : 'Single'} Out · ${sets} zum Sieg · ${legs} pro Set`,
    turns: match.turns.length,
  };
}
