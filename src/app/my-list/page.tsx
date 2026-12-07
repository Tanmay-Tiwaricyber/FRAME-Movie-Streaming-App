'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, BookmarkPlus, ChevronRight, Edit3, Settings, X } from 'lucide-react';
import type { Item } from '@/lib/types';
import { mediaSrc } from '@/lib/media';
import { readActivity, recordActivity, type FrameActivity } from '@/lib/activity';

export default function MyList() {
  const [items, setItems] = useState<Item[]>([]);
  const [recommendation, setRecommendation] = useState<Item | null>(null);
  const [activity, setActivity] = useState<FrameActivity[]>([]);
  const [rating, setRating] = useState(4);
  const [displayName, setDisplayName] = useState('frame.viewer');
  const [draftName, setDraftName] = useState('frame.viewer');
  const [editOpen, setEditOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const loadItems = useCallback(() => {
    try { setItems(JSON.parse(window.localStorage.getItem('frame-list') || '[]')); }
    catch { setItems([]); }
  }, []);

  useEffect(() => {
    loadItems();
    setActivity(readActivity());
    const savedName = window.localStorage.getItem('frame-name') || 'frame.viewer';
    setDisplayName(savedName);
    setDraftName(savedName);
    try {
      const storedRating = Number(window.localStorage.getItem('frame-rating'));
      if (Number.isFinite(storedRating) && storedRating >= 0 && storedRating <= 5) setRating(storedRating);
    } catch { /* optional preference */ }
    fetch('/api/v1/home').then(response => response.ok ? response.json() : null).then(data => {
      const item = data?.rows?.flatMap((row: { items?: Item[] }) => row.items || [])[0];
      if (item) setRecommendation(item);
    }).catch(() => undefined);
    const refreshActivity = () => setActivity(readActivity());
    window.addEventListener('storage', loadItems);
    window.addEventListener('frame-list-changed', loadItems);
    window.addEventListener('frame-activity-changed', refreshActivity);
    return () => { window.removeEventListener('storage', loadItems); window.removeEventListener('frame-list-changed', loadItems); window.removeEventListener('frame-activity-changed', refreshActivity); };
  }, [loadItems]);

  const recent = activity[0]?.item || items[0] || recommendation;
  const recentPoster = mediaSrc(recent?.poster);
  const currentYear = new Date().getFullYear();
  const thisYearActivity = activity.filter(event => new Date(event.at).getFullYear() === currentYear).length;
  const diaryCells = Array.from({ length: 35 }, (_, index) => {
    const day = new Date(); day.setDate(day.getDate() - (34 - index));
    const count = activity.filter(event => new Date(event.at).toDateString() === day.toDateString()).length;
    return { key: day.toISOString().slice(0, 10), count };
  });
  function updateRating(value: number) {
    setRating(value);
    try { window.localStorage.setItem(recent ? `frame-rating-${recent.id}` : 'frame-rating', String(value)); } catch { /* view stays interactive */ }
  }

  function saveProfile() {
    const cleanName = draftName.trim().slice(0, 24) || 'frame.viewer';
    setDisplayName(cleanName);
    setDraftName(cleanName);
    try { window.localStorage.setItem('frame-name', cleanName); } catch { /* use session value if storage is blocked */ }
    setEditOpen(false);
  }

  return <div className="lb-profile-page">
    <div className="lb-profile-backdrop" aria-hidden="true">{recentPoster && <img src={recentPoster} alt=""/>}</div>
    <div className="lb-profile-content">
      <div className="ag-mobile-top">
        <span className="ag-hero-page-title">Library</span>
        <button type="button" className="ag-hero-avatar" aria-label="Profile settings" onClick={() => setSettingsOpen(value => !value)}><Settings size={17} /></button>
      </div>
      <div className="lb-profile-topbar"><Link href="/" aria-label="Back to home"><ArrowLeft size={19}/></Link><span>{displayName}'s library</span><button type="button" aria-label="Profile settings" onClick={() => setSettingsOpen(value => !value)}><Settings size={17}/></button></div>
      {settingsOpen && <div className="lb-profile-settings"><b>Profile settings</b><span>Your box is saved on this device only.</span><button type="button" onClick={() => { window.localStorage.removeItem('frame-list'); window.localStorage.removeItem('frame-activity'); loadItems(); setActivity([]); setSettingsOpen(false); window.dispatchEvent(new Event('frame-list-changed')); }}>Clear local data</button></div>}
      <section className="lb-profile-card">
        <div className="lb-profile-identity">
          <div className="lb-profile-avatar"><span>F</span><i/></div>
          <div className="lb-profile-copy"><span className="lb-eyebrow">YOUR FRAME PROFILE</span><h1>{displayName}</h1><p>Your little corner for films to revisit and stories still to discover.</p></div>
        </div>
        <div className="lb-profile-stats"><div><strong>{items.length}</strong><span>Saved titles</span></div><div><strong>{thisYearActivity}</strong><span>Actions this year</span></div><div className="lb-stat-blue"><strong>{activity.filter(event => event.action === 'rated').length}</strong><span>Ratings logged</span></div></div>
        <div className="lb-profile-actions"><button type="button" className="lb-following-button" onClick={() => { setDraftName(displayName); setEditOpen(true); }}><Edit3 size={15}/> Edit profile</button><Link href="/saved" className="lb-profile-link-button"><BookmarkPlus size={15}/> Saved</Link></div>
        {editOpen && <div className="lb-profile-edit"><label htmlFor="frame-display-name">Display name</label><input id="frame-display-name" value={draftName} maxLength={24} onChange={event => setDraftName(event.target.value)}/><button type="button" onClick={saveProfile}>Save</button><button type="button" aria-label="Cancel editing" onClick={() => setEditOpen(false)}><X size={16}/></button></div>}
      </section>
      <section className="lb-diary-card"><div className="lb-diary-heading"><div><span className="lb-eyebrow">YOUR MOVIE DIARY</span><h2>{thisYearActivity} moments in {currentYear}</h2></div><Link href="/activity">See activity <ArrowRight size={13}/></Link></div><div className="lb-diary-grid" aria-label="Activity heatmap">{diaryCells.map(day => <i key={day.key} title={`${day.count} activities`} className={day.count >= 3 ? 'level-3' : day.count === 2 ? 'level-2' : day.count === 1 ? 'level-1' : ''}/>)}</div><div className="lb-diary-foot"><span>LESS</span><i/><i/><i/><i/><span>MORE</span></div></section>

      <section className="lb-profile-section lb-activity-section">
        <div className="lb-section-heading"><div><span className="lb-eyebrow">YOUR LATEST PICK</span><h2>Recent activity</h2></div><Link href="/activity">See all <ChevronRight size={15}/></Link></div>
        {recent ? <article className="lb-activity-card">{recentPoster ? <Link className="lb-activity-poster" href={`/title/${encodeURIComponent(recent.id)}`}><img src={recentPoster} alt={`${recent.title} poster`}/></Link> : <div className="lb-activity-poster lb-poster-empty">F</div>}<div className="lb-activity-details"><span className="lb-eyebrow">{activity[0]?.action === 'rated' ? 'LATEST RATING' : activity[0]?.action === 'removed' ? 'RECENTLY REMOVED' : items.length ? 'LATEST SAVED' : 'FRAME CATALOG PICK'}</span><h3>{recent.title}</h3><p>{recent.year || recent.season || 'From the FRAME catalog'} <i/> {recent.kind || 'FEATURED'}</p><div className="lb-rating-top"><span>YOUR RATING</span><strong>{rating.toFixed(1)}<small>/5</small></strong></div><input aria-label={`Rate ${recent.title} from zero to five`} className="lb-rating-slider" type="range" min="0" max="5" step="0.5" value={rating} onChange={event => updateRating(Number(event.target.value))} onPointerUp={() => { if (recent) recordActivity('rated', recent, rating); }} onKeyUp={() => { if (recent) recordActivity('rated', recent, rating); }} style={{ '--rating-progress': `${rating * 20}%` } as React.CSSProperties}/><div className="lb-rating-scale"><span>Not for me</span><span>Love it</span></div></div><Link className="lb-activity-open" href={`/title/${encodeURIComponent(recent.id)}`} aria-label={`Open ${recent.title}`}><ChevronRight size={18}/></Link></article> : <div className="lb-profile-empty"><span className="lb-empty-avatar">F</span><div><b>No activity yet.</b><span>Pick something that catches your eye.</span></div><Link href="/explore">Discover <ArrowRight size={14}/></Link></div>}
      </section>

    </div>
  </div>;
}
