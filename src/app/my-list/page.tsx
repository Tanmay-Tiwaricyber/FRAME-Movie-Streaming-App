'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, ArrowRight, BellRing, BookmarkPlus, ChevronDown, ChevronRight, ChevronUp,
  Code2, Download, Edit3, Flame, History, Info, Settings, Sparkles, Trophy, Upload, X,
} from 'lucide-react';
import type { Item } from '@/lib/types';
import { mediaSrc } from '@/lib/media';
import { readActivity, recordActivity, type FrameActivity } from '@/lib/activity';
import { APP_INFO, APP_VERSION_HISTORY } from '@/lib/appUpdates';
import {
  exportFrameBackup,
  importFrameBackup,
  readFolders,
  readStatusMap,
  type WatchStatus,
} from '@/lib/watchlistStore';

function computeLongestStreak(events: FrameActivity[]): number {
  if (!events.length) return 0;
  const days = Array.from(
    new Set(events.map((e) => new Date(e.at).toISOString().slice(0, 10))),
  ).sort();
  let best = 1;
  let current = 1;
  for (let i = 1; i < days.length; i++) {
    const prev = new Date(days[i - 1]).getTime();
    const curr = new Date(days[i]).getTime();
    if (curr - prev === 86400000) {
      current++;
      if (current > best) best = current;
    } else {
      current = 1;
    }
  }
  return best;
}

