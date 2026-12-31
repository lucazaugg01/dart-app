import { useEffect, useState } from 'react';
import { toBoard } from '../cast/protocol';
import { useCast } from '../cast/useCast';
import { createMatch, type Config, type Match } from '../core/game';
import { defaultPlayers } from '../core/players';
import { Game } from './Game';
import { Setup } from './Setup';
import { loadConfig, loadMatch, saveConfig, saveMatch } from './storage';

const defaultConfig: Config = {
  startScore: 501, legsPerSet: 2, setsToWin: 1, palette: 'spieler', players: defaultPlayers.map((p) => ({ ...p, name: '' })),
};

export function App() {
  const [match, setMatch] = useState<Match | null>(loadMatch);
  const [config, setConfig] = useState<Config>(() => loadConfig() ?? match?.config ?? defaultConfig);
  const cast = useCast();

  useEffect(() => saveConfig(config), [config]);
  useEffect(() => {
    saveMatch(match);
    cast.send(toBoard(match)); // der Fernseher bekommt immer den ganzen Stand
  }, [match]);

  function start() {
    const players = config.players.map((p, i) => ({ ...p, name: p.name.trim() || `Spieler ${i + 1}` }));
    setMatch(createMatch({ ...config, players }));
  }

  return (
    <main data-pal={match?.config.palette ?? config.palette}>
      {match
        ? <Game match={match} cast={cast} onChange={setMatch} onQuit={() => setMatch(null)} />
        : <Setup config={config} cast={cast} onChange={setConfig} onStart={start} />}
    </main>
  );
}
