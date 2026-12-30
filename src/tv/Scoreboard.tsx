import { useEffect, useRef, useState } from 'react';
import type { Board } from '../cast/protocol';
import { FlipNumber } from './FlipNumber';

type View = { board: Board; rest: number[]; active: number; flash: string | null };

const settled = (board: Board): View => ({
  board, rest: board.players.map((p) => p.score), active: board.activeIndex, flash: null,
});

const STEPS = 8;
const STEP_MS = 140;

// Zeigt nach einer neuen Aufnahme nacheinander: Punkte, Herunterzählen, neuer Stand.
function useAnimatedBoard(board: Board | null) {
  const [view, setView] = useState<View | null>(null);
  const previous = useRef<Board | null>(null);

  useEffect(() => {
    const before = previous.current;
    previous.current = board;
    if (!board) return setView(null);

    const last = board.last;
    // Nur bei genau einer neuen Aufnahme animieren, nicht bei Rückgängig oder Wiederverbinden.
    if (!before || !last || board.turns !== before.turns + 1) return setView(settled(board));

    const thrower = before.activeIndex;
    const bust = last.result === 'bust';
    const from = before.players[thrower].score;
    const to = bust ? from : from - last.points;
    const start = { ...settled(before), active: thrower };
    const timers: number[] = [];
    const at = (ms: number, next: View) => timers.push(window.setTimeout(() => setView(next), ms));

    setView({ ...start, flash: bust ? 'Bust' : String(last.points) });
    let time = 1500;
    at(time, start);
    if (to !== from) {
      for (let step = 1; step <= STEPS; step++) {
        const value = Math.round(from - ((from - to) * step) / STEPS);
        at((time += STEP_MS), { ...start, rest: start.rest.map((r, i) => (i === thrower ? value : r)) });
      }
    }
    // Nach einem Leg bleibt die 0 kurz stehen, bevor neu begonnen wird.
    at(time + (last.result === 'leg' || last.result === 'set' ? 2000 : 600), settled(board));
    return () => timers.forEach(clearTimeout);
  }, [board]);

  return view;
}

function message(board: Board) {
  const { last, players } = board;
  if (!last) return 'Game on!';
  const name = players.find((p) => p.id === last.playerId)!.name;
  if (last.result === 'bust') return `Bust: ${name}`;
  if (last.result === 'leg') return `Leg für ${name}`;
  if (last.result === 'set') return `Set für ${name}`;
  return `${players[board.activeIndex].name} ist dran`;
}

export function Scoreboard({ board }: { board: Board | null }) {
  const view = useAnimatedBoard(board);

  if (!view) {
    return (
      <div className="tv-wait">
        <h1>Dart-Scorer</h1>
        <p>Starte das Spiel auf dem Handy.</p>
      </div>
    );
  }

  const { players, title, winnerId } = view.board;
  const winner = players.find((p) => p.id === winnerId);
  const done = !view.flash && view.rest.every((r, i) => r === players[i].score);

  return (
    <div className="tv-board">
      <header>{title}</header>
      <div className="tv-players">
        {players.map((player, i) => (
          <section key={player.id} className={`p${(i % 2) + 1} ${i === view.active ? 'on' : ''}`}>
            <div className="tv-name">
              <span className="tv-avatar">{player.name.charAt(0).toUpperCase()}</span>
              {player.name}
            </div>
            <FlipNumber value={view.rest[i]} />
            <div className="tv-legs">Sets {player.sets} · Legs {player.legs}</div>
            <dl>
              <div><dt>Average</dt><dd>{player.average.toFixed(1)}</dd></div>
              <div><dt>Letzte</dt><dd>{player.lastScore ?? '–'}</dd></div>
              <div><dt>Darts</dt><dd>{player.legDarts}</dd></div>
              <div><dt>Höchste</dt><dd>{player.highest}</dd></div>
            </dl>
            {view.flash && i === view.active && <div className="tv-flash">{view.flash}</div>}
          </section>
        ))}
      </div>
      <footer>{winner && done ? `${winner.name} gewinnt das Spiel!` : done ? message(view.board) : ' '}</footer>
    </div>
  );
}
