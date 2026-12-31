import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkout, isPossibleTurn, minFinishDarts, type Dart } from '../src/core/darts.ts';
import { changeConfig, chooseOrder, completeOrder, createMatch, endVisit, getState, isFinishAttempt, play, throwDart, undo, type Config, type Match, type Turn } from '../src/core/game.ts';
import { addPlayer, COLORS, defaultPlayers, newPlayer } from '../src/core/players.ts';
import { restoreConfig, restoreMatch } from '../src/core/restore.ts';

const config: Config = { startScore: 301, legsPerSet: 2, setsToWin: 2, players: defaultPlayers, palette: 'spieler' };
const start = (change: Partial<Config> = {}) => createMatch({ ...config, ...change });
const run = (match: Match, ...turns: (number | Turn)[]) =>
  turns.reduce<Match>((m, t) => play(m, typeof t === 'number' ? { points: t } : t), match);
const finish: Turn = { points: 121, darts: 3 };
const throwAll = (match: Match, ...darts: Dart[]) => darts.reduce(throwDart, match);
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
  for (const turn of [{ points: 140 }, { points: 120 }, { points: 121, bust: true }]) {
    const s = getState(run(at121, turn));
    assert.equal(s.players[0].score, 121);
    assert.equal(s.last?.result, 'bust');
    assert.equal(s.players[0].lastScore, 'bust');
    assert.equal(s.activeIndex, 1);
  }
});

test('Single Out: Rest 1 ist erlaubt, Finish ohne Doppel auch', () => {
  const single = run(start({ players: defaultPlayers.map((p) => ({ ...p, out: 'single' })) }), 180, 0, 120, 0);
  assert.equal(getState(single).players[0].score, 1);
  assert.equal(getState(run(single, { points: 1, darts: 1 })).last?.result, 'leg');
});

test('Finish verlangt die nötigen Angaben', () => {
  const at121 = run(start(), 180, 0);
  assert.equal(isFinishAttempt(at121, 121), true);
  assert.throws(() => run(at121, 121), /Anzahl Darts/);
  assert.throws(() => run(at121, { points: 121, darts: 2 }), /mindestens 3/);
});

test('Legs, Sets, Anwurfwechsel und Sieg', () => {
  let m = legForStarter(start());
  let s = getState(m);
  assert.equal(s.last?.result, 'leg');
  assert.deepEqual([s.activeIndex, s.starterIndex], [1, 1]);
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
  assert.deepEqual(s.players.map((p) => p.legsWon), [4, 0]);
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
  const players = [0, 1, 2, 3].map(newPlayer);
  assert.equal(getState(run(start({ players }), 60, 60)).activeIndex, 2);
  assert.equal(getState(run(start({ players }), 60, 60, 60, 60)).activeIndex, 0);
  assert.equal(new Set(players.map((p) => p.color)).size, 4);
  assert.equal(getState(run(start({ players: [newPlayer(0)] }), 60, 60)).players[0].score, 181);
});

test('Out gilt pro Spieler', () => {
  const players = [defaultPlayers[0], { ...defaultPlayers[1], out: 'single' as const }];
  const m = run(start({ players }), 180, 180, 120, 120); // beide lassen Rest 1
  assert.deepEqual(getState(m).players.map((p) => p.score), [121, 1]);
  assert.equal(getState(run(m, 0, { points: 1, darts: 1 })).last?.result, 'leg');
});

test('Dart für Dart: Rest läuft mit, gewechselt wird erst am Schluss', () => {
  let m = throwAll(start(), 'T20', 'S5');
  let s = getState(m);
  assert.deepEqual([s.players[0].score, s.players[0].lastScore, s.activeIndex, s.visit?.result], [236, 65, 0, 'open']);
  assert.equal(s.players[0].legDarts, 0); // zählt erst nach dem Abschluss
  m = endVisit(m); // dritter Dart fehlt und zählt als Miss
  s = getState(m);
  assert.deepEqual([s.players[0].score, s.players[0].legDarts, s.activeIndex, s.visit], [236, 3, 1, null]);
  assert.throws(() => endVisit(m), /noch kein Dart/);
  assert.throws(() => throwAll(m, 'T25'), /gibt es nicht/);
  assert.throws(() => throwAll(m, '0', '0', '0', '0'), /schon fertig/);
});

