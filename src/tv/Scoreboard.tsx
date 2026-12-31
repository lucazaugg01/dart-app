import { useEffect, useRef, useState } from 'react';
import type { Board } from '../cast/protocol';
import { checkout } from '../core/darts';

type View = { board: Board; rest: number[]; active: number; notice: string | null; counting?: boolean };

// Meldung an der Stelle des Checkouts, nur bei besonderen Ereignissen.
function notice({ last, players }: Board): string | null {
  if (!last || last.result === 'score') return null;
  const name = players.find((p) => p.id === last.playerId)!.name;
  if (last.result === 'bust') return `Bust: ${name}`;
  if (last.result === 'leg') return `Leg für ${name}`;
  if (last.result === 'set') return `Set für ${name}`;
  return `${name} gewinnt`;
}

// Im Ruhezustand bleibt nur die Siegmeldung stehen.
const settled = (board: Board): View => ({
  board, rest: board.players.map((p) => p.score), active: board.activeIndex,
  notice: board.winnerId ? notice(board) : null,
});

// Alter Stand, aber mit dem gerade gewonnenen Leg oder Set als Punkt.
function withWin(board: Board, index: number, result: string): Board {
  const players = board.players.map((p, i) =>
    i !== index ? p : result === 'set' ? { ...p, sets: p.sets + 1, legs: board.legsPerSet } : { ...p, legs: p.legs + 1 });
  return { ...board, players };
}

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
    const start: View = { ...settled(before), active: thrower, notice: bust ? notice(board) : null, counting: to !== from };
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
        board: legOver ? withWin(before, thrower, last.result) : board,
        rest: legOver ? withRest(0) : board.players.map((p) => p.score),
        active: thrower,
        notice: notice(board),
      });
      timer = window.setTimeout(() => setView(settled(board)), legOver || bust ? 2200 : 1100);
    }, to === from ? 100 : COUNT_MS + 100);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [board]);

  return view;
}

// Feste Fläche wie im Entwurf, auf den Bildschirm vergrössert. So bleibt auch auf 4:3 alles sichtbar.
const WIDTH = 1280;
const HEIGHT = 720;
const BIG = 2.117; // die breite Seite im Verhältnis zu einer schmalen

function useScale() {
  const fit = () => Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT);
  const [scale, setScale] = useState(fit);
  useEffect(() => {
    const resize = () => setScale(fit());
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  return scale;
}

const move = (x: number) => ({ transform: `translate3d(${x}px, 0, 0)` });

function Dots({ filled, total }: { filled: number; total: number }) {
  return (
    <span className="dots">
      {Array.from({ length: total }, (_, i) => <i key={i} className={i < filled ? 'full' : ''} />)}
    </span>
  );
}

export function Scoreboard({ board }: { board: Board | null }) {
  const view = useAnimatedBoard(board);
  const scale = useScale();
  const stage = { transform: `translate(-50%, -50%) scale(${scale})` };

  if (!view) {
    return (
      <div className="tv-stage tv-wait" style={stage}>
        <h1>Dart-Scorer</h1>
        <p>Starte das Spiel auf dem Handy.</p>
      </div>
    );
  }

  const { players, startScore, out, setsToWin, legsPerSet } = view.board;
  const small = WIDTH / (players.length - 1 + BIG);
  const big = WIDTH - small * (players.length - 1);
  const left = (i: number) => i * small + (i > view.active ? big - small : 0);
  const activeLeft = left(view.active);
  const rest = view.rest[view.active];
  // Beim Herunterzählen kein Vorschlag, sonst flackert er bei jeder Zahl.
  const way = view.notice || view.counting ? null : checkout(rest, out);

  return (
    <div className="tv-stage" style={stage}>
      {players.slice(1).map((p, i) => <div key={p.id} className="split" style={move(left(i + 1))} />)}

      {/* Neuer Schlüssel pro Werfer: Linie und Skala ziehen sich neu auf. */}
      <div key={`line${view.active}`} className="stretch line" style={{ left: activeLeft, width: big }} />
      <div key={`scale${view.active}`} className="stretch scale" style={{ left: activeLeft + 44 }} />
      <div className="needle" style={move(activeLeft + 44 + (1 - rest / startScore) * 780)} />

      <div className="checkout" style={{ left: activeLeft + 44 }}>
        {view.notice && <em>{view.notice}</em>}
        {way && (
          <>
            <small>Checkout</small>
            {way.map((dart, i) => <b key={i}>{dart}</b>)}
          </>
        )}
      </div>

      {players.map((player, i) => {
        const on = i === view.active;
        const stats: [string, string | number][] = [
          ['Average', player.average.toFixed(1)],
          ['Letzte', player.lastScore ?? '–'],
          ['Darts', player.legDarts],
        ];
        return (
          <div key={player.id} className={on ? 'on' : 'off'}>
            <div className="head" style={{ transform: on ? `translate3d(${left(i)}px, 0, 0) scale(1)` : `translate3d(${left(i) + 20}px, 14px, 0) scale(0.6)` }}>
              <div className="name">{player.name}</div>
              <div className="rest">{view.rest[i]}</div>
            </div>
            <div className="wide" style={{ left: left(i), width: big }}>
              <div className="legs">
                Sets<Dots filled={player.sets} total={setsToWin} />
                Legs<Dots filled={player.legs} total={legsPerSet} />
              </div>
              <div className="row">
                {stats.map(([label, value]) => <div key={label}><small>{label}</small><b>{value}</b></div>)}
              </div>
            </div>
            <div className="narrow" style={{ left: left(i) + 38, width: small - 78 }}>
              <div>Sets<Dots filled={player.sets} total={setsToWin} /></div>
              <div>Legs<Dots filled={player.legs} total={legsPerSet} /></div>
              {stats.map(([label, value]) => <div key={label}>{label}<b>{value}</b></div>)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
