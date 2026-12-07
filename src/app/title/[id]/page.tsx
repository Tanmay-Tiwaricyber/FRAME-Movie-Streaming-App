'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Bookmark, Check, ChevronRight, Clock, Film, Play, Share2, Star } from 'lucide-react';
import type { Detail, Item } from '@/lib/types';
import { mediaSrc } from '@/lib/media';
import { readActivity, recordActivity } from '@/lib/activity';

export default function TitlePage() {
  const { id } = useParams<{ id: string }>();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [posterFailed, setPosterFailed] = useState(false);
  const [rating, setRating] = useState(0);
  const [logged, setLogged] = useState(false);
  const [detailTab, setDetailTab] = useState('Info');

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
      } catch {
        setSaved(false);
      }
    }).catch(err => {
      if (active) setError(err instanceof Error ? err.message : 'Could not load this title.');
    });
    return () => { active = false; };
  }, [id]);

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
  const watchHref = firstGroup ? `/watch?id=${encodeURIComponent(id)}&group=${encodeURIComponent(firstGroup)}` : '';
  const originalTitle = detail.full?.trim();
  const showOriginal = !!originalTitle && originalTitle.toLowerCase() !== detail.title.toLowerCase() && originalTitle.length <= 58 && !/\b(?:480p|720p|1080p|2160p|x264|x265|web-dl|webrip|bluray|hdrip|aac|dual audio|season\s*\d)\b/i.test(originalTitle);
  const activityItem: Item = { id, title: meta.name || detail.title, poster: meta.poster, year: detail.year, kind: detail.kind };

  function logRating() {
    try { window.localStorage.setItem(`frame-rating-${id}`, String(rating)); } catch { /* session rating still available */ }
    recordActivity('rated', activityItem, rating);
    setLogged(true);
  }

  async function shareTitle() {
    try {
      if (navigator.share) await navigator.share({ title: activityItem.title, url: window.location.href });
      else { await navigator.clipboard.writeText(window.location.href); setError('Link copied to clipboard.'); }
    } catch { /* share sheet dismissed */ }
  }

  return <div className="detail-page movie-detail" style={meta.background ? { '--detail-background': `url("${meta.background}")` } as React.CSSProperties : undefined}>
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
          <div className="lb-title-rating" id="lb-review"><div className="lb-rating-top"><span>YOUR RATING</span><strong>{rating.toFixed(1)}<small>/5</small></strong></div><input aria-label={`Rate ${meta.name || detail.title} from zero to five`} className="lb-rating-slider" type="range" min="0" max="5" step="0.5" value={rating} onChange={event => setRating(Number(event.target.value))} style={{ '--rating-progress': `${rating * 20}%` } as React.CSSProperties}/><div className="lb-rating-scale"><span>Not for me</span><span>Love it</span></div><p className="lb-average-note"><Star size={12} fill="currentColor"/> Catalog rating {meta.rating || 'Not rated'} <i/> Scores are personal</p></div>
          <div className="movie-actions">
            {watchHref ? <Link className="movie-primary-action" href={watchHref}><Play size={17} fill="currentColor"/> {detail.kind === 'series' ? 'Choose an episode' : 'Watch now'}</Link> : <span className="movie-primary-action is-disabled"><Film size={16}/> No source available</span>}
            <button className={`movie-list-action ${saved ? 'is-saved' : ''}`} onClick={toggleSaved}><Bookmark size={16} fill={saved ? 'currentColor' : 'none'}/>{saved ? 'In My Box' : 'Add to watchlist'}</button>
            <button className={`lb-title-log-button ${logged ? 'is-logged' : ''}`} type="button" onClick={logRating}><Check size={15}/>{logged ? 'Logged' : 'Log'}</button>
          </div>
          {(meta.director || meta.cast?.length) && <div className="movie-credits">
            {meta.director && <div><span>DIRECTOR</span><b>{meta.director}</b></div>}
          </div>}
        </div>
      </section>
      <nav className="lb-detail-tabs" aria-label="Title sections">{['Info',...(meta.cast?.length ? ['Cast'] : []),'Similar'].map(value => <button type="button" className={detailTab === value ? 'active' : ''} key={value} onClick={() => { setDetailTab(value); const target = value === 'Cast' ? 'lb-cast' : value === 'Similar' ? 'lb-similar' : 'lb-title-info'; document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>{value}</button>)}</nav>
      <section className="lb-title-info" id="lb-title-info" aria-label="Title information"><div className="lb-title-section-heading"><span className="lb-eyebrow">ABOUT THIS TITLE</span><h2>{meta.name || detail.title}</h2></div><p>{meta.description || detail.plot || 'A story worth discovering.'}</p></section>
      {!!meta.cast?.length && <section className="lb-cast-section" id="lb-cast"><div className="lb-title-section-heading"><span className="lb-eyebrow">THE PEOPLE IN THE STORY</span><h2>Cast</h2></div><div className="lb-cast-row">{meta.cast.slice(0,8).map((name,index)=><div className="lb-cast-person" key={name}><span className={`lb-cast-avatar cast-${index % 4}`}>{name.split(/\s+/).map(part=>part[0]).slice(0,2).join('')}</span><b>{name}</b><small>Cast</small></div>)}</div></section>}
      <section className="lb-title-similar" id="lb-similar"><div><span className="lb-eyebrow">MORE STORIES TO DISCOVER</span><h2>Find your next favorite</h2></div><Link href="/explore">Explore catalog <ChevronRight size={15}/></Link></section>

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