test('Dart für Dart: Finish und Bust', () => {
  const at121 = run(start(), 180, 0);
  const won = endVisit(throwAll(at121, 'T20', 'T11', 'D14'));
  assert.equal(getState(won).last?.result, 'leg');

  const at40 = run(start(), 180, 0, 81, 0);
  const early = throwAll(at40, 'D20');
  assert.equal(getState(early).visit?.result, 'win');
  assert.throws(() => throwAll(early, 'S1'), /schon fertig/);
  assert.equal(endVisit(early).turns.at(-1)?.darts, 1);

  const busts: Dart[][] = [['S20', 'S20'], ['T20'], ['T13']]; // kein Doppel, zu viel, Rest 1
  for (const darts of busts) {
    const m = throwAll(at40, ...darts);
    assert.equal(getState(m).visit?.result, 'bust');
    assert.equal(getState(m).players[0].score, 40);
    const s = getState(endVisit(m));
    assert.deepEqual([s.players[0].score, s.last?.result, s.activeIndex], [40, 'bust', 1]);
  }
  const single = { ...at40, config: { ...config, players: defaultPlayers.map((p) => ({ ...p, out: 'single' as const })) } };
  assert.equal(getState(throwAll(single, 'S20', 'S20')).visit?.result, 'win');
});

test('Rückgängig nimmt bei einzelnen Darts nur den letzten Dart zurück', () => {
  const two = throwAll(start(), 'T20', 'S5');
  assert.deepEqual(undo(two).visit, ['T20']);
  assert.deepEqual(undo(endVisit(two)), throwAll(start(), 'T20'));
});

test('eine Gesamtsumme ersetzt eine angefangene Aufnahme', () => {
  const s = getState(run(throwAll(start(), 'T20'), 100));
  assert.deepEqual([s.players[0].score, s.visit], [201, null]);
});

test('gespeicherter Stand bleibt beim Laden gleich', () => {
  let m = endVisit(throwAll(start(), 'T20', 'S5'));
  m = throwAll(run(m, 100, { points: 60, bust: true }), 'T19');
  assert.deepEqual(restoreMatch(JSON.parse(JSON.stringify(m))), m);
});

test('Spielstand der alten App wird übernommen', () => {
  const old = {
    config: { startScore: 301, out: 'double', legsPerSet: 2, setsToWin: 1, players: [{ id: 'p1', name: 'Lena' }, { id: 'p2', name: 'Marco' }] },
    turns: [{ points: 180 }, { points: 0 }, { points: 121, doubleHit: false }, { points: 60 }, { points: 121, darts: 3, doubleHit: true }],
  };
  const m = restoreMatch(old)!;
  assert.deepEqual(m.config.players.map((p) => [p.name, p.color, p.out, p.input]), [['Lena', 'blau', 'double', 'total'], ['Marco', 'rot', 'double', 'total']]);
  assert.deepEqual(getState(m).players.map((p) => p.legs), [1, 0]);
  assert.equal(getState(undo(undo(undo(m)))).last?.points, 0);
  assert.equal(restoreMatch({ ...old, config: { ...old.config, out: 'single' } , turns: [] })!.config.players[1].out, 'single');
});

test('unbrauchbare Spielstände ergeben kein Spiel statt eines Absturzes', () => {
  const good = JSON.parse(JSON.stringify(throwAll(start(), 'T20')));
  const bad = [null, 5, 'x', [], {}, { config: {} }, { ...good, turns: null }, { ...good, turns: [{ points: 179 }] }, { ...good, visit: ['T25'] },
    { ...good, turns: [{ points: 5, thrown: ['X9'] }] }, { ...good, config: { ...good.config, players: [] } }, { ...good, config: { ...good.config, legsPerSet: 0 } }];
  for (const data of bad) assert.equal(restoreMatch(data), null, JSON.stringify(data));
  assert.notEqual(restoreMatch(good), null);
});

test('Spieler hinzufügen: freie Farbe und Kennung, Einstellungen vom letzten', () => {
  const second = { ...newPlayer(1), color: 'gruen' as const, out: 'single' as const, input: 'darts' as const };
  const list = addPlayer([second]);
  assert.deepEqual(list[1], { id: 'p1', name: '', color: 'blau', out: 'single', input: 'darts' });
  const four = addPlayer(addPlayer(list));
  assert.equal(new Set(four.map((p) => p.id)).size, 4);
  assert.equal(new Set(four.map((p) => p.color)).size, 4);
});

test('gespeicherte Einstellungen: gute bleiben, unbrauchbare ergeben null', () => {
  assert.deepEqual(restoreConfig(JSON.parse(JSON.stringify(config))), config);
  for (const bad of [null, 'x', {}, { ...config, startScore: 7 }, { ...config, players: [0, 1, 2, 3, 4].map(newPlayer) }]) assert.equal(restoreConfig(bad), null);
});

