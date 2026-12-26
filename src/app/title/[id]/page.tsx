'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, Bookmark, Check, ChevronRight, Clock, Copy, ExternalLink, Eye, EyeOff,
  Film, Folder, LoaderCircle, Play, Share2, Star, Tv, X,
} from 'lucide-react';
import { PosterCard } from '@/components/PosterCard';
import type { Detail, Item } from '@/lib/types';
import { mediaSrc } from '@/lib/media';
import { readActivity, recordActivity } from '@/lib/activity';
import { formatPlaybackTime, getTitleProgress, type WatchProgressEntry } from '@/lib/watchProgress';
import {
  getTitleNote,
  getTitleStatus,
  readFolders,
  saveTitleNote,
  setTitleStatus,
  toggleItemInFolder,
  type WatchFolder,
  type WatchStatus,
} from '@/lib/watchlistStore';

export default function TitlePage() {
  const { id } = useParams<{ id: string }>();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [posterFailed, setPosterFailed] = useState(false);
  const [rating, setRating] = useState(0);
  const [logged, setLogged] = useState(false);
  const [detailTab, setDetailTab] = useState('Similar');
  const [toast, setToast] = useState('');
  const [progress, setProgress] = useState<WatchProgressEntry | null>(null);

  const [watchStatus, setWatchStatus] = useState<WatchStatus>('plan');
  const [folders, setFolders] = useState<WatchFolder[]>([]);
  const [noteText, setNoteText] = useState('');
  const [spoilerShield, setSpoilerShield] = useState(true);
  const [noteRevealed, setNoteRevealed] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [trailerVideoId, setTrailerVideoId] = useState<string | null>(null);
  const [trailerLoading, setTrailerLoading] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [similarItems, setSimilarItems] = useState<Item[]>([]);
  const [similarLoading, setSimilarLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/title/${encodeURIComponent(id)}`).then(async response => {
      const data = await response.json();
      if (!response.ok || data.error) throw new Error(data.error || 'Could not load this title.');
      if (!active) return;
      setDetail(data);
      try {
        const list = JSON.parse(window.localStorage.getItem('frame-list') || '[]') as Item[];
        setSaved(list.some(item => item.id === id));
        const stored = Number(window.localStorage.getItem(`frame-rating-${id}`));
        if (Number.isFinite(stored) && stored >= 0 && stored <= 5) setRating(stored);
        setLogged(readActivity().some(event => event.item.id === id && event.action === 'rated'));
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

      // Fetch similar titles with smart genre normalization + type + home fallbacks
      const rawGenre = (data?.meta?.genres?.[0] || '').toLowerCase();
      const genreSlug = rawGenre.includes('sci') ? 'sci-fi'
        : rawGenre.includes('action') ? 'action'
          : rawGenre.includes('comedy') ? 'comedy'
            : rawGenre.includes('drama') ? 'drama'
              : rawGenre.includes('thriller') ? 'thriller'
                : rawGenre.includes('horror') ? 'horror'
                  : rawGenre.includes('roman') ? 'romance'
                    : rawGenre.includes('anim') ? 'animation'
                      : rawGenre.includes('crime') ? 'crime'
                        : '';
      const kindParam = data?.kind || '';
      setSimilarLoading(true);
      Promise.all([
        genreSlug ? fetch(`/api/v1/browse?genre=${encodeURIComponent(genreSlug)}`).then(r => r.ok ? r.json() : { items: [] }).catch(() => ({ items: [] })) : Promise.resolve({ items: [] }),
        kindParam ? fetch(`/api/v1/browse?type=${encodeURIComponent(kindParam)}`).then(r => r.ok ? r.json() : { items: [] }).catch(() => ({ items: [] })) : Promise.resolve({ items: [] }),
        fetch('/api/v1/home').then(r => r.ok ? r.json() : { rows: [] }).catch(() => ({ rows: [] })),
      ])
        .then(([genreRes, typeRes, homeRes]) => {
          if (!active) return;
          const pool: Item[] = [
            ...((genreRes?.items || []) as Item[]),
            ...((typeRes?.items || []) as Item[]),
            ...(((homeRes?.rows || []) as { items?: Item[] }[]).flatMap(r => r.items || [])),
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
    }).catch(err => {
      if (active) setError(err instanceof Error ? err.message : 'Could not load this title.');
    });
    return () => { active = false; };
  }, [id]);

  function showToast(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2400);
  }

  function toggleSaved() {
    if (!detail) return;
    try {
      const list = JSON.parse(window.localStorage.getItem('frame-list') || '[]') as Item[];
      const exists = list.some(item => item.id === id);
      const next = exists
        ? list.filter(item => item.id !== id)
        : [{ id, title: detail.title, poster: detail.meta?.poster, year: detail.year, kind: detail.kind }, ...list];
      window.localStorage.setItem('frame-list', JSON.stringify(next));
      recordActivity(exists ? 'removed' : 'saved', { id, title: detail.title, poster: detail.meta?.poster, year: detail.year, kind: detail.kind });
      setSaved(!exists);
      window.dispatchEvent(new Event('frame-list-changed'));
    } catch {
      setError('Could not update My List on this device.');
    }
  }

  if (!detail) return <div className="movie-detail-loading">
    {error ? <div className="movie-detail-error"><span className="movie-detail-kicker">TITLE UNAVAILABLE</span><h1>We couldn’t open this title.</h1><p>{error}</p><Link href="/explore" className="movie-back-link"><ArrowLeft size={15}/> Back to collection</Link></div> : <div className="movie-detail-skeleton"><div className="skeleton-poster"/><div className="skeleton-copy"><i/><i/><i/><i/></div></div>}
  </div>;

  const meta = detail.meta || {};
  const poster = mediaSrc(meta.poster);
  const firstGroup = detail.groups?.[0]?.k;
  const watchHref = progress?.groupKey
    ? `/watch?id=${encodeURIComponent(id)}&group=${encodeURIComponent(progress.groupKey)}&ep=${progress.episodeIndex}`
    : firstGroup
      ? `/watch?id=${encodeURIComponent(id)}&group=${encodeURIComponent(firstGroup)}`
      : '';
  const originalTitle = detail.full?.trim();
  const showOriginal = !!originalTitle && originalTitle.toLowerCase() !== detail.title.toLowerCase() && originalTitle.length <= 58 && !/\b(?:480p|720p|1080p|2160p|x264|x265|web-dl|webrip|bluray|hdrip|aac|dual audio|season\s*\d)\b/i.test(originalTitle);
  const activityItem: Item = { id, title: meta.name || detail.title, poster: meta.poster, year: detail.year, kind: detail.kind };
  const trailerQuery = `${meta.name || detail.title} ${detail.year || ''} official trailer`.trim();

  function logRating() {
    try { window.localStorage.setItem(`frame-rating-${id}`, String(rating)); } catch { /* session rating still available */ }
    recordActivity('rated', activityItem, rating);
    setLogged(true);
    showToast('Rating logged to diary');
  }

  async function copyUrlFallback(url: string): Promise<boolean> {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        return true;
      }
    } catch { /* try execCommand fallback */ }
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
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: activityItem.title, text: `Watch ${activityItem.title} on FRAME`, url });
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
    if (trailerVideoId) return;
    setTrailerLoading(true);
    try {
      const res = await fetch(`/api/v1/trailer?q=${encodeURIComponent(trailerQuery)}`);
      const data = (await res.json()) as { videoId?: string | null };
      setTrailerVideoId(data?.videoId || null);
    } catch {
      setTrailerVideoId(null);
    } finally {
      setTrailerLoading(false);
    }
  }

  function handleStatusChange(next: WatchStatus) {
    setWatchStatus(next);
    setTitleStatus(id, next);
    showToast(next === 'completed' ? 'Marked Completed' : next === 'watching' ? 'Marked Watching' : 'Marked Want to Watch');
  }

  return <div className="detail-page movie-detail" style={meta.background ? { '--detail-background': `url("${meta.background}")` } as React.CSSProperties : undefined}>
    {toast && <div className="ag-toast" role="status">{toast}</div>}
    <div className="movie-detail-inner">
      <div className="lb-title-topbar"><Link className="movie-back-link" href="/explore"><ArrowLeft size={15}/> <span>BACK TO COLLECTION</span></Link><div><button type="button" aria-label="Share title" onClick={() => void shareTitle()}><Share2 size={17}/></button><button type="button" aria-label={saved ? 'Remove from saved titles' : 'Save title'} onClick={toggleSaved}><Bookmark size={17} fill={saved ? 'currentColor' : 'none'}/></button></div></div>
      <section className="movie-detail-hero">
        <div className="movie-poster-frame">
          {poster && !posterFailed ? <img src={poster} alt={`${meta.name || detail.title} poster`} onError={() => setPosterFailed(true)}/> : <div className="poster-fallback"><span>{detail.title[0]}</span></div>}
          <span className="movie-poster-edge"/>
        </div>
        <div className="movie-detail-copy">
          <div className="movie-detail-eyebrow"><span className="movie-live-dot"/>{detail.kind?.toUpperCase() || 'FEATURE'} <i/> FRAME SELECTION</div>
          <h1>{meta.name || detail.title}</h1>
          {showOriginal && <p className="movie-original-title">{originalTitle}</p>}
          <div className="movie-facts">
            {detail.year && <span>{detail.year}</span>}
            {detail.kind && <><i/><span>{detail.kind.toUpperCase()}</span></>}
            {meta.runtime && <><i/><span><Clock size={13}/>{meta.runtime}</span></>}
            {meta.rating && <><i/><span className="movie-rating"><Star size={13} fill="currentColor"/>{meta.rating}</span></>}
          </div>
        </div>
        <div className="movie-detail-secondary">
          {!!meta.genres?.length && <div className="movie-genres">{meta.genres.slice(0, 5).map(genre => <span key={genre}>{genre}</span>)}</div>}

          <div className="ag-title-status-row" role="group" aria-label="Watch status">
            {([
              { key: 'plan', label: 'Want to Watch' },
              { key: 'watching', label: 'Watching' },
              { key: 'completed', label: 'Completed' },
            ] as const).map(({ key, label }) => (
              <button
                key={key}
                type="button"
                className={`ag-status-pill ${watchStatus === key ? 'active' : ''}`}
                onClick={() => handleStatusChange(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="lb-title-rating" id="lb-review">
            <div className="lb-rating-top"><span>YOUR RATING</span><strong>{rating.toFixed(1)}<small>/5</small></strong></div>
            <input aria-label={`Rate ${meta.name || detail.title} from zero to five`} className="lb-rating-slider" type="range" min="0" max="5" step="0.5" value={rating} onChange={event => setRating(Number(event.target.value))} style={{ '--rating-progress': `${rating * 20}%` } as React.CSSProperties}/>
            <div className="lb-rating-scale"><span>Not for me</span><span>Love it</span></div>
            <p className="lb-average-note"><Star size={12} fill="currentColor"/> Catalog rating {meta.rating || 'Not rated'} <i/> Scores are personal</p>

            <div className="ag-note-box">
              <div className="ag-note-head">
                <span>PERSONAL NOTES / MINI-REVIEW</span>
                <button type="button" onClick={() => setNoteRevealed(v => !v)} aria-label={noteRevealed ? 'Hide note blur' : 'Reveal note'}>
                  {spoilerShield && !noteRevealed ? <Eye size={13}/> : <EyeOff size={13}/>}
                </button>
              </div>
              <textarea
                rows={2}
                className={spoilerShield && !noteRevealed && noteText ? 'ag-note-blurred' : ''}
                placeholder="Jot down thoughts, favorite quotes, or who recommended it…"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                onBlur={() => saveTitleNote(id, noteText, spoilerShield)}
              />
              <div className="ag-note-foot">
                <label><input type="checkbox" checked={spoilerShield} onChange={(e) => { setSpoilerShield(e.target.checked); saveTitleNote(id, noteText, e.target.checked); }} /> Blur when idle</label>
                <button type="button" onClick={() => { saveTitleNote(id, noteText, spoilerShield); showToast('Note saved'); }}>Save note</button>
              </div>
            </div>
          </div>

          <div className="movie-actions">
            {watchHref ? <Link className="movie-primary-action" href={watchHref}><Play size={17} fill="currentColor"/> {progress && progress.currentTime > 15 ? `Resume (${formatPlaybackTime(progress.currentTime)})` : detail.kind === 'series' ? 'Choose an episode' : 'Watch now'}</Link> : <span className="movie-primary-action is-disabled"><Film size={16}/> No source available</span>}
            <button type="button" className="movie-list-action" onClick={() => void openTrailer()}><Tv size={16}/> Trailer</button>
            <button className={`movie-list-action ${saved ? 'is-saved' : ''}`} onClick={toggleSaved}><Bookmark size={16} fill={saved ? 'currentColor' : 'none'}/>{saved ? 'In My Box' : 'Add to watchlist'}</button>
            <button className={`lb-title-log-button ${logged ? 'is-logged' : ''}`} type="button" onClick={logRating}><Check size={15}/>{logged ? 'Logged' : 'Log'}</button>
          </div>

          <div className="ag-title-folders">
            <span><Folder size={13}/> FOLDERS:</span>
            {folders.map((folder) => {
              const inFolder = folder.itemIds.includes(id);
              return (
                <button
                  key={folder.id}
                  type="button"
                  className={`ag-folder-pill ${inFolder ? 'active' : ''}`}
                  onClick={() => {
                    if (!saved) toggleSaved();
                    setFolders(toggleItemInFolder(folder.id, id));
                  }}
                >
                  {inFolder && <Check size={11} />} {folder.name}
                </button>
              );
            })}
          </div>

          {(meta.director || meta.cast?.length) && <div className="movie-credits">
            {meta.director && <div><span>DIRECTOR</span><b>{meta.director}</b></div>}
          </div>}
        </div>
      </section>

      {shareOpen && (
        <div className="watch-shortcuts-modal" role="dialog" aria-label="Share title">
          <div className="watch-shortcuts-card ag-share-modal">
            <div className="watch-shortcuts-head">
              <span>SHARE · {meta.name || detail.title}</span>
              <button type="button" onClick={() => setShareOpen(false)} aria-label="Close share dialog"><X size={16} /></button>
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
                href={`https://wa.me/?text=${encodeURIComponent(`Watch ${meta.name || detail.title} on FRAME: ${typeof window !== 'undefined' ? window.location.href : ''}`)}`}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp <ExternalLink size={12} />
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Watch ${meta.name || detail.title} on FRAME`)}&url=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : '')}`}
                target="_blank"
                rel="noreferrer"
              >
                X / Twitter <ExternalLink size={12} />
              </a>
              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(typeof window !== 'undefined' ? window.location.href : '')}&text=${encodeURIComponent(meta.name || detail.title)}`}
                target="_blank"
                rel="noreferrer"
              >
                Telegram <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>
      )}

      {trailerOpen && (
        <div className="watch-shortcuts-modal" role="dialog" aria-label="Trailer preview">
          <div className="watch-shortcuts-card ag-trailer-modal">
            <div className="watch-shortcuts-head">
              <span>TRAILER PREVIEW · {meta.name || detail.title}</span>
              <button type="button" onClick={() => setTrailerOpen(false)} aria-label="Close trailer"><X size={16} /></button>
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
                  title={`${meta.name || detail.title} trailer`}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="ag-trailer-loading">
                  <Tv size={26} />
                  <span>Embedded trailer unavailable in this region.</span>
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
            <div className="ag-trailer-foot">
              <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(trailerQuery)}`} target="_blank" rel="noreferrer">
                Open on YouTube <ExternalLink size={13} />
              </a>
            </div>
          </div>
        </div>
      )}

      <section className="ag-similar-section" id="lb-similar" aria-label="Similar titles">
        <div className="ag-similar-head">
          <div>
            <span className="lb-eyebrow">MORE LIKE { (meta.name || detail.title).toUpperCase() }</span>
            <h2>Similar Titles</h2>
          </div>
          <Link href={meta.genres?.[0] ? `/explore?genre=${encodeURIComponent(meta.genres[0].toLowerCase())}` : '/explore'}>
            Explore more <ChevronRight size={15}/>
          </Link>
        </div>
        {similarLoading ? (
          <div className="lb-loading"><i /> Finding similar titles…</div>
        ) : similarItems.length > 0 ? (
          <div className="ag-poster-rail ag-similar-rail">
            {similarItems.map((item, idx) => <PosterCard item={item} key={item.id} index={idx} />)}
          </div>
        ) : (
          <p className="ag-similar-empty">No similar titles available right now.</p>
        )}
      </section>

      <section className="movie-versions">
        <div className="movie-section-heading"><div><span className="movie-detail-kicker">CHOOSE YOUR VERSION</span><h2>Available to watch</h2></div><span className="movie-version-count">{detail.groups?.length || 0} OPTIONS</span></div>
        {detail.groups?.length ? <div className="movie-version-grid">{detail.groups.map((group, index) => <Link key={group.k} className="movie-version-card" href={`/watch?id=${encodeURIComponent(id)}&group=${encodeURIComponent(group.k)}`}>
          <span className="movie-version-index">{String(index + 1).padStart(2, '0')}</span>
          <span className="movie-version-content"><b>{group.head || detail.title}</b><small>{group.season ? `Season ${group.season} · ` : ''}{group.quality || 'Available'}{group.size ? ` · ${group.size}` : ''}</small></span>
          <span className="movie-version-play"><Play size={14} fill="currentColor"/></span><ChevronRight className="movie-version-chevron" size={16}/>
        </Link>)}</div> : <div className="movie-no-versions"><Film size={18}/><span>There are no playable versions listed right now. Try again later.</span></div>}
        <p className="movie-source-note"><Check size={13}/> Sources are provided by the upstream catalog and may change.</p>
      </section>
    </div>
  </div>;
}
