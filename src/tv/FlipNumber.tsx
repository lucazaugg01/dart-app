import { useState } from 'react';

// Eine Ziffer wie bei einer Klappzahlenuhr: Die alte obere Hälfte klappt weg,
// die neue untere Hälfte klappt nach.
function Digit({ char }: { char: string }) {
  const [shown, setShown] = useState({ now: char, before: char });
  if (shown.now !== char) setShown({ now: char, before: shown.now });
  const { now, before } = shown;

  return (
    <span className="digit">
      <span className="half top"><i>{now}</i></span>
      <span className="half bottom"><i>{before}</i></span>
      {now !== before && (
        <>
          <span key={`a${now}${before}`} className="half top fold-away"><i>{before}</i></span>
          <span key={`b${now}${before}`} className="half bottom fold-in" onAnimationEnd={() => setShown({ now, before: now })}><i>{now}</i></span>
        </>
      )}
    </span>
  );
}

export function FlipNumber({ value }: { value: number }) {
  const chars = String(value).split('');
  return (
    <div className="flip" aria-label={String(value)}>
      {/* Schlüssel von rechts, damit Einer, Zehner und Hunderter an ihrem Platz bleiben */}
      {chars.map((char, i) => <Digit key={chars.length - i} char={char} />)}
    </div>
  );
}
