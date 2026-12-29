import { useState } from 'react';
import { useCast, type CastStatus } from '../cast/useCast';

const statusText: Record<CastStatus, string> = {
  loading: 'Chromecast wird gesucht …',
  unavailable: 'Dieser Browser kann nicht casten.',
  disconnected: 'Nicht verbunden',
  connected: 'Mit dem Fernseher verbunden',
};

export function CastTest() {
  const { status, error, value, connect, send } = useCast();
  const [input, setInput] = useState('');
  const number = Number(input);
  const valid = input !== '' && Number.isInteger(number) && number >= 0 && number <= 180;

  return (
    <section>
      <h2>Chromecast-Test</h2>
      <p role="status">{statusText[status]}</p>
      {(status === 'disconnected' || status === 'connected') && (
        <button onClick={connect}>{status === 'connected' ? 'Verbindung verwalten' : 'Mit Chromecast verbinden'}</button>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!valid) return;
          send(number);
          setInput('');
        }}
      >
        <input inputMode="numeric" aria-label="Zahl von 0 bis 180" placeholder="0–180" value={input} onChange={(e) => setInput(e.target.value)} />
        <button disabled={!valid}>Senden</button>
      </form>
      {value !== null && <p>Letzte Zahl: {value}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
