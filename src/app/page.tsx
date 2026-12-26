'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bookmark,
  BookmarkCheck,
  ChevronRight,
  Clapperboard,
  Compass,
  Film,
  Flame,
  Moon,
  Play,
  Shuffle,
  Sun,
  Tv,
  X,
  Zap,
} from 'lucide-react';
import { PosterCard } from '@/components/PosterCard';
import type { Item, Row } from '@/lib/types';
import { mediaSrc } from '@/lib/media';
import { recordActivity, readActivity } from '@/lib/activity';
import {
  formatPlaybackTime,
  pickRandomItem,
  readWatchProgress,
  removeWatchProgress,
  type WatchProgressEntry,
} from '@/lib/watchProgress';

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
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(true);
  const [saved, setSaved] = useState<Item[]>([]);
  const [continueList, setContinueList] = useState<WatchProgressEntry[]>([]);
  const [becauseSeed, setBecauseSeed] = useState<{ title: string; items: Item[] } | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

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
      setContinueList(readWatchProgress());
      setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
    } catch { /* local preferences are optional */ }
    const refresh = () => setSaved(readSaved());
    const refreshProgress = () => setContinueList(readWatchProgress());
    const refreshTheme = () => setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
    window.addEventListener('storage', refresh);
    window.addEventListener('frame-list-changed', refresh);
    window.addEventListener('frame-progress-changed', refreshProgress);
    window.addEventListener('frame-theme-changed', refreshTheme);
    return () => {
      active = false;
      window.removeEventListener('storage', refresh);
      window.removeEventListener('frame-list-changed', refresh);
      window.removeEventListener('frame-progress-changed', refreshProgress);
      window.removeEventListener('frame-theme-changed', refreshTheme);
    };
  }, []);

  const titles = useMemo(() => rows.flatMap(row => row.items), [rows]);
  const heroSlides = useMemo(() => titles.slice(0, 7), [titles]);

  useEffect(() => {
    const seed = continueList[0]
      ? { id: continueList[0].id, title: continueList[0].title, kind: continueList[0].kind }
      : readActivity().find((e) => e.action === 'rated' && (e.score || 0) >= 3.5)?.item;
    if (!seed) {
      setBecauseSeed(null);
      return;
    }
    const qs = new URLSearchParams();
    if (seed.kind) qs.set('type', seed.kind);
    let alive = true;
    fetch(`/api/v1/browse?${qs}`)
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data) => {
        if (!alive) return;
        const recs = ((data?.items || []) as Item[]).filter((item) => item.id !== seed.id).slice(0, 6);
        if (recs.length > 0) setBecauseSeed({ title: seed.title, items: recs });
      })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [continueList]);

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

  function toggleMobileTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem('frame-theme', next);
      window.dispatchEvent(new Event('frame-theme-changed'));
    } catch { /* ignore */ }
  }

  function surpriseMe() {
    const pick = pickRandomItem(titles);
    if (pick) router.push(`/title/${encodeURIComponent(pick.id)}`);
  }

  return <div className="ag-home">
    <section className="ag-hero" aria-label="Featured title">
      <div className="ag-hero-bg" aria-hidden="true">
        <img src={heroImage} alt="" />
      </div>
      <div className="ag-hero-scrim" aria-hidden="true" />

      <div className="ag-hero-mobile-top">
        <span className="ag-hero-page-title">Home</span>
        <div className="ag-mobile-top-actions">
          <button type="button" className="ag-hero-avatar ag-mobile-theme-btn" onClick={toggleMobileTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
            {theme === 'dark' ? <Sun size={16} strokeWidth={2} /> : <Moon size={16} strokeWidth={2} />}
          </button>
          <Link href="/my-list" className="ag-hero-avatar" aria-label="Library">F</Link>
        </div>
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
          {titles.length > 1 && (
            <button
              type="button"
              className="ag-save-glass ag-surprise-btn"
              onClick={surpriseMe}
              aria-label="Surprise me with a random title"
              title="Surprise me"
            >
              <Shuffle size={16} strokeWidth={2} />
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
      {continueList.length > 0 && (
        <section className="ag-section" aria-label="Continue watching">
          <div className="ag-section-heading">
            <h2>Continue Watching</h2>
          </div>
          <div className="ag-continue-rail">
            {continueList.map((entry) => {
              const pct = entry.duration > 0 ? Math.min(100, Math.max(4, Math.round((entry.currentTime / entry.duration) * 100))) : 0;
              const poster = mediaSrc(entry.poster);
              const watchHref = `/watch?id=${encodeURIComponent(entry.id)}&group=${encodeURIComponent(entry.groupKey)}&ep=${entry.episodeIndex}`;
              return (
                <article className="ag-continue-card" key={`${entry.id}-${entry.episodeIndex}`}>
                  <Link href={watchHref} className="ag-continue-thumb">
                    {poster ? <img src={poster} alt={entry.title} loading="lazy" /> : <div className="ag-continue-fallback">{entry.title.slice(0, 1)}</div>}
                    <span className="ag-continue-play"><Play size={16} fill="currentColor" /></span>
                    <div className="ag-continue-bar"><span style={{ width: `${pct}%` }} /></div>
                  </Link>
                  <button
                    type="button"
                    className="ag-continue-remove"
                    aria-label={`Remove ${entry.title} from Continue Watching`}
                    onClick={() => removeWatchProgress(entry.id)}
                  >
                    <X size={13} />
                  </button>
                  <div className="ag-continue-meta">
                    <Link href={watchHref}><strong>{entry.title}</strong></Link>
                    <span>
                      {entry.episodeLabel ? `${entry.episodeLabel} · ` : ''}
                      {formatPlaybackTime(entry.currentTime)}
                      {entry.duration > 0 ? ` / ${formatPlaybackTime(entry.duration)}` : ''}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {becauseSeed && (
        <section className="ag-section" aria-label={`Because you watched ${becauseSeed.title}`}>
          <Link href="/explore" className="ag-section-heading">
            <h2>Because You Watched {becauseSeed.title}</h2>
            <ChevronRight size={19} strokeWidth={2.2} />
          </Link>
          <div className="ag-poster-rail">
            {becauseSeed.items.map((item, idx) => <PosterCard item={item} key={item.id} index={idx} />)}
          </div>
        </section>
      )}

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
