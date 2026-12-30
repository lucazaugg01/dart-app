import { isPossibleTurn, minFinishDarts, type Out } from './darts.ts';
import type { Player } from './players.ts';

export type Config = {
  startScore: 301 | 501;
  out: Out;
  legsPerSet: number;
  setsToWin: number;
  players: Player[];
};

/** Eine Aufnahme. darts und doubleHit zählen nur, wenn sie auf 0 führt. */
export type Turn = { points: number; darts?: 1 | 2 | 3; doubleHit?: boolean };

// Gespeichert werden nur Einstellungen und Aufnahmen. Alles andere wird daraus berechnet,
// darum geht "Rückgängig" auch über Spielerwechsel, Legs und Sets hinweg.
export type Match = { config: Config; turns: Turn[] };

export type TurnResult = 'score' | 'bust' | 'leg' | 'set' | 'match';

export type PlayerState = Player & {
  score: number;
  legs: number;
  sets: number;
  highest: number;
  average: number;
  legDarts: number; // geworfene Darts im laufenden Leg
  lastScore: number | null; // letzte Aufnahme im laufenden Leg, Bust zählt 0
};

export type MatchState = {
  players: PlayerState[];
  activeIndex: number;
  winnerId: string | null;
  last: { playerId: string; points: number; result: TurnResult } | null;
};

export function createMatch(config: Config): Match {
  return { config, turns: [] };
}

/** true, wenn die Oberfläche nach Dartzahl (und Doppel) fragen muss. */
export function isFinishAttempt(match: Match, points: number): boolean {
  const state = getState(match);
  return points === state.players[state.activeIndex].score && minFinishDarts(points, match.config.out) !== null;
}

export function play(match: Match, turn: Turn): Match {
  if (getState(match).winnerId) throw new Error('Das Spiel ist schon beendet.');
  if (!Number.isInteger(turn.points) || !isPossibleTurn(turn.points)) {
    throw new Error(`${turn.points} Punkte sind mit drei Darts nicht möglich.`);
  }
  if (isFinishAttempt(match, turn.points)) {
    if (match.config.out === 'double' && turn.doubleHit === undefined) {
      throw new Error('Angabe fehlt: Wurde ein Doppel getroffen?');
    }
    if (turn.doubleHit !== false) {
      const needed = minFinishDarts(turn.points, match.config.out)!;
      if (turn.darts === undefined) throw new Error('Angabe fehlt: Anzahl Darts.');
      if (turn.darts < needed) throw new Error(`Für ${turn.points} braucht es mindestens ${needed} Darts.`);
    }
  }
  return { ...match, turns: [...match.turns, turn] };
}

export function undo(match: Match): Match {
  return { ...match, turns: match.turns.slice(0, -1) };
}

export function getState({ config, turns }: Match): MatchState {
  const players = config.players.map((p) => ({
    ...p, score: config.startScore as number, legs: 0, sets: 0, highest: 0, average: 0, points: 0, darts: 0, legDarts: 0, lastScore: null as number | null,
  }));
  let activeIndex = 0;
  let legsPlayed = 0;
  let winnerId: string | null = null;
  let last: MatchState['last'] = null;

  for (const turn of turns) {
    const player = players[activeIndex];
    const rest = player.score - turn.points;
    const finished = rest === 0 && minFinishDarts(turn.points, config.out) !== null
      && (config.out === 'single' || turn.doubleHit === true);
    const bust = rest < 0 || (rest === 0 && !finished) || (config.out === 'double' && rest === 1);

    const thrown = finished ? turn.darts! : 3;
    player.darts += thrown;
    player.legDarts += thrown;
    player.lastScore = bust ? 0 : turn.points;
    if (!bust) {
      player.points += turn.points;
      player.highest = Math.max(player.highest, turn.points);
      player.score = rest;
    }

    let result: TurnResult = bust ? 'bust' : 'score';
    if (finished) {
      result = 'leg';
      player.legs += 1;
      if (player.legs === config.legsPerSet) {
        result = 'set';
        player.sets += 1;
        if (player.sets === config.setsToWin) {
          result = 'match';
          winnerId = player.id;
        }
      }
    }
    last = { playerId: player.id, points: turn.points, result };

    if (finished && !winnerId) {
      // Neues Leg: alle starten neu, der Anwurf wechselt. Nach einem Set beginnen die Legs bei 0.
      legsPlayed += 1;
      for (const p of players) {
        p.score = config.startScore;
        p.legDarts = 0;
        p.lastScore = null;
        if (result === 'set') p.legs = 0;
      }
      activeIndex = legsPlayed % players.length;
    } else if (!finished) {
      activeIndex = (activeIndex + 1) % players.length;
    }
  }

  return {
    players: players.map(({ points, darts, ...p }) => ({ ...p, average: darts ? (points / darts) * 3 : 0 })),
    activeIndex,
    winnerId,
    last,
  };
}
