import { useEffect, useRef, useState } from 'react';
import { CAST_APP_ID, CAST_NAMESPACE, type NumberMessage } from './protocol';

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
const STORAGE_KEY = 'dart.castTest';

export function useCast() {
  const [status, setStatus] = useState<CastStatus>('loading');
  const [error, setError] = useState('');
  // Das Handy hält den Stand, damit er nach einem Unterbruch erneut gesendet werden kann.
  const [value, setValue] = useState<number | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === null ? null : Number(saved);
  });
  const latest = useRef(value);

  function push() {
    const session = window.cast?.framework.CastContext.getInstance().getCurrentSession();
    if (!session || latest.current === null) return;
    const message: NumberMessage = { type: 'number', value: latest.current };
    session.sendMessage(CAST_NAMESPACE, message).then(
      () => setError(''),
      () => setError('Senden hat nicht geklappt.'),
    );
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

  function send(next: number) {
    latest.current = next;
    setValue(next);
    localStorage.setItem(STORAGE_KEY, String(next));
    push();
  }

  return { status, error, value, connect, send };
}
