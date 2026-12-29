import { defaultPlayers } from '../core/players';

export function App() {
  return (
    <main>
      <h1>Dart-Scorer</h1>
      <p>Grundgerüst läuft.</p>
      <ul>
        {defaultPlayers.map((player, index) => (
          <li key={player.id} style={{ borderColor: `var(--player-${(index % 2) + 1})` }}>
            {player.name}
          </li>
        ))}
      </ul>
    </main>
  );
}
