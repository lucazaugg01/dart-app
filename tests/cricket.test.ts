import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TARGETS } from '../src/core/cricket.ts';
import type { Dart } from '../src/core/darts.ts';
import { changeConfig, createMatch, endVisit, getState, isFinishAttempt, play, throwDart, undo, type Config, type Match } from '../src/core/game.ts';
import { defaultPlayers, newPlayer } from '../src/core/players.ts';
import { restoreConfig, restoreMatch } from '../src/core/restore.ts';

const config: Config = { mode: 'cricket', startScore: 501, legsPerSet: 2, setsToWin: 1, players: defaultPlayers, palette: 'spieler' };
const start = (count = 2, change: Partial<Config> = {}) => createMatch({ ...config, players: Array.from({ length: count }, (_, i) => newPlayer(i)), ...change });
/** Jeder Text ist eine Aufnahme, z. B. 'T20 S5 0'. */
const run = (match: Match, ...visits: string[]) =>
  visits.reduce<Match>((m, v) => endVisit((v.split(' ') as Dart[]).reduce(throwDart, m)), match);
const scores = (m: Match) => getState(m).players.map((p) => p.score);
const marks = (m: Match, player: number) => TARGETS.map((t) => getState(m).players[player].cricket!.marks[t]);
// Wer anwirft, schliesst alles in drei Aufnahmen: 20, 19, 18 / 17, 16, 15 / Bull.
const CLOSE = ['T20 T19 T18', 'T17 T16 T15', 'D25 S25'];
const legForStarter = (m: Match) => run(m, CLOSE[0], '0', CLOSE[1], '0', CLOSE[2]);

test('Cricket: Single, Double, Triple und Bull zählen 1, 2, 3; andere Felder nichts', () => {
  const m = run(start(), 'S20 D19 T18', 'S25 D25 T14');
  assert.deepEqual(marks(m, 0), [1, 2, 3, 0, 0, 0, 0]);
  assert.deepEqual(marks(m, 1), [0, 0, 0, 0, 0, 0, 3]);
  assert.deepEqual(scores(m), [0, 0]);
  assert.equal(getState(m).activeIndex, 0);
});

test('Cricket: Punkte gibt es erst nach dem Schliessen, auch mit demselben Dart', () => {
  assert.deepEqual(scores(run(start(), 'D20 T20')), [40, 0]); // 2 + 3 Treffer: einer schliesst, zwei zählen
  assert.deepEqual(scores(run(start(), 'D25 D25 D25')), [75, 0]);
});

test('Cricket: Punkte nur, solange ein Gegner das Feld offen hat', () => {
  assert.deepEqual(scores(run(start(), 'T20', 'T20', 'T20')), [0, 0]);
  const three = run(start(3), 'T20', 'T20', '0', 'S20');
  assert.deepEqual(scores(three), [20, 0, 0]); // der Dritte hat die 20 noch offen
  assert.deepEqual(scores(run(three, '0', 'T20', 'T20')), [20, 0, 0]);
});

test('Cricket: Treffer pro Aufnahme zählen nur, was etwas bringt', () => {
  const s = getState(run(start(), 'T20 T20 T20', 'T20 S20 S1', 'T20 S19 0'));
  assert.deepEqual(s.players.map((p) => [p.highest, p.average, p.lastScore]), [[9, 5, 1], [3, 3, 3]]);
  assert.deepEqual(s.last, { playerId: 'p1', points: 0, result: 'score', hits: 1 });
});

test('Cricket: alles geschlossen gewinnt das Leg, der nächste wirft an', () => {
  const s = getState(legForStarter(start()));
  assert.equal(s.last!.result, 'leg');
  assert.deepEqual(s.players.map((p) => p.legs), [1, 0]);
  assert.equal(s.activeIndex, 1);
  assert.deepEqual(s.players.map((p) => [p.score, p.legDarts]), [[0, 0], [0, 0]]);
  assert.deepEqual(s.players.map((p) => Object.values(p.cricket!.marks).every((n) => n === 0)), [true, true]);
  assert.equal(s.players[0].average, (21 / 8) * 3); // das Leg war nach 8 Darts fertig
});

