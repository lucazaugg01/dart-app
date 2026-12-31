import type { Match } from '../core/game';
import { restoreMatch } from '../core/restore';

// Das Handy hält den massgebenden Spielstand und speichert ihn nach jeder Änderung.
const KEY = 'dart.match';

export function loadMatch(): Match | null {
  try {
    return restoreMatch(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return null;
  }
}

export function saveMatch(match: Match | null) {
  if (match) localStorage.setItem(KEY, JSON.stringify(match));
  else localStorage.removeItem(KEY);
}
