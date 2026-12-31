// Kleine Bausteine, die mehrere Handy-Ansichten brauchen.
import { useEffect, type ReactNode } from 'react';
import type { Cast } from '../cast/useCast';

export function Choice<T extends string | number>({ label, value, options, onChange, disabled = [], className = '' }: {
  label: string; value: T; options: [NoInfer<T>, string][]; onChange: (value: T) => void; disabled?: NoInfer<T>[]; className?: string;
}) {
  return (
    <div className={`seg ${className}`} role="group" aria-label={label}>
      {options.map(([option, text]) => (
        <button key={option} aria-pressed={option === value} disabled={disabled.includes(option)} onClick={() => onChange(option)}>{text}</button>
      ))}
    </div>
  );
}

/** Blatt, das von unten hereinfährt. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  return (
    <>
      <div className="shade" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </div>
    </>
  );
}

/** Nach einer Veröffentlichung läuft auf dem TV oft noch die alte Seite, bis man die Verbindung trennt. */
export function CastNotice({ cast }: { cast: Cast }) {
  if (!cast.outdated) return null;
  return (
    <div className="notice" role="status">
      <span>Der TV zeigt noch eine alte Version. Trenne ihn und verbinde neu.</span>
      <button onClick={cast.disconnect}>TV trennen</button>
    </div>
  );
}

export const RemoveIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>
);
export const BackIcon = () => (
  <svg width="30" height="22" viewBox="0 0 30 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d="M10 2h17v18H10L2 11z" /><path d="M15 8l6 6M21 8l-6 6" /></svg>
);
export const CastIcon = () => (
  <svg width="22" height="18" viewBox="0 0 22 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M2 5V2h18v14h-7M2 9a7 7 0 0 1 7 7M2 13a3 3 0 0 1 3 3" /></svg>
);
