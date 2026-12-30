// Gemeinsam für Handy und TV: Wer mit wem spricht und wie eine Nachricht aussieht.
import { getState, type Config, type Match, type MatchState } from '../core/game';

export const CAST_APP_ID = 'CBFF89FC';
export const CAST_NAMESPACE = 'urn:x-cast:dartscorer';

export type Board = MatchState & Pick<Config, 'startScore' | 'out' | 'setsToWin' | 'legsPerSet'> & { turns: number };

/** board ist null, solange kein Spiel läuft. */
export type StateMessage = { type: 'state'; board: Board | null };

export function toBoard(match: Match | null): Board | null {
  if (!match) return null;
  const { startScore, out, setsToWin, legsPerSet } = match.config;
  return { ...getState(match), startScore, out, setsToWin, legsPerSet, turns: match.turns.length };
}
