import type { Config } from '../core/game';

type Props = { config: Config; onChange: (config: Config) => void; onStart: () => void };

function Choice<T>({ label, value, options, onChange }: {
  label: string; value: T; options: [NoInfer<T>, string][]; onChange: (value: T) => void;
}) {
  return (
    <div className="choice" role="group" aria-label={label}>
      {options.map(([option, text]) => (
        <button key={text} aria-pressed={option === value} onClick={() => onChange(option)}>{text}</button>
      ))}
    </div>
  );
}

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <div className="row">
      <span>{label}</span>
      <button aria-label={`${label}: weniger`} disabled={value <= 1} onClick={() => onChange(value - 1)}>−</button>
      <output>{value}</output>
      <button aria-label={`${label}: mehr`} disabled={value >= 9} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

export function Setup({ config, onChange, onStart }: Props) {
  const set = (change: Partial<Config>) => onChange({ ...config, ...change });
  return (
    <div className="screen">
      <h1>Neues Spiel</h1>
      <Choice label="Spiel" value={config.startScore} options={[[301, '301'], [501, '501']]} onChange={(startScore) => set({ startScore })} />
      <Choice label="Beenden mit" value={config.players[0].out} options={[['single', 'Single Out'], ['double', 'Double Out']]} onChange={(out) => set({ players: config.players.map((p) => ({ ...p, out })) })} />
      <Stepper label="Legs pro Set" value={config.legsPerSet} onChange={(legsPerSet) => set({ legsPerSet })} />
      <Stepper label="Sets zum Sieg" value={config.setsToWin} onChange={(setsToWin) => set({ setsToWin })} />
      {config.players.map((player, i) => (
        <input
          key={player.id}
          className={`player-${(i % 2) + 1}`}
          aria-label={`Name von Spieler ${i + 1}`}
          placeholder={`Spieler ${i + 1}`}
          maxLength={12}
          value={player.name}
          onFocus={(e) => e.target.select()}
          onChange={(e) => set({ players: config.players.map((p) => (p.id === player.id ? { ...p, name: e.target.value } : p)) })}
        />
      ))}
      <button className="main bottom" onClick={onStart}>Spiel starten</button>
    </div>
  );
}
