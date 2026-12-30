'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft, Check, ChevronDown, ChevronRight, ChevronUp, Copy, ExternalLink, Eye, EyeOff,
  Film, FolderPlus, LoaderCircle, Play, Plus, Share2, Star, Tv, X,
} from 'lucide-react';
import { PosterCard } from '@/components/PosterCard';
import type { Detail, Item } from '@/lib/types';
import { mediaSrc } from '@/lib/media';
import { readActivity, recordActivity } from '@/lib/activity';
import { formatPlaybackTime, getTitleProgress, type WatchProgressEntry } from '@/lib/watchProgress';
import {
  createFolder,
  getTitleNote,
  getTitleStatus,
  readFolders,
  saveTitleNote,
  setTitleStatus,
  toggleItemInFolder,
  type WatchFolder,
  type WatchStatus,
} from '@/lib/watchlistStore';
import type { WatchProviderItem } from '@/app/api/v1/providers/route';

function detectLanguageSlug(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('hindi')) return 'hindi';
  if (lower.includes('tamil')) return 'tamil';
  if (lower.includes('telugu')) return 'telugu';
  if (lower.includes('korean') || lower.includes('k-drama')) return 'korean';
  if (lower.includes('dual')) return 'dual-audio';
  if (lower.includes('english')) return 'english';
  return '';
}

function normalizeGenreSlug(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('sci')) return 'sci-fi';
  if (lower.includes('action')) return 'action';
  if (lower.includes('comedy')) return 'comedy';
  if (lower.includes('drama')) return 'drama';
  if (lower.includes('thriller')) return 'thriller';
  if (lower.includes('horror')) return 'horror';
  if (lower.includes('roman')) return 'romance';
  if (lower.includes('anim')) return 'animation';
  if (lower.includes('crime')) return 'crime';
  return '';
}