export default function MyList() {
  const [items, setItems] = useState<Item[]>([]);
  const [recommendation, setRecommendation] = useState<Item | null>(null);
  const [activity, setActivity] = useState<FrameActivity[]>([]);
  const [statusMap, setStatusMap] = useState<Record<string, WatchStatus>>({});
  const [folderCount, setFolderCount] = useState(0);
  const [rating, setRating] = useState(4);
  const [displayName, setDisplayName] = useState('frame.viewer');
  const [draftName, setDraftName] = useState('frame.viewer');
  const [editOpen, setEditOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [backupNotice, setBackupNotice] = useState('');
  const importRef = useRef<HTMLInputElement>(null);

  const loadItems = useCallback(() => {
    try { setItems(JSON.parse(window.localStorage.getItem('frame-list') || '[]')); }
    catch { setItems([]); }
    setStatusMap(readStatusMap());
    setFolderCount(readFolders().length);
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
    window.addEventListener('frame-status-changed', loadItems);
    window.addEventListener('frame-folders-changed', loadItems);
    window.addEventListener('frame-activity-changed', refreshActivity);
    return () => {
      window.removeEventListener('storage', loadItems);
      window.removeEventListener('frame-list-changed', loadItems);
      window.removeEventListener('frame-status-changed', loadItems);
      window.removeEventListener('frame-folders-changed', loadItems);
      window.removeEventListener('frame-activity-changed', refreshActivity);
    };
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

  const stats = useMemo(() => {
    const completedCount = Object.values(statusMap).filter((s) => s === 'completed').length;
    const ratedEvents = activity.filter((e) => e.action === 'rated' && typeof e.score === 'number');
    const topRated = [...ratedEvents].sort((a, b) => (b.score || 0) - (a.score || 0))[0];
    const kindCounts: Record<string, number> = {};
    for (const item of items) {
      const k = (item.kind || 'movie').toUpperCase();
      kindCounts[k] = (kindCounts[k] || 0) + 1;
    }
    const favoriteKind = Object.entries(kindCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'MOVIE';
    const streak = computeLongestStreak(activity);
    return { completedCount, topRated, favoriteKind, streak };
  }, [activity, items, statusMap]);

  const seriesAlerts = useMemo(
    () => items.filter((item) => /series|show|anime/i.test(item.kind || '') || !!item.latest || !!item.season).slice(0, 4),
    [items],
  );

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

  function handleExport() {
    const json = exportFrameBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `frame-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice('Backup downloaded.');
  }

  function handleImportFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const count = importFrameBackup(String(reader.result || '{}'));
        setBackupNotice(`Restored ${count} saved entries.`);
        loadItems();
        setActivity(readActivity());
      } catch {
        setBackupNotice('Invalid backup file.');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  return <div className="lb-profile-page">
    <div className="lb-profile-backdrop" aria-hidden="true">{recentPoster && <img src={recentPoster} alt=""/>}</div>
    <div className="lb-profile-content">
      <div className="ag-mobile-top">
        <span className="ag-hero-page-title">Library</span>
        <button type="button" className="ag-hero-avatar" aria-label="Profile settings" onClick={() => setSettingsOpen(value => !value)}><Settings size={17} /></button>
      </div>
      <div className="lb-profile-topbar"><Link href="/" aria-label="Back to home"><ArrowLeft size={19}/></Link><span>{displayName}&apos;s library</span><button type="button" aria-label="Profile settings" onClick={() => setSettingsOpen(value => !value)}><Settings size={17}/></button></div>
      {settingsOpen && <div className="lb-profile-settings">
        <b>Profile &amp; Backup</b>
        <span>Your lists, folders, notes, and ratings are stored on this device.</span>
        <div className="ag-backup-actions">
          <button type="button" onClick={handleExport}><Download size={14} /> Export JSON</button>
          <button type="button" onClick={() => importRef.current?.click()}><Upload size={14} /> Import JSON</button>
          <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={handleImportFile} />
          <button type="button" className="ag-danger-btn" onClick={() => { window.localStorage.removeItem('frame-list'); window.localStorage.removeItem('frame-activity'); loadItems(); setActivity([]); setSettingsOpen(false); window.dispatchEvent(new Event('frame-list-changed')); }}>Clear local data</button>
        </div>
        {backupNotice && <small className="ag-backup-note">{backupNotice}</small>}
      </div>}

      <section className="lb-profile-card">
        <div className="lb-profile-identity">
          <div className="lb-profile-avatar"><span>F</span><i/></div>
          <div className="lb-profile-copy"><span className="lb-eyebrow">YOUR FRAME PROFILE</span><h1>{displayName}</h1><p>Your little corner for films to revisit and stories still to discover.</p></div>
        </div>
        <div className="lb-profile-stats"><div><strong>{items.length}</strong><span>Saved titles</span></div><div><strong>{folderCount}</strong><span>Folders</span></div><div className="lb-stat-blue"><strong>{activity.filter(event => event.action === 'rated').length}</strong><span>Ratings logged</span></div></div>
        <div className="lb-profile-actions"><button type="button" className="lb-following-button" onClick={() => { setDraftName(displayName); setEditOpen(true); }}><Edit3 size={15}/> Edit profile</button><Link href="/saved" className="lb-profile-link-button"><BookmarkPlus size={15}/> Folders &amp; Saved</Link></div>
        {editOpen && <div className="lb-profile-edit"><label htmlFor="frame-display-name">Display name</label><input id="frame-display-name" value={draftName} maxLength={24} onChange={event => setDraftName(event.target.value)}/><button type="button" onClick={saveProfile}>Save</button><button type="button" aria-label="Cancel editing" onClick={() => setEditOpen(false)}><X size={16}/></button></div>}
      </section>

      <section className="lb-diary-card ag-year-review" aria-label="Year in review watch stats">
        <div className="lb-diary-heading">
          <div><span className="lb-eyebrow">{currentYear} WATCH STATS</span><h2>Year in Review</h2></div>
          <Trophy size={18} />
        </div>
        <div className="ag-review-grid">
          <div className="ag-review-stat">
            <strong>{stats.completedCount}</strong>
            <span>Completed</span>
          </div>
          <div className="ag-review-stat">
            <strong>{stats.favoriteKind}</strong>
            <span>Top format</span>
          </div>
          <div className="ag-review-stat">
            <strong><Flame size={15} /> {stats.streak}d</strong>
            <span>Longest streak</span>
          </div>
          <div className="ag-review-stat">
            <strong>{stats.topRated ? `${stats.topRated.score}★` : '—'}</strong>
            <span>{stats.topRated ? stats.topRated.item.title : 'No ratings yet'}</span>
          </div>
        </div>
      </section>

      {seriesAlerts.length > 0 && (
        <section className="lb-diary-card ag-alerts-card" aria-label="Series and episode updates">
          <div className="lb-diary-heading">
            <div><span className="lb-eyebrow">NEW EPISODE ALERTS</span><h2>Tracked Series</h2></div>
            <BellRing size={17} />
          </div>
          <div className="ag-alerts-list">
            {seriesAlerts.map((item) => (
              <Link key={item.id} href={`/title/${encodeURIComponent(item.id)}`} className="ag-alert-row">
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.latest || item.season || 'Check latest episodes'}</span>
                </div>
                <span className="ag-new-ep-pill">NEW EP</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="lb-diary-card"><div className="lb-diary-heading"><div><span className="lb-eyebrow">YOUR MOVIE DIARY</span><h2>{thisYearActivity} moments in {currentYear}</h2></div><Link href="/activity">See activity <ArrowRight size={13}/></Link></div><div className="lb-diary-grid" aria-label="Activity heatmap">{diaryCells.map(day => <i key={day.key} title={`${day.count} activities`} className={day.count >= 3 ? 'level-3' : day.count === 2 ? 'level-2' : day.count === 1 ? 'level-1' : ''}/>)}</div><div className="lb-diary-foot"><span>LESS</span><i/><i/><i/><i/><span>MORE</span></div></section>

      <section className="lb-profile-section lb-activity-section">
        <div className="lb-section-heading"><div><span className="lb-eyebrow">YOUR LATEST PICK</span><h2>Recent activity</h2></div><Link href="/activity">See all <ChevronRight size={15}/></Link></div>
        {recent ? <article className="lb-activity-card">{recentPoster ? <Link className="lb-activity-poster" href={`/title/${encodeURIComponent(recent.id)}`}><img src={recentPoster} alt={`${recent.title} poster`}/></Link> : <div className="lb-activity-poster lb-poster-empty">F</div>}<div className="lb-activity-details"><span className="lb-eyebrow">{activity[0]?.action === 'rated' ? 'LATEST RATING' : activity[0]?.action === 'removed' ? 'RECENTLY REMOVED' : items.length ? 'LATEST SAVED' : 'FRAME CATALOG PICK'}</span><h3>{recent.title}</h3><p>{recent.year || recent.season || 'From the FRAME catalog'} <i/> {recent.kind || 'FEATURED'}</p><div className="lb-rating-top"><span>YOUR RATING</span><strong>{rating.toFixed(1)}<small>/5</small></strong></div><input aria-label={`Rate ${recent.title} from zero to five`} className="lb-rating-slider" type="range" min="0" max="5" step="0.5" value={rating} onChange={event => updateRating(Number(event.target.value))} onPointerUp={() => { if (recent) recordActivity('rated', recent, rating); }} onKeyUp={() => { if (recent) recordActivity('rated', recent, rating); }} style={{ '--rating-progress': `${rating * 20}%` } as React.CSSProperties}/><div className="lb-rating-scale"><span>Not for me</span><span>Love it</span></div></div><Link className="lb-activity-open" href={`/title/${encodeURIComponent(recent.id)}`} aria-label={`Open ${recent.title}`}><ChevronRight size={18}/></Link></article> : <div className="lb-profile-empty"><span className="lb-empty-avatar">F</span><div><b>No activity yet.</b><span>Pick something that catches your eye.</span></div><Link href="/explore">Discover <ArrowRight size={14}/></Link></div>}
      </section>

      <section className="lb-diary-card ag-about-card" id="about-app" aria-label="About App and Version History">
        <div className="lb-diary-heading">
          <div>
            <span className="lb-eyebrow">ABOUT APP · {APP_INFO.currentVersion}</span>
            <h2>{APP_INFO.name}</h2>
          </div>
          <Info size={18} />
        </div>
        <p className="ag-about-tagline">{APP_INFO.tagline}</p>

        <div className="ag-dev-banner">
          <div className="ag-dev-icon"><Code2 size={18} /></div>
          <div className="ag-dev-copy">
            <span className="lb-eyebrow">DEVELOPED BY</span>
            <strong>{APP_INFO.developer} <small>aka {APP_INFO.developerAlias}</small></strong>
          </div>
          <div className="ag-dev-stack">
            {APP_INFO.stack.map((tech) => <span key={tech}>{tech}</span>)}
          </div>
        </div>

        <div className="ag-latest-updates">
          <div className="ag-latest-head">
            <span><Sparkles size={13} /> WHAT&apos;S NEW IN {APP_INFO.currentVersion}</span>
            <small>{APP_VERSION_HISTORY[0].date}</small>
          </div>
          <ul>
            {APP_VERSION_HISTORY[0].highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <button
          type="button"
          className="ag-history-toggle"
          aria-expanded={historyOpen}
          onClick={() => setHistoryOpen((v) => !v)}
        >
          <History size={15} />
          <span>{historyOpen ? 'Hide Version History & Updates' : `View Version History & Updates (${APP_VERSION_HISTORY.length} releases)`}</span>
          {historyOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>

        {historyOpen && (
          <div className="ag-version-list" role="region" aria-label="Full version history">
            {APP_VERSION_HISTORY.map((release) => (
              <article key={release.version} className="ag-version-item">
                <div className="ag-version-head">
                  <div className="ag-version-title">
                    <span className={`ag-version-badge tag-${release.tag.toLowerCase()}`}>{release.version}</span>
                    <strong>{release.title}</strong>
                  </div>
                  <small>{release.date}</small>
                </div>
                <ul>
                  {release.highlights.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        )}
      </section>

    </div>
  </div>;
}