test('Einstellungen im laufenden Spiel: der Stand bleibt', () => {
  const single = defaultPlayers.map((p) => ({ ...p, out: 'single' as const, name: 'Neu', color: 'braun' as const, input: 'darts' as const }));
  const m = run(start(), 180, 0, { points: 120 }, 0); // Rest 1 mit Double Out: Bust, Rest 121
  const changed = changeConfig(m, { ...config, players: single })!;
  assert.deepEqual(getState(changed).players.map((p) => [p.name, p.score]), [['Neu', 121], ['Neu', 301]]);
  assert.equal(getState(run(changed, { points: 120 })).players[0].score, 1); // ab jetzt gilt Single Out
  assert.deepEqual(restoreMatch(JSON.parse(JSON.stringify(changed))), changed);

  // Zurück auf Double Out: ein mit Single Out gewonnenes Leg bleibt gewonnen.
  const won = run(changed, { points: 120 }, 0, { points: 1, darts: 1 });
  assert.equal(getState(changeConfig(won, config)!).players[0].legsWon, 1);
});

test('Einstellungen im laufenden Spiel: Legs und Sets nur, wenn es zum Stand passt', () => {
  const m = legForStarter(start()); // 1 Leg gewonnen, 2 Legs pro Set, 2 Sets
  assert.equal(changeConfig(m, { ...config, legsPerSet: 1 }), null);
  assert.equal(changeConfig(m, { ...config, legsPerSet: 5 })?.config.legsPerSet, 5);
  assert.equal(changeConfig(m, { ...config, setsToWin: 1 })?.config.setsToWin, 1);
  assert.equal(changeConfig(m, { ...config, startScore: 501 }), null);
  const set = run(m, 0, 180, 0, finish); // erstes Set gewonnen
  assert.equal(changeConfig(set, { ...config, legsPerSet: 3 }), null);
  assert.equal(changeConfig(set, { ...config, setsToWin: 1 }), null);
  assert.ok(changeConfig(set, { ...config, setsToWin: 3 }));
});

test('Out-Wechsel mitten in einer Aufnahme übersteht Neuladen', () => {
  const single = { ...config, players: defaultPlayers.map((p) => ({ ...p, out: 'single' as const })) };
  const m = throwAll(run(createMatch(single), 180, 0, 100, 0), 'S20', '0'); // Rest 1, mit Double Out wäre das Bust
  const changed = changeConfig(m, config)!;
  assert.equal(getState(changed).visit?.result, 'bust');
  assert.deepEqual(restoreMatch(JSON.parse(JSON.stringify(changed))), changed);
});

test('Ausbullen: wer am nächsten ist, beginnt; danach wechselt der Anwurf', () => {
  const open = createMatch(config, null);
  assert.equal(getState(open).bullOff, true);
  assert.throws(() => run(open, 60), /wer beginnt/);
  assert.throws(() => throwAll(open, 'T20'), /wer beginnt/);
  assert.throws(() => chooseOrder(open, [1, 1]), /fehlt jemand/);

  const m = chooseOrder(open, [1, 0]);
  assert.deepEqual([getState(m).activeIndex, getState(m).starterIndex, getState(m).bullOff], [1, 1, false]);
  const next = getState(legForStarter(m)); // Spieler 2 gewinnt, jetzt wirft Spieler 1 an
  assert.deepEqual([next.players[1].legs, next.activeIndex, next.starterIndex], [1, 0, 0]);
  assert.throws(() => chooseOrder(run(m, 60), [0, 1]), /läuft schon/);

  assert.deepEqual(undo(m), open); // falsch getippt: nochmals wählen
  assert.deepEqual(undo(run(m, 60)), m);
  const alone = createMatch({ ...config, players: [newPlayer(0)] });
  assert.equal(undo(alone), alone);
  for (const match of [open, m, run(m, 60)]) assert.deepEqual(restoreMatch(JSON.parse(JSON.stringify(match))), match);
  assert.equal(restoreMatch({ ...m, first: 5 }), null);
});

test('jede Farbe hat Farbwerte, pro Spieler und einfarbig', () => {
  const css = readFileSync('src/theme.css', 'utf8');
  for (const color of COLORS) {
    assert.ok(css.includes(`[data-pal=spieler] [data-c=${color}]`), color);
    assert.ok(css.includes(`[data-pal=${color}] {`), color);
  }
});

test('Ausbullen zu viert: geworfen wird in der Reihenfolge der Treffer', () => {
  const open = createMatch({ ...config, players: [0, 1, 2, 3].map(newPlayer) }, null);
  let m = chooseOrder(open, [2, 0, 3, 1]);
  const order: string[] = [];
  for (let i = 0; i < 5; i++) {
    const s = getState(m);
    order.push(s.players[s.activeIndex].id);
    m = run(m, 60);
  }
  assert.deepEqual(order, ['p3', 'p1', 'p4', 'p2', 'p3']);
  assert.throws(() => chooseOrder(open, [2, 0, 3]), /fehlt jemand/);
  assert.deepEqual(completeOrder([2, 0, 3], 4), [2, 0, 3, 1]);
  assert.deepEqual(completeOrder([2], 4), [2, 3, 0, 1]);
  assert.deepEqual(completeOrder([], 3), [0, 1, 2]);
});
