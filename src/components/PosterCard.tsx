'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Play, Plus } from 'lucide-react';
import type { Item } from '@/lib/types';
import { mediaSrc } from '@/lib/media';
import { recordActivity } from '@/lib/activity';

export function PosterCard({ item, index = 0 }: { item: Item; index?: number }) {
  const [imageFailed, setImageFailed] = useState(false);
  const [saved, setSaved] = useState(false);
  const poster = mediaSrc(item.poster);
  const titleHref = `/title/${encodeURIComponent(item.id)}`;

  useEffect(() => {
    try {
      const items = JSON.parse(window.localStorage.getItem('frame-list') || '[]') as Item[];
      setSaved(items.some(entry => entry.id === item.id));
    } catch {
      setSaved(false);
    }
  }, [item.id]);

  function toggleSaved(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    try {
      const items = JSON.parse(window.localStorage.getItem('frame-list') || '[]') as Item[];
      const exists = items.some(entry => entry.id === item.id);
      const next = exists ? items.filter(entry => entry.id !== item.id) : [item, ...items];
      window.localStorage.setItem('frame-list', JSON.stringify(next));
      recordActivity(exists ? 'removed' : 'saved', item);
      setSaved(!exists);
      window.dispatchEvent(new Event('frame-list-changed'));
    } catch {
      // Keep the card usable if local storage is unavailable.
    }
  }

  return <article className="poster-card" style={{ '--card-index': index } as React.CSSProperties}>
    <div className="poster-art">
      <Link href={titleHref} className="poster-card-image-link" aria-label={`View ${item.title}`}>
        {poster && !imageFailed ? <img src={poster} alt={`${item.title} poster`} loading="lazy" onError={() => setImageFailed(true)} /> : <div className="poster-fallback"><span>{item.title.slice(0, 1)}</span></div>}
        <div className="poster-shade"/>
        <span className="poster-kind">{item.kind || 'FEATURED'}</span>
        <span className="card-play" aria-hidden="true"><Play size={15} fill="currentColor" strokeWidth={1.75}/></span>
        <span className="poster-hover-title"><span>VIEW TITLE</span><b>{item.title}</b></span>
      </Link>
      <button type="button" className={`card-save ${saved ? 'is-saved' : ''}`} onClick={toggleSaved} aria-label={saved ? `Remove ${item.title} from My List` : `Add ${item.title} to My List`} title={saved ? 'Remove from My List' : 'Add to My List'}>
        {saved ? <Check size={14} strokeWidth={2.25}/> : <Plus size={15} strokeWidth={2}/>}
      </button>
    </div>
    <div className="poster-info">
      <Link href={titleHref} className="poster-title">{item.title}</Link>
      <div className="poster-meta"><span>{item.year || item.season || 'FRAME PICK'}</span><i/> {(item.kind || 'movie').toUpperCase()}</div>
    </div>
  </article>;
}
