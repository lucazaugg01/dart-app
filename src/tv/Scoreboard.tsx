import { memo, useLayoutEffect, useRef } from 'react';
import type { Board } from '../cast/protocol';
import { TARGETS } from '../core/cricket';
import { checkout, dartLabel } from '../core/darts';
import { MarkIcon } from '../MarkIcon';
import { BullOff } from './BullOff';
import { Disc, DiscPicture } from './Disc';
import { COUNT_MS, useBoardView, type Count, type View } from './useBoardView';

/** Checkout-Vorschlag für den Werfer, falls er mit den übrigen Darts noch möglich ist. */
function wayOf({ board, count }: View): string[] {
  const player = board.players[board.activeIndex];
  if (count || player.score > 170 || (board.visit && board.visit.result !== 'open')) return [];
  const way = checkout(player.score, player.out);
  return way && way.length <= 3 - (board.visit?.darts.length ?? 0) ? way : [];
}

// Die grosse Zahl schreibt ihren Text selbst: Beim Herunterzählen muss React so nichts neu zeichnen.
const Rest = memo(function Rest({ value, count, className = 'big' }: { value: number; count: Count | null; className?: string }) {
  const element = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const show = (n: number) => { element.current!.textContent = String(n); };
    if (!count) return show(value);
    const { from, to } = count;
    show(from);
    if (from === to) return;
    let frame = 0;
    let shown = from;
    const begin = performance.now(); // nicht erst beim ersten Bild, sonst reicht die Zeit bei Verspätung nicht
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - begin) / COUNT_MS);
      const next = Math.round(from + (to - from) * (1 - (1 - t) ** 2));
      if (next !== shown) show(shown = next);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, count]);
  return <div className={className} ref={element} />;
});

function Won({ count, total }: { count: number; total: number }) {
  if (total > 4) return <>{count}/{total}</>; // so viele Punkte hätten keinen Platz
  return <span className="tally">{Array.from({ length: total }, (_, i) => <i key={i} className={i < count ? 'won' : ''} />)}</span>;
}

// Breite der Werferseite und der übrigen Seiten in Prozent, je nach Anzahl Spieler. Gehört zu .s1 bis .s4 in tv.css.
const WIDTHS: Record<number, [number, number]> = { 1: [100, 60], 2: [66, 34], 3: [54, 23], 4: [46, 18] };