export default function TitlePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [rating, setRating] = useState(0);
  const [logged, setLogged] = useState(false);
  const [toast, setToast] = useState('');
  const [progress, setProgress] = useState<WatchProgressEntry | null>(null);

  const [watchStatus, setWatchStatus] = useState<WatchStatus>('plan');
  const [folders, setFolders] = useState<WatchFolder[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const [synopsisExpanded, setSynopsisExpanded] = useState(false);
  const [ratingExpanded, setRatingExpanded] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [spoilerShield, setSpoilerShield] = useState(true);
  const [noteRevealed, setNoteRevealed] = useState(false);

  const [trailerOpen, setTrailerOpen] = useState(false);
  const [trailerVideoId, setTrailerVideoId] = useState<string | null>(null);
  const [trailerLoading, setTrailerLoading] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const [providers, setProviders] = useState<WatchProviderItem[]>([]);
  const [justWatchLink, setJustWatchLink] = useState('');
  const [providersLoading, setProvidersLoading] = useState(true);

  const [similarItems, setSimilarItems] = useState<Item[]>([]);
  const [similarLoading, setSimilarLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/title/${encodeURIComponent(id)}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || data.error) throw new Error(data.error || 'Could not load this title.');
        if (!active) return;
        setDetail(data);

        try {
          const list = JSON.parse(window.localStorage.getItem('frame-list') || '[]') as Item[];
          setSaved(list.some((item) => item.id === id));
          const stored = Number(window.localStorage.getItem(`frame-rating-${id}`));
          if (Number.isFinite(stored) && stored >= 0 && stored <= 5) setRating(stored);
          setLogged(readActivity().some((event) => event.item.id === id && event.action === 'rated'));
          setProgress(getTitleProgress(id));
          setWatchStatus(getTitleStatus(id));
          setFolders(readFolders());
          const existingNote = getTitleNote(id);
          if (existingNote) {
            setNoteText(existingNote.text);
            setSpoilerShield(existingNote.spoilerFree ?? true);
          }
        } catch {
          setSaved(false);
        }

        // Fetch TMDB India official watch providers
        const pQs = new URLSearchParams({
          title: data?.meta?.name || data?.title || '',
          kind: data?.kind || '',
        });
        if (data?.year) pQs.set('year', String(data.year));
        if (data?.imdb) pQs.set('imdb', data.imdb);
        setProvidersLoading(true);
        fetch(`/api/v1/providers?${pQs}`)
          .then((r) => (r.ok ? r.json() : { providers: [] }))
          .then((pData) => {
            if (!active) return;
            setProviders(pData?.providers || []);
            setJustWatchLink(pData?.justWatchLink || '');
          })
          .catch(() => undefined)
          .finally(() => {
            if (active) setProvidersLoading(false);
          });

        // Fetch similar titles matched on language and genre first
        const langSlug = detectLanguageSlug(`${data?.full || ''} ${data?.title || ''}`);
        const genreSlug = normalizeGenreSlug(data?.meta?.genres?.[0] || '');
        const kindParam = data?.kind || '';
        setSimilarLoading(true);

        const langGenreQs = new URLSearchParams();
        if (langSlug) langGenreQs.set('lang', langSlug);
        if (genreSlug) langGenreQs.set('genre', genreSlug);

        Promise.all([
          langSlug && genreSlug
            ? fetch(`/api/v1/browse?${langGenreQs}`).then((r) => (r.ok ? r.json() : { items: [] })).catch(() => ({ items: [] }))
            : Promise.resolve({ items: [] }),
          langSlug
            ? fetch(`/api/v1/browse?lang=${encodeURIComponent(langSlug)}`).then((r) => (r.ok ? r.json() : { items: [] })).catch(() => ({ items: [] }))
            : Promise.resolve({ items: [] }),
          genreSlug
            ? fetch(`/api/v1/browse?genre=${encodeURIComponent(genreSlug)}`).then((r) => (r.ok ? r.json() : { items: [] })).catch(() => ({ items: [] }))
            : Promise.resolve({ items: [] }),
          kindParam
            ? fetch(`/api/v1/browse?type=${encodeURIComponent(kindParam)}`).then((r) => (r.ok ? r.json() : { items: [] })).catch(() => ({ items: [] }))
            : Promise.resolve({ items: [] }),
        ])
          .then(([bothRes, langRes, genreRes, typeRes]) => {
            if (!active) return;
            const pool: Item[] = [
              ...((bothRes?.items || []) as Item[]),
              ...((langRes?.items || []) as Item[]),
              ...((genreRes?.items || []) as Item[]),
              ...((typeRes?.items || []) as Item[]),
            ];
            const seen = new Set<string>();
            const deduped: Item[] = [];
            for (const item of pool) {
              if (!item?.id || item.id === id || seen.has(item.id)) continue;
              seen.add(item.id);
              deduped.push(item);
            }
            setSimilarItems(deduped.slice(0, 12));
          })
          .finally(() => {
            if (active) setSimilarLoading(false);
          });
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Could not load this title.');
      });

    return () => {
      active = false;
    };
  }, [id]);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2400);
  }

  function toggleSaved() {
    if (!detail) return;
    try {
      const list = JSON.parse(window.localStorage.getItem('frame-list') || '[]') as Item[];
      const exists = list.some((item) => item.id === id);
      const next = exists
        ? list.filter((item) => item.id !== id)
        : [{ id, title: detail.meta?.name || detail.title, poster: detail.meta?.poster, year: detail.year, kind: detail.kind }, ...list];
      window.localStorage.setItem('frame-list', JSON.stringify(next));
      recordActivity(exists ? 'removed' : 'saved', {
        id,
        title: detail.meta?.name || detail.title,
        poster: detail.meta?.poster,
        year: detail.year,
        kind: detail.kind,
      });
      setSaved(!exists);
      window.dispatchEvent(new Event('frame-list-changed'));
      showToast(exists ? 'Removed from Watchlist' : 'Added to Watchlist');
    } catch {
      showToast('Could not update Watchlist');
    }
  }

  async function copyUrlFallback(url: string): Promise<boolean> {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        return true;
      }
    } catch {
      /* fallback below */
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }

  async function shareTitle() {
    const url = window.location.href;
    const displayTitle = detail?.meta?.name || detail?.title || 'FRAME';
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: displayTitle, text: `Check out ${displayTitle} on FRAME`, url });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    const copied = await copyUrlFallback(url);
    if (copied) showToast('Link copied to clipboard');
    setShareOpen(true);
  }

  async function openTrailer() {
    setTrailerOpen(true);
    if (trailerVideoId || !detail) return;
    const query = `${detail.meta?.name || detail.title} ${detail.year || ''} official trailer`.trim();
    setTrailerLoading(true);
    try {
      const res = await fetch(`/api/v1/trailer?q=${encodeURIComponent(query)}`);
      const data = (await res.json()) as { videoId?: string | null };
      setTrailerVideoId(data?.videoId || null);
    } catch {
      setTrailerVideoId(null);
    } finally {
      setTrailerLoading(false);
    }
  }

  if (!detail) {
    if (error) {
      return (
        <div className="md-shell md-error-wrap">
          <div className="md-error-card">
            <span className="md-eyebrow">TITLE UNAVAILABLE</span>
            <h1>We couldn’t open this title.</h1>
            <p>{error}</p>
            <Link href="/explore" className="md-pill-white">
              <ArrowLeft size={16} /> Back to Explore
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="md-shell md-skeleton" aria-label="Loading title">
        <div className="md-skel-hero" />
        <div className="md-body">
          <div className="md-skel-actions">
            <div className="md-skel-pill" />
            <div className="md-skel-circle" />
          </div>
          <div className="md-skel-chips" />
          <div className="md-skel-card" />
          <div className="md-skel-card" />
        </div>
      </div>
    );
  }

  const meta = detail.meta || {};
  const displayTitle = meta.name || detail.title;
  const poster = mediaSrc(meta.poster);
  const backdrop = meta.background || '';
  const hasBackdrop = !!backdrop;
  const heroArt = backdrop || poster;
  const synopsis = meta.description || detail.plot || '';
  const trailerQuery = `${displayTitle} ${detail.year || ''} official trailer`.trim();
  const activityItem: Item = { id, title: displayTitle, poster: meta.poster, year: detail.year, kind: detail.kind };

  const metaParts: string[] = [];
  if (meta.genres?.length) metaParts.push(meta.genres.slice(0, 2).join(', '));
  if (detail.year) metaParts.push(String(detail.year));
  if (meta.runtime) metaParts.push(meta.runtime);

  const firstGroup = detail.groups?.[0]?.k;
  const watchHref = progress?.groupKey
    ? `/watch?id=${encodeURIComponent(id)}&group=${encodeURIComponent(progress.groupKey)}&ep=${progress.episodeIndex}`
    : firstGroup
      ? `/watch?id=${encodeURIComponent(id)}&group=${encodeURIComponent(firstGroup)}`
      : '';
  const hasResume = !!watchHref && !!progress && progress.currentTime > 15;
  const progressPct =
    hasResume && progress.duration > 0
      ? Math.min(100, Math.max(5, Math.round((progress.currentTime / progress.duration) * 100)))
      : 0;

  function logRating() {
    try {
      window.localStorage.setItem(`frame-rating-${id}`, String(rating));
    } catch {
      /* ignore */
    }
    recordActivity('rated', activityItem, rating);
    setLogged(true);
    showToast('Rating logged');
  }

  function handleStatusChange(next: WatchStatus) {
    setWatchStatus(next);
    setTitleStatus(id, next);
    showToast(next === 'completed' ? 'Marked Completed' : next === 'watching' ? 'Marked Watching' : 'Marked Want to Watch');
  }

  function handleCreateFolder(e: React.FormEvent) {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const updated = createFolder(newFolderName);
    const created = updated[updated.length - 1];
    if (created) {
      if (!saved) toggleSaved();
      setFolders(toggleItemInFolder(created.id, id));
    } else {
      setFolders(updated);
    }
    setNewFolderName('');
  }

  const inAnyFolder = folders.some((f) => f.itemIds.includes(id));

  return (
    <div className="md-shell">
      {toast && <div className="ag-toast" role="status">{toast}</div>}

      {/* 1. Hero + 2. Over the fade */}
      <section className="md-hero" aria-label={displayTitle}>
        <div className="md-hero-media" aria-hidden="true">
          {heroArt ? (
            <img
              src={heroArt}
              alt=""
              className={hasBackdrop ? 'md-hero-img' : 'md-hero-img md-hero-blurred-poster'}
            />
          ) : (
            <div className="md-hero-fallback" />
          )}
        </div>
        <div className="md-hero-fade" aria-hidden="true" />

        <div className="md-hero-topbar">
          <button
            type="button"
            className="md-float-btn"
            aria-label="Go back"
            onClick={() => router.back()}
          >
            <ArrowLeft size={20} />
          </button>
          <button
            type="button"
            className="md-float-btn"
            aria-label="Share title"
            onClick={() => void shareTitle()}
          >
            <Share2 size={19} />
          </button>
        </div>

        <div className="md-hero-overlay">
          <div className="md-hero-lockup">
            {poster && (
              <div className="md-hero-poster" aria-hidden="true">
                <img src={poster} alt={`${displayTitle} poster`} />
              </div>
            )}
            <div className="md-hero-info">
              <h1>{displayTitle}</h1>
              {(meta.rating || metaParts.length > 0) && (
                <div className="md-hero-meta">
                  {meta.rating && (
                    <span className="md-rating-inline">
                      <Star size={14} fill="currentColor" /> {meta.rating}
                    </span>
                  )}
                  {meta.rating && metaParts.length > 0 && <span aria-hidden="true">·</span>}
                  {metaParts.length > 0 && <span>{metaParts.join(' · ')}</span>}
                </div>
              )}

              <div className="md-actions md-actions-desktop" aria-label="Primary actions">
                {watchHref ? (
                  <Link href={watchHref} className={`md-pill-white ${hasResume ? 'md-resume-pill' : ''}`}>
                    <span className="md-resume-label">
                      <Play size={16} fill="currentColor" />{' '}
                      {hasResume
                        ? `Resume (${formatPlaybackTime(progress.currentTime)})`
                        : detail.kind === 'series'
                          ? 'Choose an episode'
                          : 'Watch now'}
                    </span>
                    {progressPct > 0 && (
                      <span className="md-resume-bar" aria-hidden="true">
                        <span style={{ width: `${progressPct}%` }} />
                      </span>
                    )}
                  </Link>
                ) : (
                  <span className="md-pill-white md-pill-disabled">
                    <Film size={16} /> No source available
                  </span>
                )}

                <button type="button" className="md-pill-secondary" onClick={() => void openTrailer()}>
                  <Tv size={16} /> Watch trailer
                </button>

                <button
                  type="button"
                  className={`md-plus-btn ${saved || inAnyFolder ? 'is-active' : ''}`}
                  aria-label="Add to watchlist or folders"
                  onClick={() => setSheetOpen(true)}
                >
                  {saved || inAnyFolder ? <Check size={20} /> : <Plus size={20} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="md-body">
        {/* 3. Actions (Mobile) */}
        <section className="md-actions md-actions-mobile" aria-label="Primary actions">
          {watchHref ? (
            <Link href={watchHref} className={`md-pill-white ${hasResume ? 'md-resume-pill' : ''}`}>
              <span className="md-resume-label">
                <Play size={16} fill="currentColor" />{' '}
                {hasResume
                  ? `Resume (${formatPlaybackTime(progress.currentTime)})`
                  : detail.kind === 'series'
                    ? 'Choose an episode'
                    : 'Watch now'}
              </span>
              {progressPct > 0 && (
                <span className="md-resume-bar" aria-hidden="true">
                  <span style={{ width: `${progressPct}%` }} />
                </span>
              )}
            </Link>
          ) : (
            <span className="md-pill-white md-pill-disabled">
              <Film size={16} /> No source available
            </span>
          )}

          <button type="button" className="md-pill-secondary" onClick={() => void openTrailer()}>
            <Tv size={16} /> Watch trailer
          </button>

          <button
            type="button"
            className={`md-plus-btn ${saved || inAnyFolder ? 'is-active' : ''}`}
            aria-label="Add to watchlist or folders"
            onClick={() => setSheetOpen(true)}
          >
            {saved || inAnyFolder ? <Check size={20} /> : <Plus size={20} />}
          </button>
        </section>

        {/* 4. Status chips */}
        <section className="md-status-row" role="group" aria-label="Watch status">
          {([
            { key: 'plan', label: 'Want to Watch' },
            { key: 'watching', label: 'Watching' },
            { key: 'completed', label: 'Completed' },
          ] as const).map(({ key, label }) => (
            <button
              key={key}
              type="button"
              className={`md-status-chip ${watchStatus === key ? 'active' : ''}`}
              onClick={() => handleStatusChange(key)}
            >
              {label}
            </button>
          ))}
        </section>

        {/* 5. Synopsis (3 lines with More), Director and Cast */}
        {(synopsis || meta.director || (meta.cast && meta.cast.length > 0)) && (
          <section className="md-card md-synopsis-card" aria-label="Synopsis and credits">
            {synopsis && (
              <div className="md-synopsis-wrap">
                <p className={synopsisExpanded ? 'md-synopsis-full' : 'md-synopsis-clamped'}>
                  {synopsis}
                </p>
                {synopsis.length > 130 && (
                  <button
                    type="button"
                    className="md-more-btn"
                    onClick={() => setSynopsisExpanded((v) => !v)}
                  >
                    {synopsisExpanded ? 'Less' : 'More'}
                  </button>
                )}
              </div>
            )}

            {(meta.director || (meta.cast && meta.cast.length > 0)) && (
              <div className="md-credits">
                {meta.director && (
                  <div className="md-credit-row">
                    <span>Director</span>
                    <strong>{meta.director}</strong>
                  </div>
                )}
                {meta.cast && meta.cast.length > 0 && (
                  <div className="md-credit-row">
                    <span>Cast</span>
                    <strong>{meta.cast.slice(0, 6).join(', ')}</strong>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* 6. Where to watch (TMDB India + JustWatch attribution) */}
        <section className="md-card md-providers-card" aria-label="Where to watch in India">
          <div className="md-card-head">
            <h2>Where to watch</h2>
            <span className="md-region-tag">India</span>
          </div>

          {providersLoading ? (
            <div className="md-providers-loading">
              <LoaderCircle size={16} className="spin" /> Checking official providers…
            </div>
          ) : providers.length > 0 ? (
            <div className="md-providers-grid">
              {providers.map((provider) => (
                <a
                  key={`${provider.id}-${provider.type}`}
                  href={justWatchLink || `https://www.justwatch.com/in/search?q=${encodeURIComponent(displayTitle)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="md-provider-item"
                >
                  <img src={provider.logo} alt={provider.name} />
                  <div>
                    <strong>{provider.name}</strong>
                    <span>{provider.type}</span>
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <p className="md-providers-empty">
              No official Indian streaming providers found in TMDB right now.
            </p>
          )}

          <a
            href={justWatchLink || `https://www.justwatch.com/in/search?q=${encodeURIComponent(displayTitle)}`}
            target="_blank"
            rel="noreferrer"
            className="md-justwatch-attr"
          >
            <span>Watch data via TMDB · Powered by <b>JustWatch</b></span>
            <ExternalLink size={13} />
          </a>
        </section>

        {/* 7. Your rating and notes (collapsed card that expands on tap) */}
        <section className="md-card md-rating-card" aria-label="Your rating and notes">
          <button
            type="button"
            className="md-rating-collapse-trigger"
            aria-expanded={ratingExpanded}
            onClick={() => setRatingExpanded((v) => !v)}
          >
            <div>
              <h2>Your rating &amp; notes</h2>
              <span>
                {rating > 0 ? `Rated ${rating.toFixed(1)}/5` : 'Tap to rate'}
                {noteText ? ' · Note saved' : ''}
              </span>
            </div>
            {ratingExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>

          {ratingExpanded && (
            <div className="md-rating-expanded">
              <div className="lb-rating-top">
                <span>SCORE</span>
                <strong>{rating.toFixed(1)}<small>/5</small></strong>
              </div>
              <input
                aria-label={`Rate ${displayTitle} from zero to five`}
                className="lb-rating-slider"
                type="range"
                min="0"
                max="5"
                step="0.5"
                value={rating}
                onChange={(event) => setRating(Number(event.target.value))}
                style={{ '--rating-progress': `${rating * 20}%` } as React.CSSProperties}
              />
              <div className="lb-rating-scale">
                <span>Not for me</span>
                <span>Love it</span>
              </div>

              <div className="ag-note-box">
                <div className="ag-note-head">
                  <span>SPOILER-FREE NOTES</span>
                  <button
                    type="button"
                    onClick={() => setNoteRevealed((v) => !v)}
                    aria-label={noteRevealed ? 'Hide note blur' : 'Reveal note'}
                  >
                    {spoilerShield && !noteRevealed ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                </div>
                <textarea
                  rows={3}
                  className={spoilerShield && !noteRevealed && noteText ? 'ag-note-blurred' : ''}
                  placeholder="Write your thoughts or who recommended this…"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  onBlur={() => saveTitleNote(id, noteText, spoilerShield)}
                />
                <div className="ag-note-foot">
                  <label>
                    <input
                      type="checkbox"
                      checked={spoilerShield}
                      onChange={(e) => {
                        setSpoilerShield(e.target.checked);
                        saveTitleNote(id, noteText, e.target.checked);
                      }}
                    />{' '}
                    Blur when idle
                  </label>
                  <button
                    type="button"
                    className="md-save-note-btn"
                    onClick={() => {
                      saveTitleNote(id, noteText, spoilerShield);
                      logRating();
                    }}
                  >
                    {logged ? 'Update Log' : 'Save & Log'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 8. Similar titles (horizontal poster row, matched on language & genre first) */}
        <section className="md-similar-block" aria-label="Similar titles">
          <div className="md-card-head">
            <h2>Similar titles</h2>
            <Link href="/explore">See all</Link>
          </div>
          {similarLoading ? (
            <div className="md-providers-loading">
              <LoaderCircle size={16} className="spin" /> Loading similar titles…
            </div>
          ) : similarItems.length > 0 ? (
            <div className="md-similar-rail">
              {similarItems.map((item, idx) => (
                <PosterCard item={item} key={item.id} index={idx} />
              ))}
            </div>
          ) : (
            <p className="md-providers-empty">No similar titles found right now.</p>
          )}
        </section>

        {/* 9. Available to watch (Versions) */}
        <section className="md-card md-versions-card" aria-label="Available versions">
          <div className="md-card-head">
            <h2>Available to watch</h2>
            <span className="md-region-tag">{detail.groups?.length || 0} OPTIONS</span>
          </div>
          {detail.groups?.length ? (
            <div className="md-versions-list">
              {detail.groups.map((group, index) => (
                <Link
                  key={group.k}
                  className="md-version-item"
                  href={`/watch?id=${encodeURIComponent(id)}&group=${encodeURIComponent(group.k)}`}
                >
                  <span className="md-version-num">{String(index + 1).padStart(2, '0')}</span>
                  <div className="md-version-copy">
                    <strong>{group.head || displayTitle}</strong>
                    <span>
                      {group.season ? `Season ${group.season} · ` : ''}
                      {group.quality || 'Available'}
                      {group.size ? ` · ${group.size}` : ''}
                    </span>
                  </div>
                  <span className="md-version-play"><Play size={13} fill="currentColor" /></span>
                  <ChevronRight size={16} className="md-version-chev" />
                </Link>
              ))}
            </div>
          ) : (
            <p className="md-providers-empty">No playable versions listed right now.</p>
          )}
        </section>
      </div>

      {/* Watchlist & Folders Bottom Sheet */}
      {sheetOpen && (
        <div className="md-sheet-backdrop" role="dialog" aria-label="Watchlist and folders" onClick={() => setSheetOpen(false)}>
          <div className="md-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="md-sheet-handle" aria-hidden="true" />
            <div className="md-sheet-head">
              <h3>Save to Watchlist &amp; Folders</h3>
              <button type="button" onClick={() => setSheetOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <button
              type="button"
              className={`md-sheet-watchlist-btn ${saved ? 'is-saved' : ''}`}
              onClick={toggleSaved}
            >
              <span>{saved ? 'In Watchlist' : 'Add to Watchlist'}</span>
              {saved ? <Check size={18} /> : <Plus size={18} />}
            </button>

            <div className="md-sheet-folders">
              <span className="md-eyebrow">FOLDERS</span>
              {folders.map((folder) => {
                const inFolder = folder.itemIds.includes(id);
                return (
                  <button
                    key={folder.id}
                    type="button"
                    className={`md-sheet-folder-row ${inFolder ? 'active' : ''}`}
                    onClick={() => {
                      if (!saved) toggleSaved();
                      setFolders(toggleItemInFolder(folder.id, id));
                    }}
                  >
                    <span>{folder.name}</span>
                    {inFolder ? <Check size={17} /> : <Plus size={17} />}
                  </button>
                );
              })}
            </div>

            <form className="md-sheet-new-folder" onSubmit={handleCreateFolder}>
              <input
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="New folder name…"
                maxLength={28}
              />
              <button type="submit" aria-label="Create folder">
                <FolderPlus size={16} /> Add
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Share Sheet Fallback */}
      {shareOpen && (
        <div className="watch-shortcuts-modal" role="dialog" aria-label="Share title" onClick={() => setShareOpen(false)}>
          <div className="watch-shortcuts-card ag-share-modal" onClick={(e) => e.stopPropagation()}>
            <div className="watch-shortcuts-head">
              <span>SHARE · {displayTitle}</span>
              <button type="button" onClick={() => setShareOpen(false)} aria-label="Close share dialog">
                <X size={16} />
              </button>
            </div>
            <div className="ag-share-copy-row">
              <input readOnly value={typeof window !== 'undefined' ? window.location.href : ''} aria-label="Title link" />
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyUrlFallback(window.location.href);
                  showToast(ok ? 'Link copied!' : 'Copy the URL manually');
                }}
              >
                <Copy size={14} /> Copy
              </button>
            </div>
            <div className="ag-share-socials">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Watch ${displayTitle} on FRAME: ${typeof window !== 'undefined' ? window.location.href : ''}`)}`}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp <ExternalLink size={12} />
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Watch ${displayTitle} on FRAME`)}&url=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : '')}`}
                target="_blank"
                rel="noreferrer"
              >
                X / Twitter <ExternalLink size={12} />
              </a>
              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : '')}&text=${encodeURIComponent(displayTitle)}`}
                target="_blank"
                rel="noreferrer"
              >
                Telegram <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Trailer Modal */}
      {trailerOpen && (
        <div className="watch-shortcuts-modal" role="dialog" aria-label="Trailer preview" onClick={() => setTrailerOpen(false)}>
          <div className="watch-shortcuts-card ag-trailer-modal" onClick={(e) => e.stopPropagation()}>
            <div className="watch-shortcuts-head">
              <span>TRAILER · {displayTitle}</span>
              <button type="button" onClick={() => setTrailerOpen(false)} aria-label="Close trailer">
                <X size={16} />
              </button>
            </div>
            <div className="ag-trailer-frame">
              {trailerLoading ? (
                <div className="ag-trailer-loading">
                  <LoaderCircle className="spin" size={24} />
                  <span>Finding official trailer…</span>
                </div>
              ) : trailerVideoId ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailerVideoId)}?autoplay=1&rel=0`}
                  title={`${displayTitle} trailer`}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="ag-trailer-loading">
                  <Tv size={26} />
                  <span>Embedded trailer unavailable.</span>
                  <a
                    className="ag-trailer-yt-btn"
                    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(trailerQuery)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Watch on YouTube <ExternalLink size={14} />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
