import { getState, type Match } from '../core/game';

// Das Handy hält den massgebenden Spielstand und speichert ihn nach jeder Änderung.
const KEY = 'dart.match';

export function loadMatch(): Match | null {
  try {
    const match = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Match | null;
    if (match) getState(match); // wirft, wenn die Daten unbrauchbar sind
    return match;
  } catch {
    return null;
  }
}

export function saveMatch(match: Match | null) {
  if (match) localStorage.setItem(KEY, JSON.stringify(match));
  else localStorage.removeItem(KEY);
}