test('Cricket: wer nach Punkten zurückliegt, muss erst aufholen', () => {
  const behind = run(start(), 'T20 T19 T18', 'T17 S17', CLOSE[1], '0', CLOSE[2]);
  assert.deepEqual(scores(behind), [0, 17]);
  assert.equal(getState(behind).players[0].legs, 0);
  assert.equal(getState(run(behind, '0', 'S15')).players[0].legs, 0); // 15 reichen nicht
  assert.equal(getState(run(behind, '0', 'S18')).players[0].legs, 1);
});

test('Cricket: Gleichstand nach Punkten reicht zum Sieg', () => {
  const level = run(start(), 'T17 S17', 'T19 S19', 'T18 S18', 'T16 S16', 'T20 T19 T16', '0');
  assert.deepEqual(scores(level), [35, 35]);
  assert.equal(getState(run(level, 'T15 D25')).players[0].legs, 0);
  assert.equal(getState(run(level, 'T15 D25 S25')).players[0].legs, 1);
});

test('Cricket: Match-Ende, danach geht nichts mehr', () => {
  const second = run(legForStarter(start()), '0'); // Spieler 2 wirft an
  const won = legForStarter(second);
  assert.equal(getState(won).winnerId, 'p1');
  assert.throws(() => throwDart(won, 'S20'), /beendet/);
});

test('Cricket: nach dem Sieg zählt kein Dart mehr', () => {
  const ready = throwDart(throwDart(run(start(), CLOSE[0], '0', CLOSE[1], '0'), 'D25'), 'S25');
  assert.equal(getState(ready).visit!.result, 'win');
  assert.throws(() => throwDart(ready, 'S20'), /fertig/);
  assert.throws(() => play(ready, { points: 0, thrown: ['D25', 'S25', 'S20'] }), /Nach dem Sieg/);
});

test('Cricket: laufende Aufnahme ist sofort sichtbar, Zurück nimmt den letzten Dart', () => {
  const two = throwDart(throwDart(start(), 'T20'), 'D20');
  assert.deepEqual(getState(two).visit, { darts: ['T20', 'D20'], rest: 40, points: 40, hits: 5, result: 'open' });
  assert.deepEqual(scores(two), [40, 0]);
  assert.equal(getState(two).activeIndex, 0);
  assert.deepEqual(scores(undo(two)), [0, 0]);
  assert.deepEqual(undo(endVisit(two)).visit, ['T20']);
  const leg = legForStarter(start());
  assert.deepEqual(marks(undo(leg), 0), [3, 3, 3, 3, 3, 3, 2]); // auch über das Leg-Ende zurück
});

test('Cricket: eine Gesamtsumme gibt es nicht', () => {
  assert.throws(() => play(start(), { points: 60 }), /einzelne Darts/);
  assert.throws(() => play(start(), { points: 0, thrown: ['T25'] }), /einzelne Darts/);
  assert.equal(isFinishAttempt(start(), 0), false);
});

test('Cricket allein: schliessen ohne Punkte', () => {
  const m = run(start(1), 'T20 T20', CLOSE[1]);
  assert.deepEqual(scores(m), [0]);
  assert.equal(getState(run(m, 'T19 T18 D25', 'S25')).players[0].legs, 1);
});

test('Cricket: gespeicherter Stand bleibt beim Laden gleich', () => {
  const m = throwDart(run(legForStarter(start(3)), 'T20 T20', '0'), 'D25');
  const loaded = restoreMatch(JSON.parse(JSON.stringify(m)));
  assert.deepEqual(loaded, m);
  assert.deepEqual(getState(loaded!), getState(m));
  assert.equal(restoreMatch({ ...m, turns: [{ points: 60 }] }), null);
  assert.equal(restoreConfig({ ...config, mode: 'golf' }), null);
});

test('Cricket: Einstellungen ändern den Stand nicht, die Spielart bleibt fest', () => {
  const m = run(start(), 'T20 T20', 'T19');
  const renamed = changeConfig(m, { ...m.config, players: m.config.players.map((p) => ({ ...p, name: 'Neu', out: 'single' as const })) });
  assert.deepEqual(scores(renamed!), scores(m));
  const { mode, ...x01 } = m.config;
  assert.equal(changeConfig(m, x01), null);
});
