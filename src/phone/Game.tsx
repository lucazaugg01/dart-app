import { useEffect, useRef, useState } from 'react';
import type { Cast } from '../cast/useCast';
import { MarkIcon } from '../MarkIcon';
import { TARGETS, type Target } from '../core/cricket';
import { checkout, dartLabel, isPossibleTurn, minFinishDarts, type Dart } from '../core/darts';
import { chooseOrder, completeOrder, createMatch, endVisit, getState, play, throwDart, undo, type Config, type Match, type MatchState, type PlayerState, type Turn } from '../core/game';
import { BackIcon, CastIcon, CastNotice, Choice, Sheet } from './ui';

type Props = { match: Match; cast: Cast; onChange: (match: Match) => void; onSettings: () => void; onQuit: () => void };

/** Neues Spiel. Allein gibt es nichts auszubullen. */
export const newMatch = (config: Config) => createMatch(config, config.players.length > 1 ? null : 0);

/** Was passiert mit dieser Eingabe? ok: Enter ist möglich, error: Text in Rot. */
function judge(entry: string, player: PlayerState): { text: string; ok?: boolean; error?: boolean; wins?: boolean } {
  if (entry === '') return { text: 'Punkte eingeben' };
  const points = Number(entry);
  const left = player.score - points;
  if (points > 180) return { error: true, text: 'Maximal 180' };
  if (!isPossibleTurn(points)) return { error: true, text: `${points} geht mit drei Darts nicht` };
  if (left < 0) return { ok: true, error: true, text: `Bust: nur noch ${player.score} Rest` };
  if (left === 1 && player.out === 'double') return { ok: true, error: true, text: 'Bust: Rest 1 geht mit Double Out nicht' };
  if (left > 0) return { ok: true, text: `Danach noch ${left}` };
  if (minFinishDarts(points, player.out) === null) return { ok: true, error: true, text: `Bust: ${points} geht nicht mit Doppel auf 0` };
  return { ok: true, wins: true, text: 'Damit ist das Leg gewonnen' };
}

function Header({ cast, canUndo, onUndo, onMenu }: { cast: Cast; canUndo: boolean; onUndo: () => void; onMenu: () => void }) {
  const connected = cast.status === 'connected';
  return (
    <header>
      <b>Oche</b>
      {(connected || cast.status === 'disconnected') && (
        <button className={connected ? 'tv on' : 'tv'} aria-label={connected ? 'Mit TV verbunden' : 'Auf TV übertragen'} onClick={cast.connect}><CastIcon /></button>
      )}
      {cast.error && <span role="alert">{cast.error}</span>}
      <button className="pill fill" disabled={!canUndo} onClick={onUndo}>Zurück</button>
      <button className="pill" onClick={onMenu}>Menü</button>
    </header>
  );
}

/** Durchschnitt: Punkte bei X01, Treffer pro Aufnahme bei Cricket. */
const averageOf = (p: PlayerState) => `${p.cricket ? 'MPR' : 'Average'} ${p.average.toFixed(1)}`;

/** Kleiner Text unter der grossen Zahl. */
function noteFor({ players, activeIndex, visit }: MatchState): string | null {
  const { cricket, score } = players[activeIndex];
  if (!cricket) return visit && `${visit.points} geworfen`;
  if (visit?.result === 'win') return 'Leg gewonnen';
  const behind = Math.max(...players.map((p) => p.score)) - score;
  // Alles geschlossen und trotzdem nicht gewonnen: Es fehlen Punkte.
  if (behind > 0 && TARGETS.every((t) => cricket.marks[t] === 3)) return `Noch ${behind} zum Sieg`;
  return visit ? `${visit.hits} Treffer` : 'Punkte';
}

