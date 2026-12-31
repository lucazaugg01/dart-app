// Gemeinsam für Handy und TV: Wer mit wem spricht und wie eine Nachricht aussieht.
import { getState, type Config, type Match, type MatchState } from '../core/game.ts';

export const CAST_APP_ID = 'CBFF89FC';
export const CAST_NAMESPACE = 'urn:x-cast:dartscorer';

export type Board = MatchState & Pick<Config, 'startScore' | 'setsToWin' | 'legsPerSet' | 'palette'> & { turns: number };

/** board ist null, solange kein Spiel läuft. */
export type StateMessage = { type: 'state'; board: Board | null };

export function toBoard(match: Match | null): Board | null {
  if (!match) return null;
  const { startScore, setsToWin, legsPerSet, palette } = match.config;
  return { ...getState(match), startScore, setsToWin, legsPerSet, palette, turns: match.turns.length };
}
