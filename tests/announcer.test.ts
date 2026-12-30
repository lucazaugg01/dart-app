import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { clipFor } from '../src/audio/announcer.ts';
import type { Board } from '../src/cast/protocol.ts';
import { isPossibleTurn } from '../src/core/darts.ts';

const board = (turns: number, result: string, points: number) => ({ turns, last: { result, points } }) as unknown as Board;

test('jede neue Aufnahme wird genau einmal angesagt', () => {
  const before = board(1, 'score', 60);
  assert.equal(clipFor(before, board(2, 'score', 140)), '140');
  assert.equal(clipFor(before, board(2, 'bust', 100)), '0');
  assert.equal(clipFor(before, board(2, 'leg', 40)), 'leg');
  assert.equal(clipFor(before, before), null); // erneut gesendet
  assert.equal(clipFor(board(2, 'score', 140), before), null); // Rückgängig
  assert.equal(clipFor(null, before), null); // erste Verbindung
});

test('für jede mögliche Ansage gibt es eine Datei', () => {
  const clips = [...Array.from({ length: 181 }, (_, n) => n).filter(isPossibleTurn).map(String), 'leg', 'set', 'match'];
  for (const clip of clips) assert.ok(existsSync(`public/sounds/george/${clip}.m4a`), clip);
});