/** Der Werfer gross, die anderen klein, dazu der Checkout-Vorschlag oder eine Meldung. */
function Status({ state }: { state: MatchState }) {
  const { players, activeIndex, visit } = state;
  const player = players[activeIndex];
  const way = player.cricket || (visit && visit.result !== 'open') ? null : checkout(player.score, player.out);
  const note = noteFor(state);
  const possible = way && player.score <= 170 && way.length <= 3 - (visit?.darts.length ?? 0);
  return (
    <>
      <div className="now" data-c={player.color}>
        <div>
          <small>Am Wurf</small>
          <h1>{player.name}</h1>
          <p>{averageOf(player)} · {player.legs} {player.legs === 1 ? 'Leg' : 'Legs'}{!player.cricket && ` · ${player.out === 'double' ? 'Double' : 'Single'} Out`}</p>
        </div>
        <strong>{player.score}{note && <span>{note}</span>}</strong>
      </div>
      {!player.cricket && (
        <div className="chips" role="status">
          {visit?.result === 'bust' && <em className="error">Bust, der Rest bleibt stehen</em>}
          {visit?.result === 'win' && <em>Leg gewonnen</em>}
          {possible && way.map((dart, i) => <span key={i}>{dart}</span>)}
        </div>
      )}
      {players.length > 1 && (
        <div className="others">
          {players.map((p, i) => i !== activeIndex && <div key={p.id} data-c={p.color}><span>{p.name}</span>{p.score}</div>)}
        </div>
      )}
    </>
  );
}

const QUICK = [26, 41, 45, 60, 81, 85, 100, 140];

function TotalInput({ player, entry, onEntry, onTurn }: { player: PlayerState; entry: string; onEntry: (entry: string) => void; onTurn: (turn: Turn) => void }) {
  const [asking, setAsking] = useState(false);
  const askedAt = useRef(0);
  const verdict = judge(entry, player);
  const points = Number(entry);
  const needed = verdict.wins ? minFinishDarts(points, player.out)! : 1;

  function enter() {
    // Bei Double Out immer nachfragen, damit niemand ohne Doppel gewinnt.
    if (verdict.wins && (player.out === 'double' || needed < 3)) {
      askedAt.current = Date.now();
      setAsking(true);
    } else onTurn(verdict.wins ? { points, darts: 3 } : { points });
  }

  // Ein Doppeltipp auf Enter darf nicht gleich einen Knopf im Blatt auslösen.
  function answer(turn: Turn) {
    if (Date.now() - askedAt.current > 400) onTurn(turn);
  }

  return (
    <>
      <div className="entry">
        <span className={verdict.error ? 'error' : ''} role="status">{verdict.text}</span>
        <strong className={entry === '' ? 'empty' : ''}>{entry || '0'}</strong>
      </div>
      <div className="quick">
        {QUICK.map((n) => <button key={n} onClick={() => onEntry(String(n))}>{n}</button>)}
        <button className="fin" disabled={minFinishDarts(player.score, player.out) === null} onClick={() => onEntry(String(player.score))}>Rest {player.score}</button>
      </div>
      <div className="pad">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <button key={n} onClick={() => entry.length < 3 && onEntry(String(Number(entry + n)))}>{n}</button>)}
        <button className="back" aria-label="Ziffer löschen" onClick={() => onEntry(entry.slice(0, -1))}><BackIcon /></button>
        <button onClick={() => entry.length < 3 && onEntry(String(Number(`${entry}0`)))}>0</button>
        <button className="enter" disabled={!verdict.ok} onClick={enter}>Enter</button>
      </div>
      <div className="two">
        <button onClick={() => onTurn({ points: 0 })}>Keine Punkte</button>
        <button onClick={() => onTurn({ points: 0, bust: true })}>Bust</button>
      </div>
      {asking && (
        <Sheet title="Game Shot" onClose={() => setAsking(false)}>
          <p>Mit welchem Dart hat {player.name} die {points} beendet?</p>
          <div className="three">
            {([1, 2, 3] as const).map((darts) => <button key={darts} disabled={darts < needed} onClick={() => answer({ points, darts })}>{darts}.</button>)}
          </div>
          {player.out === 'double' && <button className="sec" onClick={() => answer({ points, bust: true })}>Kein Doppel, also Bust</button>}
          <button className="ghost" onClick={() => setAsking(false)}>Abbrechen</button>
        </Sheet>
      )}
    </>
  );
}

