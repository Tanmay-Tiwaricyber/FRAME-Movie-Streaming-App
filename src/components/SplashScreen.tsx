'use client';

import { useEffect, useState } from 'react';

const CINEMA_QUOTES = [
  { quote: 'Why so serious?', source: 'The Dark Knight', kind: 'FILM • 2008' },
  { quote: 'I am the one who knocks.', source: 'Breaking Bad', kind: 'SERIES • 2011' },
  { quote: 'Anyone can wear the mask.', source: 'Spider-Man: Into the Spider-Verse', kind: 'FILM • 2018' },
  { quote: 'Friends don’t lie.', source: 'Stranger Things', kind: 'SERIES • 2016' },
  { quote: 'Do not go gentle into that good night.', source: 'Interstellar', kind: 'FILM • 2014' },
  { quote: 'You’re gonna need a bigger boat.', source: 'Jaws', kind: 'FILM • 1975' },
  { quote: 'By order of the Peaky Blinders.', source: 'Peaky Blinders', kind: 'SERIES • 2013' },
  { quote: 'May the Force be with you.', source: 'Star Wars', kind: 'FILM • 1977' },
  { quote: 'What we do in life echoes in eternity.', source: 'Gladiator', kind: 'FILM • 2000' },
  { quote: 'Winter is coming.', source: 'Game of Thrones', kind: 'SERIES • 2011' },
] as const;

export function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(Math.floor(Math.random() * CINEMA_QUOTES.length));

    const fadeTimer = window.setTimeout(() => setFading(true), 2900);
    const hideTimer = window.setTimeout(() => setVisible(false), 3400);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  function dismiss() {
    setFading(true);
    window.setTimeout(() => setVisible(false), 250);
  }

  if (!visible) return null;
  const current = CINEMA_QUOTES[index];

  return (
    <div className={`ag-splash ${fading ? 'is-fading' : ''}`} role="status" aria-live="polite">
      <div className="ag-splash-halftone" aria-hidden="true" />
      <div className="ag-splash-glow" aria-hidden="true" />

      <div className="ag-splash-panel">
        <div className="ag-splash-brand">
          <img src="/frame-logo.jpg" alt="FRAME logo" />
          <span>FRAME</span>
        </div>

        <div className="ag-splash-quote-wrap" key={index}>
          <span className="ag-splash-tag">{current.kind}</span>
          <blockquote className="ag-comic-quote">“{current.quote}”</blockquote>
          <cite className="ag-splash-source">— {current.source}</cite>
        </div>

        <div className="ag-splash-bar" aria-hidden="true">
          <span />
        </div>

        <button type="button" className="ag-splash-skip" onClick={dismiss}>
          Skip
        </button>
      </div>
    </div>
  );
}
