import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkout, isPossibleTurn, minFinishDarts } from '../src/core/darts.ts';
import { createMatch, getState, isFinishAttempt, play, undo, type Config, type Match, type Turn } from '../src/core/game.ts';
import { defaultPlayers } from '../src/core/players.ts';

const config: Config = { startScore: 301, out: 'double', legsPerSet: 2, setsToWin: 2, players: defaultPlayers };
const start = (change: Partial<Config> = {}) => createMatch({ ...config, ...change });
const run = (match: Match, ...turns: (number | Turn)[]) =>
  turns.reduce<Match>((m, t) => play(m, typeof t === 'number' ? { points: t } : t), match);
const finish: Turn = { points: 121, darts: 3, doubleHit: true };
// Wer anwirft, hat nach 180 noch 121 und checkt in der zweiten Aufnahme.
const legForStarter = (m: Match) => run(m, 180, 0, finish);

test('Rest, Spielerwechsel, Average und höchste Aufnahme', () => {
  const s = getState(run(start(), 100, 45));
  assert.deepEqual(s.players.map((p) => p.score), [201, 256]);
  assert.equal(s.activeIndex, 0);
  assert.equal(s.players[0].average, 100);
  assert.equal(s.players[1].highest, 45);
});

test('geworfene Darts und letzte Aufnahme pro Leg', () => {
  const s = getState(run(start(), 180, 45));
  assert.deepEqual(s.players.map((p) => [p.legDarts, p.lastScore]), [[3, 180], [3, 45]]);
  const next = getState(legForStarter(start()));
  assert.deepEqual(next.players.map((p) => [p.legDarts, p.lastScore]), [[0, null], [0, null]]);
});

test('unmögliche Summen werden abgelehnt', () => {
  for (const points of [179, 178, 176, 175, 173, 172, 169, 166, 163, 181, -1, 1.5]) {
    assert.throws(() => run(start(), points), /nicht möglich/);
  }
  assert.equal([...Array(181).keys()].filter(isPossibleTurn).length, 172);
});

test('Finish-Möglichkeiten', () => {
  assert.equal(minFinishDarts(170, 'double'), 3);
  assert.equal(minFinishDarts(50, 'double'), 1);
  assert.equal(minFinishDarts(100, 'double'), 2);
  assert.equal(minFinishDarts(159, 'double'), null);
  assert.equal(minFinishDarts(180, 'single'), 3);
});

test('Checkout-Vorschlag', () => {
  assert.deepEqual(checkout(170, 'double'), ['T20', 'T20', 'Bull']);
  assert.deepEqual(checkout(40, 'double'), ['D20']);
  assert.deepEqual(checkout(18, 'single'), ['18']);
  assert.equal(checkout(159, 'double'), null);
  // Übliche Wege statt nur rechnerisch richtiger.
  assert.deepEqual(checkout(60, 'double'), ['20', 'D20']);
  assert.deepEqual(checkout(64, 'double'), ['T16', 'D8']);
  assert.deepEqual(checkout(100, 'double'), ['T20', 'D20']);
  for (let rest = 41; rest <= 170; rest++) assert.doesNotMatch(checkout(rest, 'double')?.at(-1) ?? '', /^D[123]$/, `${rest}`);
  // Jeder Vorschlag ergibt genau den Rest und endet bei Double Out auf einem Doppel.
  const value = (label: string) => label === 'Bull' ? 50 : Number(label.replace(/\D/, '')) * ({ D: 2, T: 3 }[label[0]] ?? 1);
  for (const out of ['single', 'double'] as const) {
    for (let rest = 1; rest <= 180; rest++) {
      const way = checkout(rest, out);
      if (!way) continue;
      assert.equal(way.reduce((sum, label) => sum + value(label), 0), rest);
      if (out === 'double') assert.match(way.at(-1)!, /^(D|Bull)/);
    }
  }
  // Für jeden beendbaren Rest gibt es einen Vorschlag mit der kleinsten Dartzahl.
  for (const out of ['single', 'double'] as const) {
    for (let rest = 1; rest <= 180; rest++) assert.equal(checkout(rest, out)?.length ?? null, minFinishDarts(rest, out), `${rest} ${out}`);
  }
});

test('Bust: zu viel, Rest 1 oder kein Doppel setzt zurück', () => {
  const at121 = run(start(), 180, 0);
  for (const turn of [{ points: 140 }, { points: 120 }, { points: 121, doubleHit: false }]) {
    const s = getState(run(at121, turn));
    assert.equal(s.players[0].score, 121);
    assert.equal(s.last?.result, 'bust');
    assert.equal(s.activeIndex, 1);
  }
});

test('Single Out: Rest 1 ist erlaubt, Finish ohne Doppel auch', () => {
  const single = run(start({ out: 'single' }), 180, 0, 120, 0);
  assert.equal(getState(single).players[0].score, 1);
  assert.equal(getState(run(single, { points: 1, darts: 1 })).last?.result, 'leg');
});

test('Finish verlangt die nötigen Angaben', () => {
  const at121 = run(start(), 180, 0);
  assert.equal(isFinishAttempt(at121, 121), true);
  assert.throws(() => run(at121, 121), /Doppel/);
  assert.throws(() => run(at121, { points: 121, doubleHit: true }), /Anzahl Darts/);
  assert.throws(() => run(at121, { points: 121, doubleHit: true, darts: 2 }), /mindestens 3/);
});

test('Legs, Sets, Anwurfwechsel und Sieg', () => {
  let m = legForStarter(start());
  let s = getState(m);
  assert.equal(s.last?.result, 'leg');
  assert.equal(s.activeIndex, 1);
  assert.deepEqual(s.players.map((p) => p.score), [301, 301]);

  m = run(m, 0, 180, 0, finish); // Spieler 1 gewinnt als Zweiter
  s = getState(m);
  assert.equal(s.last?.result, 'set');
  assert.deepEqual(s.players.map((p) => [p.legs, p.sets]), [[0, 1], [0, 0]]);
  assert.equal(s.activeIndex, 0);

  m = legForStarter(m);
  m = run(m, 0, 180, 0, finish);
  s = getState(m);
  assert.equal(s.winnerId, 'p1');
  assert.equal(s.last?.result, 'match');
  assert.throws(() => run(m, 60), /beendet/);
});

test('Rückgängig geht über Spielerwechsel und Leg-Ende hinaus', () => {
  const before = run(start(), 180, 0);
  assert.deepEqual(getState(undo(run(before, finish))), getState(before));
  assert.equal(getState(undo(undo(before))).players[0].score, 301);
  assert.equal(undo(start()).turns.length, 0);
});

test('mehr als 2 Spieler sind möglich', () => {
  const players = [...defaultPlayers, { id: 'p3', name: 'Spieler 3' }];
  assert.equal(getState(run(start({ players }), 60, 60)).activeIndex, 2);
});
