'use client';
import { Suspense, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Clock3, Mic, Search as SearchIcon, X } from 'lucide-react';
import { PosterCard } from '@/components/PosterCard';
import type { Item } from '@/lib/types';

const searchFilters = ['All', 'Films', 'Shows'] as const;

function SearchContent() {
  const params = useSearchParams();
  const router = useRouter();
  const term = params.get('q') || '';
  const [query, setQuery] = useState(term);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<(typeof searchFilters)[number]>('All');
  const [recent, setRecent] = useState<string[]>([]);
  const [voiceNote, setVoiceNote] = useState('');

  useEffect(() => {
    setQuery(term);
    try { setRecent(JSON.parse(window.localStorage.getItem('frame-recent-search') || '[]')); } catch { setRecent([]); }
    if (!term.trim()) { setItems([]); setLoading(false); return; }
    let active = true;
    setLoading(true);
    fetch(`/api/v1/search?q=${encodeURIComponent(term)}`).then(async response => {
      const data = await response.json();
      if (!response.ok || data.error) throw new Error(data.error || 'Search failed');
      return data.items || [];
    }).then(results => { if (active) setItems(results); }).catch(() => { if (active) setItems([]); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [term]);

  const visibleItems = useMemo(() => {
    if (filter === 'Shows') return items.filter(item => /series|show/i.test(item.kind || ''));
    if (filter === 'Films') return items.filter(item => !/series|show/i.test(item.kind || ''));
    return items;
  }, [filter, items]);

  function openSearch(value: string) {
    const trimmed = value.trim();
    if (!trimmed) return;
    setQuery(trimmed);
    const next = [trimmed, ...recent.filter(item => item.toLowerCase() !== trimmed.toLowerCase())].slice(0, 6);
    setRecent(next);
    try { window.localStorage.setItem('frame-recent-search', JSON.stringify(next)); } catch { /* recents are optional */ }
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); openSearch(query); }

  function voiceSearch() {
    const Speech = (window as Window & { SpeechRecognition?: new () => { lang: string; onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: (() => void) | null; start: () => void }; webkitSpeechRecognition?: new () => { lang: string; onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: (() => void) | null; start: () => void } }).SpeechRecognition || (window as Window & { webkitSpeechRecognition?: new () => { lang: string; onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: (() => void) | null; start: () => void } }).webkitSpeechRecognition;
    if (!Speech) { setVoiceNote('Voice search is not supported in this browser.'); return; }
    setVoiceNote('Listening…');
    const recognition = new Speech();
    recognition.lang = 'en-IN';
    recognition.onresult = event => { const heard = event.results[0]?.[0]?.transcript || ''; if (heard) openSearch(heard); setVoiceNote(''); };
    recognition.onerror = () => setVoiceNote('Could not hear that. Try typing instead.');
    try { recognition.start(); } catch { setVoiceNote('Microphone permission is needed for voice search.'); }
  }

  function clearRecent() { setRecent([]); try { window.localStorage.removeItem('frame-recent-search'); } catch { /* optional */ } }

  return (
    <div className="ag-page">
      <div className="ag-mobile-top">
        <span className="ag-hero-page-title">Search</span>
        <Link href="/my-list" className="ag-hero-avatar" aria-label="Library">F</Link>
      </div>
      <header className="ag-page-head">
        <span className="ag-hero-eyebrow">CATALOG SEARCH</span>
        <h1>Search</h1>
        <p>Find films, series, and anime across FRAME.</p>

        <form className="ag-search-bar" role="search" onSubmit={submit}>
          <SearchIcon size={18} strokeWidth={1.85} />
          <input
            autoFocus
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Titles, genres, stories…"
            aria-label="Search films and series"
          />
          {query && (
            <button type="button" className="ag-search-icon-btn" onClick={() => setQuery('')} aria-label="Clear search">
              <X size={16} strokeWidth={2} />
            </button>
          )}
          <button type="button" className="ag-search-icon-btn" onClick={voiceSearch} aria-label="Search by voice">
            <Mic size={16} strokeWidth={2} />
          </button>
          <button type="submit" className="ag-search-go" aria-label="Search">
            <ArrowRight size={16} strokeWidth={2.2} />
          </button>
        </form>

        {voiceNote && <div className="ag-voice-note" role="status">{voiceNote}</div>}

        <div className="ag-pill-tabs" role="tablist" aria-label="Search type">
          {searchFilters.map(value => (
            <button
              type="button"
              key={value}
              role="tab"
              aria-selected={filter === value}
              className={filter === value ? 'active' : ''}
              onClick={() => setFilter(value)}
            >
              {value}
            </button>
          ))}
        </div>
      </header>

      {!term && recent.length > 0 && (
        <section className="ag-section">
          <div className="ag-row-meta">
            <h2>Recent Searches</h2>
            <button type="button" className="ag-text-btn" onClick={clearRecent}>Clear all</button>
          </div>
          <div className="ag-chip-list">
            {recent.map(value => (
              <button type="button" className="ag-chip" key={value} onClick={() => openSearch(value)}>
                <Clock3 size={14} strokeWidth={1.85} />
                <span>{value}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {!term && !recent.length && (
        <section className="ag-section">
          <div className="ag-row-meta">
            <h2>Quick Search</h2>
          </div>
          <div className="ag-chip-list">
            {['Action', 'Comedy', 'Anime', 'Drama', 'Sci-Fi', 'Thriller'].map(label => (
              <button type="button" className="ag-chip" key={label} onClick={() => openSearch(label)}>
                <span>{label}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {term && (
        <section className="ag-section">
          <div className="ag-row-meta">
            <h2>{loading ? 'Searching…' : `Results for “${term}”`}</h2>
            <span>{visibleItems.length} {visibleItems.length === 1 ? 'title' : 'titles'}</span>
          </div>

          {loading ? (
            <div className="lb-loading"><i /> Finding titles…</div>
          ) : visibleItems.length ? (
            <div className="ag-poster-grid">
              {visibleItems.map((item, index) => <PosterCard item={item} key={item.id} index={index} />)}
            </div>
          ) : (
            <div className="ag-empty-box">
              <SearchIcon size={22} strokeWidth={1.75} />
              <h3>No matches found</h3>
              <p>Try another title, genre, or a shorter search term.</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default function SearchPage() {
  return <Suspense fallback={<div className="ag-page"><div className="lb-loading"><i /> Opening search…</div></div>}><SearchContent /></Suspense>;
}