function DartInput({ state, onDart, onUndo, onNext }: { state: MatchState; onDart: (dart: Dart) => void; onUndo: () => void; onNext: () => void }) {
  const [ring, setRing] = useState<'S' | 'D' | 'T'>('S');
  const { players, activeIndex, visit } = state;
  const { cricket } = players[activeIndex];
  const closedByAll = (t: Target) => players.every((p) => p.cricket!.marks[t] === 3);
  const darts = visit?.darts ?? [];
  const full = darts.length === 3 || (visit !== null && visit.result !== 'open');
  function hit(dart: Dart) {
    onDart(dart);
    setRing('S'); // Double und Treble gelten nur für einen Dart
  }
  return (
    <>
      <div className="slots">
        {[0, 1, 2].map((i) => (darts[i] ? <div key={i} className="full">{dartLabel(darts[i])}</div> : <div key={i}>Dart {i + 1}</div>))}
      </div>
      <Choice label="Single, Double oder Treble" value={ring} options={[['S', 'Single'], ['D', 'Double'], ['T', 'Treble']]} disabled={full ? ['S', 'D', 'T'] : []} onChange={setRing} />
      {cricket ? (
        <div className="targets">
          {TARGETS.map((t) => (
            <button key={t} className={closedByAll(t) ? 'dead' : ''} disabled={full || (t === 25 && ring === 'T')} onClick={() => hit(`${ring}${t}`)}>
              {t === 25 ? 'Bull' : t}<MarkIcon hits={cricket.marks[t]} />
            </button>
          ))}
          <button className="miss" disabled={full} onClick={() => hit('0')}>Miss</button>
        </div>
      ) : (
        <div className="keys">
          {Array.from({ length: 20 }, (_, i) => <button key={i} disabled={full} onClick={() => hit(`${ring}${i + 1}`)}>{i + 1}</button>)}
          <button className="bull" disabled={full || ring === 'T'} onClick={() => hit(`${ring}25`)}>{ring === 'D' ? 'Bull' : '25'}</button>
          <button className="miss" disabled={full} onClick={() => hit('0')}>Miss</button>
        </div>
      )}
      <div className="two next">
        <button disabled={!darts.length} onClick={onUndo}>Dart zurück</button>
        <button className="enter" disabled={!darts.length} onClick={onNext}>{visit?.result === 'win' ? 'Leg beenden' : 'Nächster Spieler'}</button>
      </div>
    </>
  );
}

/** Die Namen werden der Reihe nach angetippt. Der letzte ergibt sich von selbst. */
function BullOff({ state, picked, onPick, onRest }: { state: MatchState; picked: number[]; onPick: (index: number) => void; onRest: () => void }) {
  const { players } = state;
  const question = ['Alle werfen einen Dart aufs Bull. Wer war am nächsten?', 'Wer war am zweitnächsten?', 'Wer war am drittnächsten?'][picked.length];
  return (
    <div className="bulloff">
      <h1>Ausbullen</h1>
      <p role="status">{question}</p>
      {players.map((p, i) => {
        const place = picked.indexOf(i) + 1;
        return <button key={p.id} data-c={p.color} disabled={place > 0} onClick={() => onPick(i)}>{place > 0 && <b>{place}.</b>}{p.name}</button>;
      })}
      <button className="ghost" onClick={onRest}>{picked.length ? 'Übrige wie in der Liste' : `Ohne Ausbullen, ${players[0].name} beginnt`}</button>
    </div>
  );
}

