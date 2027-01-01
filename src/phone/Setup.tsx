import { useState } from 'react';
import type { Cast } from '../cast/useCast';
import type { Config } from '../core/game';
import { addPlayer, COLORS, MAX_PLAYERS, type Color, type Player } from '../core/players';
import { CastIcon, CastNotice, Choice, RemoveIcon, Sheet } from './ui';

type Props = {
  config: Config; cast: Cast; onChange: (config: Config) => void; onDone: () => void;
  running?: boolean; // während eines Spiels: Spielart und Anzahl Spieler sind fest
  allowed?: (config: Config) => boolean; // würde diese Einstellung den Spielstand unverändert lassen?
};

const COLOR_NAMES: Record<Color | 'schiefer', string> = {
  blau: 'Blau', rot: 'Rot', gruen: 'Grün', violett: 'Violett', tuerkis: 'Türkis', orange: 'Orange', pink: 'Pink', grau: 'Grau',
  himmel: 'Himmel', weinrot: 'Weinrot', oliv: 'Oliv', braun: 'Braun', schiefer: 'Schiefer',
};
const MONO = [...COLORS, 'schiefer'] as const;

function Stepper({ label, value, allowed, onChange }: { label: string; value: number; allowed: (value: number) => boolean; onChange: (value: number) => void }) {
  return (
    <div className="line">
      <span>{label}</span>
      <button className="step" aria-label={`${label}: weniger`} disabled={value <= 1 || !allowed(value - 1)} onClick={() => onChange(value - 1)}>−</button>
      <output>{value}</output>
      <button className="step" aria-label={`${label}: mehr`} disabled={value >= 9 || !allowed(value + 1)} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

function CastCard({ cast }: { cast: Cast }) {
  const ready = cast.status === 'connected' || cast.status === 'disconnected';
  return (
    <div className="cast">
      {ready
        ? <button onClick={cast.connect}><CastIcon />{cast.status === 'connected' ? 'Mit TV verbunden' : 'Auf TV übertragen'}</button>
        : <p>{cast.status === 'loading' ? 'Chromecast wird gesucht …' : 'Kein Chromecast in diesem Browser. Öffne die App in Chrome auf dem Android-Handy.'}</p>}
      {cast.error && <p role="alert">{cast.error}</p>}
      <CastNotice cast={cast} />
    </div>
  );
}

function PlayerSheet({ player, name, config, onChange, onAll, onClose }: {
  player: Player; name: string; config: Config; onChange: (change: Partial<Player>) => void; onAll: () => void; onClose: () => void;
}) {
  return (
    <Sheet title={name} onClose={onClose}>
      {config.palette === 'spieler' && (
        <>
          <div className="lab">Farbe</div>
          <div className="sws">
            {COLORS.map((color) => {
              const taken = config.players.some((p) => p !== player && p.color === color);
              return (
                <button key={color} className="sw" data-c={color} aria-pressed={player.color === color} disabled={taken} onClick={() => onChange({ color })}>
                  {taken ? 'vergeben' : COLOR_NAMES[color]}
                </button>
              );
            })}
          </div>
        </>
      )}
      {config.mode !== 'cricket' && (
        <>
          <div className="lab">Out</div>
          <Choice label="Out" value={player.out} options={[['double', 'Double Out'], ['single', 'Single Out']]} onChange={(out) => onChange({ out })} />
          <p className="hint">{player.out === 'double' ? 'Letzter Dart muss ein Doppel sein' : 'Letzter Dart darf jedes Feld sein'}</p>
          <div className="lab">Eingabe</div>
          <Choice label="Eingabe" value={player.input} options={[['total', 'Gesamtscore'], ['darts', 'Einzelne Darts']]} onChange={(input) => onChange({ input })} />
          <p className="hint">{player.input === 'total' ? 'Summe der drei Darts eintippen, z. B. 85' : 'Jeden Dart antippen, z. B. T20, 19, D8'}</p>
          {config.players.length > 1 && <button className="sec" onClick={onAll}>Out und Eingabe für alle übernehmen</button>}
        </>
      )}
      <button className="cta" onClick={onClose}>Fertig</button>
    </Sheet>
  );
}

export function Setup({ config, cast, onChange, onDone, running = false, allowed = () => true }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const { players, palette } = config;
  const set = (change: Partial<Config>) => onChange({ ...config, ...change });
  const setPlayer = (id: string, change: Partial<Player>) => set({ players: players.map((p) => (p.id === id ? { ...p, ...change } : p)) });
  const nameOf = (p: Player) => p.name.trim() || `Spieler ${players.indexOf(p) + 1}`;
  const isCricket = config.mode === 'cricket'; // hat weder Out noch Eingabeart
  const edited = players.find((p) => p.id === editing);

  return (
    <>
      <div className="ph">
        <header><b>Oche</b></header>
        <div className="scroll">
          {!running && (
            <>
              <div className="lab">Spiel</div>
              <Choice
                label="Spiel"
                value={isCricket ? 'cricket' : config.startScore}
                options={[[301, '301'], [501, '501'], ['cricket', 'Cricket']]}
                onChange={(game) => set(game === 'cricket' ? { mode: game } : { mode: undefined, startScore: game })}
              />
            </>
          )}
          <div className="lab">Spieler</div>
          {players.map((player, i) => (
            <div key={player.id} className="pl">
              <div className="line">
                <button className="dotb" data-c={player.color} aria-label={`${nameOf(player)}: Farbe ${COLOR_NAMES[palette === 'spieler' ? player.color : palette]}`} disabled={isCricket && palette !== 'spieler'} onClick={() => setEditing(player.id)}><i /></button>
                <input
                  aria-label={`Name von Spieler ${i + 1}`}
                  placeholder={`Spieler ${i + 1}`}
                  maxLength={14}
                  autoComplete="off"
                  enterKeyHint="done"
                  value={player.name}
                  onChange={(e) => setPlayer(player.id, { name: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                />
                {!running && <button className="rm" aria-label={`${nameOf(player)} entfernen`} disabled={players.length === 1} onClick={() => set({ players: players.filter((p) => p !== player) })}><RemoveIcon /></button>}
              </div>
              {!isCricket && (
                <button className="opt" onClick={() => setEditing(player.id)}>
                  <span>{player.out === 'double' ? 'Double Out' : 'Single Out'} · {player.input === 'darts' ? 'Einzelne Darts' : 'Gesamtscore'}</span><b>Ändern</b>
                </button>
              )}
            </div>
          ))}
          {!running && <button className="add" disabled={players.length === MAX_PLAYERS} onClick={() => set({ players: addPlayer(players) })}>+ Spieler hinzufügen</button>}

          <div className="lab">Farben</div>
          <Choice
            label="Farben"
            value={palette === 'spieler' ? 'spieler' : 'mono'}
            options={[['spieler', 'Pro Spieler'], ['mono', 'Einfarbig']]}
            onChange={(style) => set({ palette: style === 'spieler' ? 'spieler' : palette === 'spieler' ? 'blau' : palette })}
          />
          {palette !== 'spieler' && (
            <div className="sws">
              {MONO.map((color) => (
                <button key={color} className="sw" data-c={color} aria-pressed={palette === color} onClick={() => set({ palette: color })}>{COLOR_NAMES[color]}</button>
              ))}
            </div>
          )}

          <div className="lab">Länge</div>
          <Stepper label="Legs pro Set" value={config.legsPerSet} allowed={(legsPerSet) => allowed({ ...config, legsPerSet })} onChange={(legsPerSet) => set({ legsPerSet })} />
          <Stepper label="Sets zum Sieg" value={config.setsToWin} allowed={(setsToWin) => allowed({ ...config, setsToWin })} onChange={(setsToWin) => set({ setsToWin })} />
          {running && <p className="note">Der Spielstand bleibt erhalten. Grau ist, was nicht mehr dazu passt. Spielart und Anzahl Spieler änderst du mit einem neuen Spiel.</p>}
          <CastCard cast={cast} />
        </div>
        <button className="cta" onClick={onDone}>{running ? 'Weiterspielen' : 'Game on'}</button>
      </div>
      {edited && (
        <PlayerSheet
          player={edited}
          name={nameOf(edited)}
          config={config}
          onChange={(change) => setPlayer(edited.id, change)}
          onAll={() => {
            set({ players: players.map((p) => ({ ...p, out: edited.out, input: edited.input })) });
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
