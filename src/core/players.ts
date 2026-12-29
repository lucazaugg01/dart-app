export type Player = { id: string; name: string };

// Die erste Testversion hat 2 Spieler. Weitere kommen einfach in die Liste.
export const defaultPlayers: Player[] = [
  { id: 'p1', name: 'Spieler 1' },
  { id: 'p2', name: 'Spieler 2' },
];
