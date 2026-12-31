import type { Config, Match } from '../core/game';
import { restoreConfig, restoreMatch } from '../core/restore';

// Das Handy hält den massgebenden Spielstand und speichert ihn nach jeder Änderung.
const MATCH = 'dart.match';
const CONFIG = 'dart.config';

function load(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function save(key: string, value: unknown) {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch {
    // Speicher voll oder gesperrt: Das Spiel läuft trotzdem weiter.
  }
}

export const loadMatch = (): Match | null => restoreMatch(load(MATCH));
export const saveMatch = (match: Match | null) => save(MATCH, match);
export const loadConfig = (): Config | null => restoreConfig(load(CONFIG));
export const saveConfig = (config: Config) => save(CONFIG, config);
