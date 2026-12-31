import { useEffect, useRef, useState } from 'react';
import { CAST_APP_ID, CAST_NAMESPACE, version, type Board, type StateMessage } from './protocol';

// Die Cast-Bibliothek von Google bringt keine Typen mit.
declare global {
  interface Window {
    cast?: any;
    chrome?: any;
    __onGCastApiAvailable?: (available: boolean) => void;
  }
}

export type CastStatus = 'loading' | 'unavailable' | 'disconnected' | 'connected';

const SDK_URL = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1';

export function useCast() {
  const [status, setStatus] = useState<CastStatus>('loading');
  const [error, setError] = useState('');
  const [outdated, setOutdated] = useState(false);
  const listening = useRef<unknown>(null); // Verbindung, auf deren Antworten schon gehört wird
  const silence = useRef(0);
  // Der letzte Stand, damit er nach einem Unterbruch erneut gesendet werden kann.
  const latest = useRef<Board | null>(null);

  function push() {
    const session = window.cast?.framework.CastContext.getInstance().getCurrentSession();
    if (!session) return;
    const message: StateMessage = { type: 'state', board: latest.current };
    session.sendMessage(CAST_NAMESPACE, message).then(
      () => setError(''),
      () => setError('Senden hat nicht geklappt.'),
    );
  }

  // Der TV meldet seine Version. Seiten von früher antworten gar nicht, darum gilt auch Schweigen als alt.
  function checkVersion(session: any) {
    if (listening.current === session) return;
    listening.current = session;
    clearTimeout(silence.current);
    setOutdated(false);
    if (!session) return;
    silence.current = window.setTimeout(() => setOutdated(true), 10000);
    session.addMessageListener(CAST_NAMESPACE, (_: string, text: string) => {
      if (listening.current !== session) return;
      clearTimeout(silence.current);
      try {
        setOutdated(JSON.parse(text).version !== version());
      } catch {
        setOutdated(true);
      }
    });
  }

  useEffect(() => {
    function init() {
      const { framework } = window.cast;
      const context = framework.CastContext.getInstance();
      context.setOptions({
        receiverApplicationId: CAST_APP_ID,
        autoJoinPolicy: window.chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED,
      });
      const update = () => {
        const connected = context.getCurrentSession() !== null;
        setStatus(connected ? 'connected' : 'disconnected');
        checkVersion(context.getCurrentSession());
        if (connected) push();
      };
      context.addEventListener(framework.CastContextEventType.SESSION_STATE_CHANGED, update);
      update();
    }

    if (window.cast?.framework) return init();
    window.__onGCastApiAvailable = (available) => (available ? init() : setStatus('unavailable'));
    if (!document.querySelector(`script[src="${SDK_URL}"]`)) {
      const script = document.createElement('script');
      script.src = SDK_URL;
      script.onerror = () => setStatus('unavailable');
      document.head.append(script);
    }
    // Browser ohne Cast melden sich nie zurück.
    const timeout = setTimeout(() => setStatus((s) => (s === 'loading' ? 'unavailable' : s)), 5000);
    return () => clearTimeout(timeout);
  }, []);

  function connect() {
    // Ein Abbrechen des Auswahlfensters ist kein Fehler.
    window.cast.framework.CastContext.getInstance().requestSession().catch(() => {});
  }

  function disconnect() {
    window.cast.framework.CastContext.getInstance().endCurrentSession(true); // true: auch die Seite auf dem TV beenden
  }

  function send(board: Board | null) {
    latest.current = board;
    push();
  }

  return { status, error, outdated, connect, disconnect, send };
}
export type Cast = ReturnType<typeof useCast>;