// Kurz gesperrt: Die Knöpfe erscheinen dort, wo eben noch der letzte Dart getippt wurde.
// Ein Doppeltipp würde sonst sofort ein neues Spiel starten und den Sieg löschen.
function Won({ state, onAgain, onQuit }: { state: MatchState; onAgain: () => void; onQuit: () => void }) {
  const [locked, setLocked] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setLocked(false), 1000);
    return () => clearTimeout(timer);
  }, []);
  const winner = state.players.find((p) => p.id === state.winnerId)!;
  const legs = state.players.map((p) => p.legsWon).sort((a, b) => b - a);
  return (
    <div className="won">
      <small>Match</small>
      <h1>{winner.name}</h1>
      <p>{legs.join(' : ')} Legs · {averageOf(winner)}</p>
      <button className="cta" disabled={locked} onClick={onAgain}>Revanche</button>
      <button className="sec" disabled={locked} onClick={onQuit}>Neues Spiel einrichten</button>
    </div>
  );
}

export function Game({ match, cast, onChange, onSettings, onQuit }: Props) {
  const [entry, setEntry] = useState('');
  const [menu, setMenu] = useState(false);
  const [picked, setPicked] = useState<number[]>([]); // Reihenfolge beim Ausbullen, soweit schon angetippt
  const lastTurn = useRef(Date.now()); // auch der Tipp auf "Game on" zählt: Ein Doppeltipp soll niemanden wählen
  const state = getState(match);
  const player = state.players[state.activeIndex];

  // Eine Eingabe direkt nach der anderen ist ein Doppeltipp und zählt nicht.
  function commit(next: () => Match) {
    if (Date.now() - lastTurn.current < 400) return;
    lastTurn.current = Date.now();
    setEntry('');
    setPicked([]);
    onChange(next());
  }

  function pick(next: number[]) {
    if (Date.now() - lastTurn.current < 400) return;
    const { length } = state.players;
    if (next.length < length - 1) setPicked(next);
    else commit(() => chooseOrder(match, completeOrder(next, length)));
  }

  function back() {
    if (entry) setEntry('');
    else if (picked.length) setPicked(picked.slice(0, -1));
    else onChange(undo(match));
  }

  function again() {
    setMenu(false);
    setEntry('');
    setPicked([]);
    lastTurn.current = Date.now();
    onChange(newMatch(match.config));
  }

  return (
    <>
      <div className="ph">
        <Header cast={cast} canUndo={entry !== '' || picked.length > 0 || undo(match) !== match && !state.bullOff} onUndo={back} onMenu={() => setMenu(true)} />
        <CastNotice cast={cast} />
        {state.bullOff ? (
          <BullOff state={state} picked={picked} onPick={(i) => pick([...picked, i])} onRest={() => pick(completeOrder(picked, state.players.length))} />
        ) : state.winnerId ? <Won state={state} onAgain={again} onQuit={onQuit} /> : (
          <div className="scroll">
            <Status state={state} />
            {/* Neuer Schlüssel pro Aufnahme: Nachfrage und Treble-Wahl gelten nicht für den nächsten Spieler. */}
            {player.cricket || player.input === 'darts'
              ? <DartInput key={match.turns.length} state={state} onDart={(dart) => onChange(throwDart(match, dart))} onUndo={back} onNext={() => commit(() => endVisit(match))} />
              : <TotalInput key={match.turns.length} player={player} entry={entry} onEntry={setEntry} onTurn={(turn) => commit(() => play(match, turn))} />}
          </div>
        )}
      </div>
      {menu && (
        <Sheet title="Menü" onClose={() => setMenu(false)}>
          {!state.winnerId && (
            <>
              <button className="cta" onClick={onSettings}>Einstellungen</button>
              <p>Das Spiel läuft danach weiter.</p>
            </>
          )}
          <button className="sec" onClick={again}>Neu starten</button>
          <button className="sec" onClick={onQuit}>Neues Spiel einrichten</button>
          <p>Beides beendet das laufende Spiel.</p>
          <button className="ghost" onClick={() => setMenu(false)}>Abbrechen</button>
        </Sheet>
      )}
    </>
  );
}
