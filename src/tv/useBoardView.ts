import { useEffect, useRef, useState } from 'react';
import type { Board } from '../cast/protocol';

/** Ansage über das ganze Bild. */
export type Moment = { title: string; text: string; playerIndex: number; ms: number; long?: boolean }; // ms: so lange zu sehen, long: langer Titel (180), kleinere Schrift
export type Count = { from: number; to: number };
/** Was der TV gerade zeigt. who: Spieler mit der breiten Seite, bleibt beim Herunterzählen beim Werfer. intro: Zeichentrick vor dem Ausbullen. */
export type View = { board: Board; who: number; count: Count | null; moment: Moment | null; intro?: boolean };

export const COUNT_MS = 700;
const GAME_SHOT_MS = 4000;
const MAX_SCORE_MS = 1500; // 180 und Nine Marks: kurz, weil das Leg weitergeht
const COVERED_MS = 450; // so lange braucht die Ansage, bis sie das Bild ganz verdeckt

const settled = (board: Board): View => ({ board, who: board.activeIndex, count: null, moment: null });

function momentFor({ last, players }: Board): Moment | null {
  if (!last) return null;
  const playerIndex = players.findIndex((p) => p.id === last.playerId);
  const { name } = players[playerIndex];
  if (last.result === 'leg' || last.result === 'set') {
    return { title: 'Game Shot', text: last.hits === undefined ? `${name} · ${last.points}` : name, playerIndex, ms: GAME_SHOT_MS };
  }
  // Bei Cricket zählen die Treffer: Dreimal T20 kann dort auch 180 Punkte geben.
  if (last.hits === 9) return { title: 'Nine Marks', text: name, playerIndex, ms: MAX_SCORE_MS };
  if (last.hits === undefined && last.result === 'score' && last.points === 180) return { title: 'One hundred and eighty', text: name, playerIndex, ms: MAX_SCORE_MS, long: true };
  return null;
}

type Step = { after: number; view: View };

/** Ablauf vom alten zum neuen Stand. Der erste Schritt gilt sofort. */
export function plan(before: Board | null, board: Board, calm = false): Step[] {
  const now = [{ after: 0, view: settled(board) }];
  if (board.bullOff) {
    // Mit "Zurück" direkt nach der Wahl kommt man nochmals hierher, dann ohne Film.
    const back = before && !before.bullOff && before.turns === 0;
    return [{ after: 0, view: { ...settled(board), intro: !calm && !back } }];
  }
  if (!before || board.winnerId) return now;
  const who = before.activeIndex;
  const from = before.players[who].score;
  const to = board.players[who]?.score;

  // Ein einzelner Dart: herunterzählen, der Werfer bleibt.
  const darts = (b: Board) => b.visit?.darts.length ?? 0;
  if (board.turns === before.turns && darts(board) === darts(before) + 1) {
    if (calm || from === to) return now;
    return [{ after: 0, view: { ...settled(board), count: { from, to } } }, { after: COUNT_MS + 80, view: settled(board) }];
  }

  // Alles ausser genau einer neuen Aufnahme (Rückgängig, neu verbunden) zeigt direkt den neuen Stand.
  if (board.turns !== before.turns + 1) return now;

  const moment = momentFor(board);
  if (moment) {
    // Der Seitenwechsel läuft erst unter der fertigen Ansage, damit sich nicht beides gleichzeitig bewegt.
    return [
      { after: 0, view: { ...settled(before), moment } },
      { after: COVERED_MS, view: { ...settled(board), moment } },
      { after: moment.ms, view: settled(board) },
    ];
  }
  if (calm || before.visit) return now; // einzelne Darts sind schon heruntergezählt
  return [{ after: 0, view: { board, who, count: { from, to }, moment: null } }, { after: COUNT_MS + 80, view: settled(board) }];
}

export function useBoardView(board: Board | null): View | null {
  const [view, setView] = useState<View | null>(null);
  const previous = useRef<Board | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const before = previous.current;
    // Das Handy schickt nach einem Unterbruch denselben Stand nochmals: Ablauf nicht stören.
    if (JSON.stringify(before) === JSON.stringify(board)) return;
    previous.current = board;
    timers.current.forEach(clearTimeout);
    if (!board) return setView(null);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const [first, ...later] = plan(before, board, calm);
    setView(first.view);
    timers.current = later.map((step) => window.setTimeout(() => setView(step.view), step.after));
  }, [board]);

  return view;
}
