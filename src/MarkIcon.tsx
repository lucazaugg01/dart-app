// Cricket-Zeichen für Handy und TV.
const Slash = () => <><path strokeWidth="9" d="M21 82C38 62 60 41 80 17" /><path strokeWidth="3.5" d="M25 86C44 63 63 45 84 21" /></>;
const Cross = () => <><Slash /><path strokeWidth="9" d="M20 20C41 38 59 60 81 80" /><path strokeWidth="3.5" d="M17 25C36 42 55 64 76 84" /></>;

/** Cricket-Zeichen wie auf der Tafel: Strich, Kreuz, Kreuz im Kreis (geschlossen). */
export const MarkIcon = ({ hits }: { hits: number }) => (
  <svg className={hits === 3 ? 'mark closed' : 'mark'} viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeLinecap="round" role="img" aria-label={hits === 3 ? 'geschlossen' : `${hits} Treffer`}>
    {hits === 1 && <Slash />}
    {hits === 2 && <Cross />}
    {hits === 3 && <><g transform="translate(17 17) scale(0.66)"><Cross /></g><path strokeWidth="7" d="M56 4C27 1 4 22 4 50C4 78 25 97 51 96C79 95 97 75 96 48C95 21 74 4 45 6" /></>}
  </svg>
);
