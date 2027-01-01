import { followCricket, noMarks, type Marks } from './cricket.ts';
import { dartPoints, isDart, isPossibleTurn, minFinishDarts, type Dart, type Out } from './darts.ts';
import type { Palette, Player } from './players.ts';

export type Config = {
  mode?: 'cricket'; // fehlt bei X01 (301/501), so bleiben gespeicherte Spiele gültig
  startScore: 301 | 501; // bei Cricket ohne Bedeutung
  legsPerSet: number;
  setsToWin: number;
  players: Player[];
  palette: Palette;
};

/**
 * Eine Aufnahme. darts zählt nur, wenn sie das Leg beendet.
 * bust: von Hand gemeldet, z. B. auf 0 ohne Doppel. thrown: die Darts, falls einzeln eingegeben.
 * Bei Cricket ist thrown immer dabei, points sind die dazugewonnenen Punkte.
 * out: Regel beim Eintragen, setzt play(). So ändert ein Wechsel mitten im Spiel nichts an früheren Aufnahmen.
 */
export type Turn = { points: number; darts?: 1 | 2 | 3; bust?: true; thrown?: Dart[]; out?: Out };

// Gespeichert werden nur Einstellungen und Aufnahmen. Alles andere wird daraus berechnet,
// darum geht "Rückgängig" auch über Spielerwechsel, Legs und Sets hinweg.
// visit sind die schon eingegebenen Darts der laufenden Aufnahme (nur bei Eingabe Dart für Dart).
// first ist der Spieler, der das erste Leg anwirft (Position in der Liste). null: Es wird noch ausgebullt.
export type Match = { config: Config; first: number | null; turns: Turn[]; visit: Dart[] };

/** Stand der laufenden Aufnahme. Bei bust gilt wieder der Rest von vorher. Bei Cricket ist rest der neue Punktestand, hits sind die Treffer. */
export type Visit = { darts: Dart[]; rest: number; points: number; result: 'open' | 'bust' | 'win'; hits?: number };

export type TurnResult = 'score' | 'bust' | 'leg' | 'set' | 'match';

// Bei Cricket zählen highest, average und lastScore Treffer statt Punkte; average ist also Treffer pro Aufnahme (MPR).
export type PlayerState = Player & {
  score: number; // Rest, bei Cricket die Punkte
  legs: number; // im laufenden Set
  legsWon: number; // im ganzen Spiel
  sets: number;
  highest: number;
  average: number;
  legDarts: number; // geworfene Darts im laufenden Leg
  lastScore: number | 'bust' | null; // letzte Aufnahme im laufenden Leg
  cricket?: { marks: Marks }; // nur bei Cricket: Treffer pro Feld im laufenden Leg
};

export type MatchState = {
  players: PlayerState[];
  activeIndex: number;
  starterIndex: number; // hat das laufende Leg angeworfen
  bullOff: boolean; // es ist noch offen, wer beginnt
  winnerId: string | null;
  last: { playerId: string; points: number; result: TurnResult; hits?: number } | null; // hits nur bei Cricket
  visit: Visit | null; // läuft gerade Dart für Dart; Rest und letzte Aufnahme des Werfers sind schon angepasst
};

export function createMatch(config: Config, first: number | null = 0): Match {
  return { config, first, turns: [], visit: [] };
}

/**
 * Legt nach dem Ausbullen die Wurfreihenfolge fest (Positionen in der Liste, der nächste am Bull zuerst).
 * Zu zweit behält jeder seine Seite, nur der Start ändert sich. Ab drei Spielern wird die Liste umgestellt.
 */
export function chooseOrder(match: Match, order: number[]): Match {
  const { players } = match.config;
  if (match.turns.length || match.visit.length) throw new Error('Das Spiel läuft schon.');
  if (order.length !== players.length || players.some((_, i) => !order.includes(i))) throw new Error('In der Reihenfolge fehlt jemand.');
  if (players.length <= 2) return { ...match, first: order[0] };
  return { ...match, config: { ...match.config, players: order.map((i) => players[i]) }, first: 0 };
}

/** Ergänzt eine angefangene Reihenfolge: Die übrigen folgen wie in der Liste, ab dem zuletzt Gewählten. */
export function completeOrder(picked: number[], count: number): number[] {
  const start = picked.length ? picked[picked.length - 1] + 1 : 0;
  const rest = Array.from({ length: count }, (_, i) => (start + i) % count).filter((i) => !picked.includes(i));
  return [...picked, ...rest];
}