function Play({ view }: { view: View }) {
  const { board, who, count } = view;
  const { players } = board;
  const [wide, narrow] = WIDTHS[players.length];
  return (
    <div className={`st s${players.length}`}>
      {players.map((p, i) => {
        const on = i === who;
        const way = on ? wayOf(view) : [];
        return (
          <section key={p.id} data-c={p.color} className={on ? 'sp on' : 'sp'} style={{ transform: `translateX(${i * narrow + (i > who ? wide - narrow : 0)}rem)` }}>
            <div className="in">
              <div className="who"><span>{p.name}</span>{i === board.starterIndex && <i />}</div>
              <Rest value={p.score} count={on ? count : null} />
              <div className="stats">
                <div><small>Average</small><strong>{p.average.toFixed(1)}</strong></div>
                <div><small>Letzte</small><strong>{p.lastScore === 'bust' ? <span className="bust">Bust</span> : p.lastScore ?? '–'}</strong></div>
                <div><small>Legs</small><strong><Won count={p.legs} total={board.legsPerSet} /></strong></div>
                <div><small>Sets</small><strong><Won count={p.sets} total={board.setsToWin} /></strong></div>
              </div>
            </div>
            <div className="aim">
              <Disc way={way.join(' ')} />
              <div className="chips">{way.map((dart, k) => <span key={k}>{dart}</span>)}</div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** Cricket-Tafel: zu zweit stehen die Felder in der Mitte, sonst links. Der Werfer bekommt nur die kräftige Farbe. */
function CricketPlay({ view }: { view: View }) {
  const { board, who, count } = view;
  const { players } = board;
  const closedByAll = TARGETS.map((t) => players.every((p) => p.cricket!.marks[t] === 3));
  const row = (i: number) => (closedByAll[i] ? 'row dead' : 'row');
  const columns = players.map((p, i) => (
    <section key={p.id} data-c={p.color} className={i === who ? 'col on' : 'col'}>
      <div className="top">
        <div className="who"><span>{p.name}</span>{i === board.starterIndex && <i />}</div>
        <div className="sum-up">
          <Rest className="pts" value={p.score} count={i === who ? count : null} />
          <dl>
            <div><dt>Legs</dt><dd><Won count={p.legs} total={board.legsPerSet} /></dd></div>
            {board.setsToWin > 1 && <div><dt>Sets</dt><dd><Won count={p.sets} total={board.setsToWin} /></dd></div>}
            <div><dt>MPR</dt><dd>{p.average.toFixed(1)}</dd></div>
          </dl>
        </div>
      </div>
      {/* Neuer Schlüssel pro Treffer: So springt nur das geänderte Zeichen kurz ins Bild. */}
      {TARGETS.map((t, k) => <div key={t} className={row(k)}><MarkIcon key={p.cricket!.marks[t]} hits={p.cricket!.marks[t]} /></div>)}
    </section>
  ));
  columns.splice(players.length === 2 ? 1 : 0, 0, (
    <div key="nums" className="nums">
      <div className="top" />
      {TARGETS.map((t, k) => <div key={t} className={row(k)}><span>{t === 25 ? 'Bull' : t}</span></div>)}
    </div>
  ));
  return (
    <div className={`cr c${players.length}`}>
      <div className="cols">{columns}</div>
      <div className="thrown">
        {[0, 1, 2].map((i) => {
          const dart = board.visit?.darts[i];
          return <span key={i} className={dart && 'hit'}>{dart && dartLabel(dart)}</span>;
        })}
      </div>
    </div>
  );
}

function Summary({ board }: { board: Board }) {
  const isCricket = board.players[0].cricket !== undefined;
  const winner = board.players.find((p) => p.id === board.winnerId)!;
  return (
    <div className="full sum" data-c={winner.color}>
      <DiscPicture />
      <small>Match gewonnen</small>
      <h1>{winner.name}</h1>
      <table>
        <thead><tr><th>Spieler</th><th>Legs</th><th>Sets</th><th>{isCricket ? 'MPR' : 'Average'}</th><th>{isCricket ? 'Meiste Treffer' : 'Beste Aufnahme'}</th></tr></thead>
        <tbody>
          {board.players.map((p) => (
            <tr key={p.id} className={p === winner ? 'won' : ''}>
              <td>{p.name}</td><td>{p.legsWon}</td><td>{p.sets}</td><td>{p.average.toFixed(1)}</td><td>{p.highest}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Scoreboard({ board }: { board: Board | null }) {
  const view = useBoardView(board);
  if (!view) {
    return (
      <div className="tv" data-pal="spieler">
        <div className="full wait"><DiscPicture /><h1>Oche</h1><p>Starte das Spiel auf dem Handy</p></div>
      </div>
    );
  }
  const { moment } = view;
  return (
    <div className="tv" data-pal={view.board.palette}>
      {view.board.bullOff ? <BullOff intro={view.intro === true} /> : view.board.winnerId ? <Summary board={view.board} /> : view.board.players[0].cricket ? <CricketPlay view={view} /> : <Play key={view.board.players.length} view={view} />}
      {moment && (
        <div className="full moment" data-c={view.board.players[moment.playerIndex].color}>
          <DiscPicture />
          <div className="pop">
            <h1 className={moment.long ? 'long' : ''}>{moment.title}</h1>
            <svg viewBox="0 0 460 24" preserveAspectRatio="none" aria-hidden="true">
              <path strokeWidth="4" d="M4 9C120 3 300 12 456 5" /><path strokeWidth="2" d="M30 19C160 13 310 21 430 15" />
            </svg>
            <p>{moment.text}</p>
          </div>
        </div>
      )}
    </div>
  );
}
