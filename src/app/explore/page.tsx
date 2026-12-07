'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight, Film, Ghost, Heart, Orbit, SlidersHorizontal, Smile } from 'lucide-react';
import { PosterCard } from '@/components/PosterCard';
import type { Item } from '@/lib/types';

const filters = {
  type: ['All', 'movie', 'series', 'anime'],
  genre: ['All', 'action', 'comedy', 'drama', 'thriller', 'horror', 'romance', 'sci-fi', 'animation', 'crime'],
  lang: ['All', 'hindi', 'english', 'dual-audio', 'korean', 'tamil'],
  industry: ['All', 'hollywood', 'bollywood'],
  year: ['All', '2026', '2025', '2024', '2023', '2022', '2021', '2020'],
};

const genres = [
  { name: 'Horror', tone: 'rose', query: 'horror', sub: 'After dark', icon: Ghost },
  { name: 'Sci-Fi', tone: 'blue', query: 'sci-fi', sub: 'Other worlds', icon: Orbit },
  { name: 'Romance', tone: 'violet', query: 'romance', sub: 'Feel something', icon: Heart },
  { name: 'Comedy', tone: 'amber', query: 'comedy', sub: 'Lighten up', icon: Smile },
] as const;

function ExploreContent() {
  const sp = useSearchParams();
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState('All');

  useEffect(() => {
    const initial: Record<string, string> = {};
    for (const key of ['type', 'genre', 'lang', 'industry', 'year']) {
      if (sp.get(key)) initial[key] = sp.get(key)!;
    }
    setActive(initial);
    if (initial.type === 'series') setSection('Shows');
    else if (initial.type === 'movie') setSection('Movies');
  }, [sp]);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams(Object.entries(active).filter(([, value]) => value && value !== 'All'));
    fetch(`/api/v1/browse?${qs}`)
      .then(response => response.json())
      .then(data => setItems(data.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [active]);

  function selectSection(value: string) {
    setSection(value);
    const next = { ...active };
    delete next.type;
    if (value === 'Movies') next.type = 'movie';
    if (value === 'Shows') next.type = 'series';
    setActive(next);
  }

  function setGenre(genre: string) {
    setActive(current => ({ ...current, genre }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="ag-page">
      <div className="ag-mobile-top">
        <span className="ag-hero-page-title">Explore</span>
        <Link href="/my-list" className="ag-hero-avatar" aria-label="Library">F</Link>
      </div>
      <header className="ag-page-head">
        <span className="ag-hero-eyebrow">CATALOG</span>
        <h1>Explore</h1>
        <p>Browse films, series, and anime by genre, language, or year.</p>

        <div className="ag-pill-tabs" role="tablist" aria-label="Browse type">
          {['All', 'Movies', 'Shows'].map(value => (
            <button
              type="button"
              key={value}
              role="tab"
              aria-selected={section === value}
              className={section === value ? 'active' : ''}
              onClick={() => selectSection(value)}
            >
              {value}
            </button>
          ))}
        </div>
      </header>

      <section className="ag-section" aria-label="Genres">
        <div className="ag-row-meta">
          <h2 className="ag-inline-heading">Browse by Genre <ChevronRight size={18} strokeWidth={2.2} /></h2>
          <span>{items.length} titles</span>
        </div>
        <div className="ag-channels-row ag-genres-4">
          {genres.map(({ name, tone, query, sub, icon: Icon }) => (
            <button type="button" key={name} className="ag-channel-card" onClick={() => setGenre(query)}>
              <span className={`jh-channel-icon tone-${tone}`}><Icon size={18} strokeWidth={1.85} /></span>
              <div>
                <strong>{name}</strong>
                <span>{sub}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="ag-filter-panel">
        <div className="ag-filter-title">
          <SlidersHorizontal size={15} strokeWidth={1.85} />
          <span>Refine</span>
        </div>
        {Object.entries(filters).map(([key, values]) => (
          <div className="ag-filter-row" key={key}>
            <span className="ag-filter-label">{key}</span>
            <div className="ag-filter-options">
              {values.map(value => (
                <button
                  type="button"
                  key={value}
                  className={`ag-filter-chip ${(active[key] || 'All') === value ? 'active' : ''}`}
                  onClick={() => setActive(current => ({ ...current, [key]: value === 'All' ? '' : value }))}
                >
                  {value === 'All' ? 'All' : value.replace('-', ' ')}
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="ag-section">
        <div className="ag-row-meta">
          <h2>{loading ? 'Updating…' : `${items.length} Titles`}</h2>
          <span>Newest first</span>
        </div>

        {loading ? (
          <div className="lb-loading"><i /> Loading catalog…</div>
        ) : items.length ? (
          <div className="ag-poster-grid">
            {items.map((item, index) => <PosterCard item={item} key={item.id} index={index} />)}
          </div>
        ) : (
          <div className="ag-empty-box">
            <Film size={22} strokeWidth={1.75} />
            <h3>No matches found</h3>
            <p>Try clearing a filter to see more titles.</p>
            <button type="button" className="ag-play-glass" onClick={() => setActive({})}>Clear filters</button>
          </div>
        )}
      </section>
    </div>
  );
}

export default function Explore() {
  return <Suspense fallback={<div className="ag-page"><div className="lb-loading"><i /> Loading films…</div></div>}><ExploreContent /></Suspense>;
}
