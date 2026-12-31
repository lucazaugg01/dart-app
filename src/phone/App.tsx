import { useEffect, useState } from 'react';
import { toBoard } from '../cast/protocol';
import { useCast } from '../cast/useCast';
import { createMatch, type Config, type Match } from '../core/game';
import { defaultPlayers } from '../core/players';
import { Game } from './Game';
import { Setup } from './Setup';
import { loadMatch, saveMatch } from './storage';

const defaultConfig: Config = { startScore: 501, legsPerSet: 2, setsToWin: 1, players: defaultPlayers, palette: 'spieler' };

export function App() {
  const [match, setMatch] = useState<Match | null>(loadMatch);
  const [config, setConfig] = useState<Config>(() => match?.config ?? defaultConfig);
  const cast = useCast();

  useEffect(() => {
    saveMatch(match);
    cast.send(toBoard(match)); // der Fernseher bekommt immer den ganzen Stand
  }, [match]);

  return (
    <main>
      <div className="cast">
        {cast.status === 'connected' || cast.status === 'disconnected' ? (
          <button onClick={cast.connect}>
            <span className={`dot ${cast.status}`} />
            {cast.status === 'connected' ? 'TV verbunden' : 'Mit TV verbinden'}
          </button>
        ) : (
          <span>{cast.status === 'loading' ? 'Chromecast wird gesucht …' : 'Kein Chromecast in diesem Browser'}</span>
        )}
        {cast.error && <span role="alert">{cast.error}</span>}
      </div>
      {match ? (
        <Game match={match} onChange={setMatch} onQuit={() => setMatch(null)} />
      ) : (
        <Setup
          config={config}
          onChange={setConfig}
          onStart={() => {
            const players = config.players.map((p, i) => ({ ...p, name: p.name.trim() || `Spieler ${i + 1}` }));
            setConfig({ ...config, players });
            setMatch(createMatch({ ...config, players }));
          }}
        />
      )}
    </main>
  );
}
