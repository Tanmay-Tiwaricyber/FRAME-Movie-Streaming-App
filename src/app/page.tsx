'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  BookmarkCheck,
  ChevronRight,
  Clapperboard,
  Compass,
  Film,
  Flame,
  Tv,
  Zap,
} from 'lucide-react';
import { PosterCard } from '@/components/PosterCard';
import type { Item, Row } from '@/lib/types';
import { mediaSrc } from '@/lib/media';
import { recordActivity } from '@/lib/activity';

function readSaved() {
  try { return JSON.parse(window.localStorage.getItem('frame-list') || '[]') as Item[]; }
  catch { return []; }
}

function cleanHeroSummary(raw: string | undefined, title: string | undefined) {
  if (!raw) return 'Stream curated films, series & anime.';
  const cleaned = raw
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\b(480p|720p|1080p|2160p|4k|web-dl|webrip|bluray|hdrip|x264|x265|hevc|aac|dual\s*audio|primevideo|netflix|hotstar|hindi|korean|english|tamil|telugu|k-drama|series|added)\b/gi, ' ')
    .replace(/[:|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || (title && cleaned.toLowerCase() === title.toLowerCase()) || cleaned.length < 18) {
    return 'Stream curated films, series & anime.';
  }
  return cleaned;
}

const channels = [
  { title: 'Cinema', sub: 'Feature films', href: '/explore?type=movie', icon: Clapperboard, tone: 'blue' },
  { title: 'Series', sub: 'TV & Drama', href: '/explore?type=series', icon: Tv, tone: 'indigo' },
  { title: 'Anime', sub: 'Sub & Dub', href: '/explore?type=anime', icon: Film, tone: 'violet' },
  { title: 'Action', sub: 'High energy', href: '/explore?genre=action', icon: Zap, tone: 'amber' },
  { title: '2026 Hits', sub: 'New releases', href: '/explore?year=2026', icon: Flame, tone: 'rose' },
  { title: 'Discover', sub: 'All genres', href: '/explore', icon: Compass, tone: 'emerald' },
] as const;

export default function Home() {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(true);
  const [saved, setSaved] = useState<Item[]>([]);
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    let active = true;
    fetch('/api/v1/home').then(response => {
      if (!response.ok) throw new Error('Catalog request failed');
      return response.json();
    }).then(data => { if (active) setRows(data.rows || []); })
      .catch(() => { if (active) setRows([]); })
      .finally(() => { if (active) setBusy(false); });
    try {
      setSaved(readSaved());
    } catch { /* local preferences are optional */ }
    const refresh = () => setSaved(readSaved());
    window.addEventListener('storage', refresh);
    window.addEventListener('frame-list-changed', refresh);
    return () => { active = false; window.removeEventListener('storage', refresh); window.removeEventListener('frame-list-changed', refresh); };
  }, []);

  const titles = useMemo(() => rows.flatMap(row => row.items), [rows]);
  const heroSlides = useMemo(() => titles.slice(0, 7), [titles]);

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroIndex(index => (index + 1) % heroSlides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [heroSlides.length]);

  const featured = heroSlides[heroIndex] || titles[0];
  const heroImage = mediaSrc(featured?.poster) || '/frame-cinematic-card.jpg';
  const isSaved = !!featured && saved.some(item => item.id === featured.id);

  function toggleFeatured() {
    if (!featured) return;
    const next = isSaved ? saved.filter(item => item.id !== featured.id) : [featured, ...saved];
    setSaved(next);
    recordActivity(isSaved ? 'removed' : 'saved', featured);
    try { window.localStorage.setItem('frame-list', JSON.stringify(next)); window.dispatchEvent(new Event('frame-list-changed')); } catch { /* button stays responsive */ }
  }

  return <div className="ag-home">
    <section className="ag-hero" aria-label="Featured title">
      <div className="ag-hero-bg" aria-hidden="true">
        <img src={heroImage} alt="" />
      </div>
      <div className="ag-hero-scrim" aria-hidden="true" />

      <div className="ag-hero-mobile-top">
        <span className="ag-hero-page-title">Home</span>
        <Link href="/my-list" className="ag-hero-avatar" aria-label="Library">F</Link>
      </div>

      <div className="ag-hero-center">
        <span className="ag-hero-eyebrow">FOR YOU</span>
        <h1>{featured?.title || 'Discover Cinema'}</h1>
        <p className="ag-hero-sub">
          {cleanHeroSummary(featured?.full, featured?.title)}
        </p>
        <div className="ag-hero-actions">
          <Link className="ag-play-glass" href={featured ? `/title/${encodeURIComponent(featured.id)}` : '/explore'}>
            Play
          </Link>
          {featured && (
            <button
              type="button"
              className={`ag-save-glass ${isSaved ? 'is-saved' : ''}`}
              onClick={toggleFeatured}
              aria-label={isSaved ? 'Remove from Library' : 'Add to Library'}
              title={isSaved ? 'In Library' : 'Add to Library'}
            >
              {isSaved ? <BookmarkCheck size={17} strokeWidth={2} /> : <Bookmark size={17} strokeWidth={2} />}
            </button>
          )}
        </div>

        {heroSlides.length > 1 && (
          <div className="ag-hero-dots" role="tablist" aria-label="Featured slides">
            {heroSlides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={index === heroIndex}
                aria-label={`Slide ${index + 1}: ${slide.title}`}
                className={`ag-dot ${index === heroIndex ? 'active' : ''}`}
                onClick={() => setHeroIndex(index)}
              />
            ))}
          </div>
        )}
      </div>
    </section>

    <div className="ag-content">
      <section className="ag-section" aria-label="Categories">
        <Link href="/explore" className="ag-section-heading">
          <h2>Browse Categories</h2>
          <ChevronRight size={19} strokeWidth={2.2} />
        </Link>
        <div className="ag-channels-row">
          {channels.map(({ title, sub, href, icon: Icon, tone }) => (
            <Link key={title} href={href} className="ag-channel-card">
              <span className={`jh-channel-icon tone-${tone}`}><Icon size={18} strokeWidth={1.85} /></span>
              <div>
                <strong>{title}</strong>
                <span>{sub}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <div id="lb-catalog">
        {busy && <div className="lb-loading"><i /> Loading catalog…</div>}
        {!busy && !rows.length && (
          <div className="lb-empty">
            <Film size={20} strokeWidth={1.75} />
            <div>
              <b>Catalog is temporarily unavailable.</b>
              <span>Please try refreshing in a moment.</span>
            </div>
            <button type="button" onClick={() => window.location.reload()}>Refresh</button>
          </div>
        )}
        {rows.slice(0, 6).map(row => (
          <section className="ag-section" key={`${row.src}-${row.cat}`}>
            <Link href={`/explore?src=${row.src}&cat=${row.cat}`} className="ag-section-heading">
              <h2>{row.title}</h2>
              <ChevronRight size={19} strokeWidth={2.2} />
            </Link>
            <div className="ag-poster-rail">
              {row.items.slice(0, 6).map((item, itemIndex) => <PosterCard item={item} key={item.id} index={itemIndex} />)}
            </div>
          </section>
        ))}
      </div>
    </div>
  </div>;
}
