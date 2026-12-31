import { useEffect, useState } from 'react';
import { toBoard } from '../cast/protocol';
import { useCast } from '../cast/useCast';
import { changeConfig, createMatch, type Config, type Match } from '../core/game';
import { defaultPlayers } from '../core/players';
import { Game, newMatch } from './Game';
import { Setup } from './Setup';
import { loadConfig, loadMatch, saveConfig, saveMatch } from './storage';

const defaultConfig: Config = {
  startScore: 501, legsPerSet: 2, setsToWin: 1, palette: 'spieler', players: defaultPlayers.map((p) => ({ ...p, name: '' })),
};

export function App() {
  const [match, setMatch] = useState<Match | null>(loadMatch);
  const [config, setConfig] = useState<Config>(() => loadConfig() ?? match?.config ?? defaultConfig);
  // Einstellungen während des Spiels: gelten erst beim Schliessen, damit der TV keine halben Namen zeigt.
  const [draft, setDraft] = useState<Config | null>(null);
  const cast = useCast();

  useEffect(() => saveConfig(config), [config]);
  useEffect(() => {
    saveMatch(match);
    cast.send(toBoard(match)); // der Fernseher bekommt immer den ganzen Stand
  }, [match]);

  const withNames = (c: Config): Config => ({ ...c, players: c.players.map((p, i) => ({ ...p, name: p.name.trim() || `Spieler ${i + 1}` })) });

  function applyDraft() {
    const changed = changeConfig(match!, withNames(draft!));
    if (changed) {
      setMatch(changed);
      setConfig(draft!);
    }
    setDraft(null);
  }

  return (
    <main data-pal={(draft ?? match?.config ?? config).palette}>
      {match && draft ? (
        <Setup running config={draft} cast={cast} allowed={(c) => changeConfig(match, c) !== null} onChange={setDraft} onDone={applyDraft} />
      ) : match ? (
        <Game match={match} cast={cast} onChange={setMatch} onSettings={() => setDraft(match.config)} onQuit={() => setMatch(null)} />
      ) : (
        <Setup config={config} cast={cast} onChange={setConfig} onDone={() => setMatch(newMatch(withNames(config)))} />
      )}
    </main>
  );
}
