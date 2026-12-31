import { useEffect, useState } from 'react';
import { isPossibleTurn, minFinishDarts } from '../core/darts';
import { createMatch, getState, isFinishAttempt, play, undo, type Match, type Turn } from '../core/game';

type Props = { match: Match; onChange: (match: Match) => void; onQuit: () => void };

// Kurz gesperrt: Die Knöpfe erscheinen dort, wo eben noch der letzte Dart getippt wurde.
// Ein Doppeltipp würde sonst sofort ein neues Spiel starten und den Sieg löschen.
function WinnerButtons({ onAgain, onBack, onQuit }: { onAgain: () => void; onBack: () => void; onQuit: () => void }) {
  const [locked, setLocked] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setLocked(false), 1000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <>
      <button className="main bottom" disabled={locked} onClick={onAgain}>Nochmals spielen</button>
      <button disabled={locked} onClick={onBack}>Rückgängig</button>
      <button disabled={locked} onClick={onQuit}>Neues Spiel</button>
    </>
  );
}

export function Game({ match, onChange, onQuit }: Props) {
  const [input, setInput] = useState('');
  // Nach "Rückgängig" steht die alte Zahl da; die nächste Ziffer ersetzt sie.
  const [restored, setRestored] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');

  const state = getState(match);
  const player = state.players[state.activeIndex];
  const winner = state.players.find((p) => p.id === state.winnerId);
  const nameOf = (id: string) => state.players.find((p) => p.id === id)!.name;
  const points = Number(input);

  function reset(value = '', fromUndo = false) {
    setInput(value);
    setRestored(fromUndo);
    setAsking(false);
    setError('');
  }

  function enter(turn: Turn) {
    try {
      onChange(play(match, turn));
      reset();
    } catch (e) {
      setAsking(false);
      setError((e as Error).message);
    }
  }

  function submit() {
    if (input === '') return;
    if (isPossibleTurn(points) && isFinishAttempt(match, points)) setAsking(true);
    else enter({ points });
  }

  function type(digit: string) {
    const next = String(Number((restored ? '' : input) + digit));
    if (Number(next) <= 180) reset(next);
  }

  function back() {
    const removed = match.turns.at(-1);
    if (!removed) return;
    onChange(undo(match));
    reset(String(removed.points), true);
  }

  const last = state.last;
  const message = !last ? 'Los gehts!'
    : last.result === 'bust' ? `Bust! ${nameOf(last.playerId)} bleibt stehen`
    : last.result === 'leg' ? `Leg für ${nameOf(last.playerId)}`
    : last.result === 'set' ? `Set für ${nameOf(last.playerId)}`
    : `Zuletzt: ${nameOf(last.playerId)} ${last.points}`;

  if (winner) {
    return (
      <div className="screen">
        <h1>{winner.name} gewinnt</h1>
        <table>
          <thead><tr><td />{state.players.map((p) => <th key={p.id}>{p.name}</th>)}</tr></thead>
          <tbody>
            <tr><th>Sets</th>{state.players.map((p) => <td key={p.id}>{p.sets}</td>)}</tr>
            <tr><th>Legs (letztes Set)</th>{state.players.map((p) => <td key={p.id}>{p.legs}</td>)}</tr>
            <tr><th>Average</th>{state.players.map((p) => <td key={p.id}>{p.average.toFixed(1)}</td>)}</tr>
            <tr><th>Höchste Aufnahme</th>{state.players.map((p) => <td key={p.id}>{p.highest}</td>)}</tr>
          </tbody>
        </table>
        <WinnerButtons onAgain={() => onChange(createMatch(match.config))} onBack={back} onQuit={onQuit} />
      </div>
    );
  }

  // Nur Zahlen, mit denen ein Finish möglich ist, ergeben Knöpfe.
  const needed = asking ? minFinishDarts(points, match.config.out)! : 1;
  const dartChoices = ([1, 2, 3] as const).filter((d) => d >= needed);
  const color = `player-${(state.activeIndex % 2) + 1}`;

  return (
    <div className="screen">
      <header className="row">
        <span>{match.config.startScore} · {match.config.out === 'double' ? 'Double' : 'Single'} Out</span>
        <button onClick={() => window.confirm('Spiel wirklich beenden?') && onQuit()}>Beenden</button>
      </header>
      <section className={`active ${color}`}>
        <div className="who"><span className="avatar" aria-hidden="true">{player.name.charAt(0).toUpperCase()}</span><strong>{player.name}</strong></div>
        <div className="score">{player.score}</div>
        <p>Sets {player.sets} · Legs {player.legs} · Average {player.average.toFixed(1)}</p>
      </section>
      <p className="message" role="status">{message}</p>

      <div className="bottom">
        {error && <p role="alert">{error}</p>}
        {asking ? (
          <div className="ask" role="dialog" aria-label="Finish">
            <p>{match.config.out === 'double' ? 'Mit welchem Dart war das Doppel getroffen?' : 'Mit wie vielen Darts beendet?'}</p>
            <div className="choice">
              {dartChoices.map((darts) => (
                <button key={darts} onClick={() => enter({ points, darts, doubleHit: match.config.out === 'double' ? true : undefined })}>{darts}. Dart</button>
              ))}
            </div>
            {match.config.out === 'double' && <button onClick={() => enter({ points, doubleHit: false })}>Kein Doppel, also Bust</button>}
            <button onClick={() => setAsking(false)}>Eingabe ändern</button>
          </div>
        ) : (
          <>
            <output className="input" aria-label="Punkte der Aufnahme">{input || '–'}</output>
            <div className="keys">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button key={d} onClick={() => type(d)}>{d}</button>)}
              <button onClick={() => enter({ points: 0 })}>Miss</button>
              <button onClick={() => type('0')}>0</button>
              <button aria-label="Ziffer löschen" onClick={() => reset(restored ? '' : input.slice(0, -1))}>⌫</button>
              <button className="undo" disabled={match.turns.length === 0} onClick={back}>Rückgängig</button>
              <button className="main enter" disabled={input === ''} onClick={submit}>Eintragen</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