/** true, wenn diese Punkte das Leg beenden können; dann braucht play() die Dartzahl oder bust. */
export function isFinishAttempt(match: Match, points: number): boolean {
  if (match.config.mode === 'cricket') return false;
  const player = thrower(match);
  return points === player.score && minFinishDarts(points, player.out) !== null;
}

/** Der Spieler am Wurf, mit dem Rest vor der laufenden Aufnahme. */
function thrower(match: Match): PlayerState {
  const state = getState({ ...match, visit: [] });
  return state.players[state.activeIndex];
}

/** Trägt eine ganze Aufnahme ein. Eine angefangene Eingabe Dart für Dart wird dadurch ersetzt. */
export function play(match: Match, turn: Turn): Match {
  if (match.first === null) throw new Error('Es ist noch offen, wer beginnt.');
  if (getState(match).winnerId) throw new Error('Das Spiel ist schon beendet.');
  if (match.config.mode === 'cricket') return playCricket(match, turn.thrown ?? []);
  if (!Number.isInteger(turn.points) || !isPossibleTurn(turn.points)) {
    throw new Error(`${turn.points} Punkte sind mit drei Darts nicht möglich.`);
  }
  const player = thrower(match);
  const out = turn.out ?? player.out;
  const needed = minFinishDarts(turn.points, out);
  if (!turn.bust && turn.points === player.score && needed !== null) {
    if (turn.darts === undefined) throw new Error('Angabe fehlt: Anzahl Darts.');
    if (turn.darts < needed) throw new Error(`Für ${turn.points} braucht es mindestens ${needed} Darts.`);
  }
  return { ...match, turns: [...match.turns, { ...turn, out }], visit: [] };
}

/** Cricket kennt nur einzelne Darts, die Punkte ergeben sich daraus. */
function playCricket(match: Match, thrown: Dart[]): Match {
  if (!thrown.length || thrown.length > 3 || !thrown.every(isDart)) throw new Error('Bei Cricket braucht es ein bis drei einzelne Darts.');
  const { darts, points } = getState({ ...match, visit: thrown }).visit!;
  if (darts.length < thrown.length) throw new Error('Nach dem Sieg zählt kein Dart mehr.');
  return { ...match, turns: [...match.turns, { points, thrown }], visit: [] };
}

/** Verfolgt eine Aufnahme Dart für Dart (X01). */
export function follow(rest: number, darts: Dart[], out: Out): Visit {
  let points = 0;
  for (const dart of darts) {
    points += dartPoints(dart);
    const left = rest - points;
    if (left === 0 && (out === 'single' || dart[0] === 'D')) return { darts, rest: 0, points, result: 'win' };
    if (left <= 0 || (out === 'double' && left === 1)) return { darts, rest, points, result: 'bust' };
  }
  return { darts, rest: rest - points, points, result: 'open' };
}

/** Fügt der laufenden Aufnahme einen Dart hinzu. Der Spieler wechselt erst mit endVisit(). */
export function throwDart(match: Match, dart: Dart): Match {
  if (match.first === null) throw new Error('Es ist noch offen, wer beginnt.');
  const { winnerId, visit } = getState(match);
  if (winnerId) throw new Error('Das Spiel ist schon beendet.');
  if (!isDart(dart)) throw new Error(`Das Feld ${dart} gibt es nicht.`);
  if (match.visit.length === 3 || (visit && visit.result !== 'open')) throw new Error('Die Aufnahme ist schon fertig.');
  return { ...match, visit: [...match.visit, dart] };
}

/** Schliesst die laufende Aufnahme ab. Nicht eingegebene Darts zählen als Miss. */
export function endVisit(match: Match): Match {
  const { visit } = getState(match);
  if (!visit) throw new Error('Es ist noch kein Dart eingegeben.');
  const turn: Turn = { points: visit.points, thrown: visit.darts };
  if (visit.result === 'bust') turn.bust = true;
  if (visit.result === 'win') turn.darts = visit.darts.length as 1 | 2 | 3;
  return play(match, turn);
}

/** Neue Einstellungen für das laufende Spiel. null, wenn sich dadurch der bisherige Spielstand ändern würde. */
export function changeConfig(match: Match, config: Config): Match | null {
  const standing = (m: Match) => {
    const { players, activeIndex, winnerId } = getState({ ...m, visit: [] });
    return JSON.stringify([players.map((p) => [p.id, p.score, p.legs, p.sets, p.legsWon, p.cricket]), activeIndex, winnerId]);
  };
  const changed = { ...match, config };
  const sameGame = config.mode === match.config.mode && config.startScore === match.config.startScore;
  return sameGame && standing(changed) === standing(match) ? changed : null;
}

