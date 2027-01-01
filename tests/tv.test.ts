import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toBoard } from '../src/cast/protocol.ts';
import type { Dart } from '../src/core/darts.ts';
import { chooseOrder, createMatch, endVisit, play, throwDart, type Match } from '../src/core/game.ts';
import { defaultPlayers } from '../src/core/players.ts';
import { plan } from '../src/tv/useBoardView.ts';

const start = createMatch({ startScore: 301, legsPerSet: 2, setsToWin: 1, players: defaultPlayers, palette: 'spieler' });
const steps = (before: Match, after: Match) => plan(toBoard(before), toBoard(after)!).map(({ view }) => [view.who, view.count, view.moment?.title ?? null]);

test('Aufnahme: zuerst herunterzählen, dann wechseln', () => {
  assert.deepEqual(steps(start, play(start, { points: 60 })), [[0, { from: 301, to: 241 }, null], [1, null, null]]);
  assert.deepEqual(steps(start, play(start, { points: 60, bust: true })), [[0, { from: 301, to: 301 }, null], [1, null, null]]);
});

test('Dart für Dart: jeder Dart zählt herunter, am Schluss nur noch wechseln', () => {
  const one = throwDart(start, 'T20');
  assert.deepEqual(steps(start, one), [[0, { from: 301, to: 241 }, null], [0, null, null]]);
  assert.deepEqual(steps(one, throwDart(one, '0')), [[0, null, null]]);
  assert.deepEqual(steps(one, endVisit(one)), [[1, null, null]]);
});

test('Ansagen: 180 und gewonnenes Leg, nicht beim Match-Ende', () => {
  const m180 = play(start, { points: 180 });
  assert.deepEqual(steps(start, m180).map((s) => s[2]), ['One hundred and eighty', 'One hundred and eighty', null]);
  const before = play(m180, { points: 0 });
  const ends = (a: Match, b: Match) => plan(toBoard(a), toBoard(b)!).at(-1)!.after;
  assert.equal(ends(start, m180), 1500);
  assert.equal(ends(before, play(before, { points: 121, darts: 3 })), 4000);
  assert.equal(steps(before, play(before, { points: 121, darts: 3 }))[0][2], 'Game Shot');
  const short = { ...before, config: { ...before.config, legsPerSet: 1 } };
  assert.deepEqual(steps(short, play(short, { points: 121, darts: 3 })), [[0, null, null]]);
});

test('Rückgängig und erste Verbindung zeigen sofort den Stand', () => {
  assert.deepEqual(steps(play(start, { points: 60 }), start), [[0, null, null]]);
  assert.equal(plan(null, toBoard(start)!).length, 1);
});

test('Film vor dem Ausbullen: bei neuem Spiel, nicht nach Zurück', () => {
  const open = createMatch(start.config, null);
  const intro = (before: Match | null, calm = false) => plan(toBoard(before), toBoard(open)!, calm)[0].view.intro;
  assert.equal(intro(null), true);
  assert.equal(intro(play(start, { points: 60 })), true); // Revanche oder Neustart
  assert.equal(intro(chooseOrder(open, [1, 0])), false);
  assert.equal(intro(null, true), false);
});

test('Cricket: Punkte zählen hoch, Nine Marks statt 180, Game Shot ohne Punkte', () => {
  const cricket = createMatch({ ...start.config, mode: 'cricket' });
  const visit = (m: Match, ...darts: Dart[]) => darts.reduce(throwDart, m);
  const three = visit(cricket, 'T20', 'T20', 'T20');
  assert.deepEqual(steps(visit(cricket, 'T20'), visit(cricket, 'T20', 'T20')), [[0, { from: 0, to: 60 }, null], [0, null, null]]);
  assert.deepEqual(steps(cricket, visit(cricket, 'T20')), [[0, null, null]]); // nur geschlossen, keine Punkte
  assert.deepEqual(steps(three, endVisit(three)).map((s) => s[2]), ['Nine Marks', 'Nine Marks', null]);
  // Dreimal T20 auf die schon geschlossene 20 gibt 180 Punkte: auch das sind Nine Marks.
  const again = visit(endVisit(visit(endVisit(three), '0')), 'T20', 'T20', 'T20');
  assert.equal(toBoard(endVisit(again))!.last!.points, 180);
  assert.equal(steps(again, endVisit(again))[0][2], 'Nine Marks');
  const ready = visit(endVisit(visit(endVisit(visit(endVisit(visit(endVisit(three), '0')), 'T19', 'T18', 'T17')), '0')), 'T16', 'T15', 'D25');
  const shot = visit(endVisit(visit(endVisit(ready), '0')), 'S25');
  const [{ view }] = plan(toBoard(shot), toBoard(endVisit(shot))!);
  assert.deepEqual([view.moment!.title, view.moment!.text], ['Game Shot', 'Spieler 1']);
});
