import { useEffect, useRef, useState } from 'react';
import type { Board } from '../cast/protocol';

type View = { board: Board; rest: number[]; active: number; notice: string | null };

// Meldung in der Kopfzeile, nur bei besonderen Ereignissen.
function notice({ last, players }: Board): string | null {
  if (!last || last.result === 'score') return null;
  const name = players.find((p) => p.id === last.playerId)!.name;
  if (last.result === 'bust') return `Bust: ${name}`;
  if (last.result === 'leg') return `Leg für ${name}`;
  if (last.result === 'set') return `Set für ${name}`;
  return `${name} gewinnt das Spiel!`;
}

const settled = (board: Board): View => ({
  board, rest: board.players.map((p) => p.score), active: board.activeIndex, notice: notice(board),
});

const COUNT_MS = 1100;

// Nach einer neuen Aufnahme: herunterzählen, kurz stehen lassen, dann zum nächsten Spieler.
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
    const legOver = last.result === 'leg' || last.result === 'set';
    const from = before.players[thrower].score;
    const to = bust ? from : from - last.points;
    const start: View = { ...settled(before), active: thrower, notice: bust ? notice(board) : null };
    const withRest = (value: number) => start.rest.map((r, i) => (i === thrower ? value : r));
    setView(start);

    let frame = 0;
    let timer = 0;
    const begin = performance.now();
    const count = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - begin) / COUNT_MS));
      setView({ ...start, rest: withRest(Math.round(from - (from - to) * (1 - (1 - t) ** 3))) });
      if (t < 1) frame = requestAnimationFrame(count);
    };
    if (to !== from) frame = requestAnimationFrame(count);

    timer = window.setTimeout(() => {
      cancelAnimationFrame(frame);
      // Neue Statistik zeigen. Nach einem Leg bleibt die 0 stehen, bevor neu begonnen wird.
      setView({
        board: legOver ? before : board,
        rest: legOver ? withRest(0) : board.players.map((p) => p.score),
        active: thrower,
        notice: notice(board),
      });
      timer = window.setTimeout(() => setView(settled(board)), legOver ? 2200 : 700);
    }, to === from ? 900 : COUNT_MS + 100);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [board]);

  return view;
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

  const { players, title } = view.board;

  return (
    <div className="tv-board">
      <header>{view.notice ?? title}</header>
      <div className="tv-players">
        {players.map((player, i) => (
          <section key={player.id} className={`p${(i % 2) + 1} ${i === view.active ? 'on' : ''}`}>
            <div className="tv-name">
              <span className="tv-avatar">{player.name.charAt(0).toUpperCase()}</span>
              {player.name}
            </div>
            <div className="tv-score">{view.rest[i]}</div>
            <div className="tv-legs">Sets {player.sets} · Legs {player.legs}</div>
            <dl>
              <div><dt>Average</dt><dd>{player.average.toFixed(1)}</dd></div>
              <div><dt>Letzte</dt><dd>{player.lastScore ?? '–'}</dd></div>
              <div><dt>Darts</dt><dd>{player.legDarts}</dd></div>
              <div><dt>Höchste</dt><dd>{player.highest}</dd></div>
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}