/** Nimmt den letzten Dart zurück, wenn einzeln eingegeben wurde, sonst die letzte Aufnahme, ganz am Anfang die Wahl nach dem Ausbullen. */
export function undo(match: Match): Match {
  if (match.visit.length) return { ...match, visit: match.visit.slice(0, -1) };
  if (!match.turns.length) return match.config.players.length > 1 ? { ...match, first: null } : match;
  return { ...match, turns: match.turns.slice(0, -1), visit: match.turns.at(-1)?.thrown?.slice(0, -1) ?? [] };
}

export function getState({ config, first, turns, visit: darts }: Match): MatchState {
  const isCricket = config.mode === 'cricket';
  const startScore: number = isCricket ? 0 : config.startScore;
  const newCricket = () => (isCricket ? { cricket: { marks: noMarks() } } : {});
  // points und darts sind Summen über das ganze Spiel für den Average, bei Cricket in Treffern.
  const players = config.players.map((p) => ({
    ...p, ...newCricket() as Pick<PlayerState, 'cricket'>, score: startScore, legs: 0, legsWon: 0, sets: 0, highest: 0, average: 0, points: 0, darts: 0, legDarts: 0, lastScore: null as PlayerState['lastScore'],
  }));
  let activeIndex = first ?? 0;
  let legsPlayed = 0;
  let winnerId: string | null = null;
  let last: MatchState['last'] = null;

  const throwCricket = (darts: Dart[]) => {
    const side = (p: (typeof players)[number]) => ({ score: p.score, marks: p.cricket!.marks });
    const player = players[activeIndex];
    const { darts: counted, marks, score, hits, won } = followCricket(side(player), players.filter((p) => p !== player).map(side), darts);
    const points = score - player.score;
    player.score = score;
    player.cricket = { marks };
    player.lastScore = hits;
    return { darts: counted, points, hits, won };
  };

  for (const turn of turns) {
    const player = players[activeIndex];
    const hit = isCricket ? throwCricket(turn.thrown!) : null;
    const rest = player.score - turn.points;
    const out = turn.out ?? player.out;
    const finished = hit ? hit.won : !turn.bust && rest === 0 && minFinishDarts(turn.points, out) !== null;
    const bust = !hit && (turn.bust || rest < 0 || (rest === 0 && !finished) || (out === 'double' && rest === 1));

    const thrown = finished ? (hit ? hit.darts.length : turn.darts!) : 3;
    player.darts += thrown;
    player.legDarts += thrown;
    if (hit) {
      player.points += hit.hits;
      player.highest = Math.max(player.highest, hit.hits);
    } else {
      player.lastScore = bust ? 'bust' : turn.points;
      if (!bust) {
        player.points += turn.points;
        player.highest = Math.max(player.highest, turn.points);
        player.score = rest;
      }
    }

    let result: TurnResult = bust ? 'bust' : 'score';
    if (finished) {
      result = 'leg';
      player.legs += 1;
      player.legsWon += 1;
      if (player.legs === config.legsPerSet) {
        result = 'set';
        player.sets += 1;
        if (player.sets === config.setsToWin) {
          result = 'match';
          winnerId = player.id;
        }
      }
    }
    last = { playerId: player.id, points: turn.points, result, ...(hit && { hits: hit.hits }) };

    if (finished && !winnerId) {
      // Neues Leg: alle starten neu, der Anwurf wechselt. Nach einem Set beginnen die Legs bei 0.
      legsPlayed += 1;
      for (const p of players) {
        Object.assign(p, newCricket());
        p.score = startScore;
        p.legDarts = 0;
        p.lastScore = null;
        if (result === 'set') p.legs = 0;
      }
      activeIndex = ((first ?? 0) + legsPlayed) % players.length;
    } else if (!finished) {
      activeIndex = (activeIndex + 1) % players.length;
    }
  }

  let visit: Visit | null = null;
  if (darts.length && !winnerId) {
    const player = players[activeIndex];
    if (isCricket) {
      const { darts: thrown, points, hits, won } = throwCricket(darts);
      visit = { darts: thrown, rest: player.score, points, hits, result: won ? 'win' : 'open' };
    } else {
      visit = follow(player.score, darts, player.out);
      player.score = visit.rest;
      player.lastScore = visit.result === 'bust' ? 'bust' : visit.points;
    }
  }

  return {
    players: players.map(({ points, darts, ...p }) => ({ ...p, average: darts ? (points / darts) * 3 : 0 })),
    activeIndex,
    starterIndex: ((first ?? 0) + legsPlayed) % players.length,
    bullOff: first === null,
    winnerId,
    last,
    visit,
  };
}
