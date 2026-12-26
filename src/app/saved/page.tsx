'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, ChevronRight, Dice5, Film, FolderPlus, Grid2X2, List, Shuffle, Trash2, X,
} from 'lucide-react';
import { PosterCard } from '@/components/PosterCard';
import type { Item } from '@/lib/types';
import { mediaSrc } from '@/lib/media';
import { readActivity, recordActivity, type FrameActivity } from '@/lib/activity';
import {
  createFolder,
  deleteFolder,
  readFolders,
  readStatusMap,
  setTitleStatus,
  type WatchFolder,
  type WatchStatus,
} from '@/lib/watchlistStore';

type SavedTab = 'All' | 'Plan' | 'Watching' | 'Completed' | 'Liked';

export default function SavedPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [events, setEvents] = useState<FrameActivity[]>([]);
  const [folders, setFolders] = useState<WatchFolder[]>([]);
  const [activeFolder, setActiveFolder] = useState<string>('all');
  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [statusMap, setStatusMap] = useState<Record<string, WatchStatus>>({});
  const [tab, setTab] = useState<SavedTab>('All');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [sort, setSort] = useState('Recently added');
  const [pick, setPick] = useState<Item | null>(null);

  useEffect(() => {
    const load = () => {
      try { setItems(JSON.parse(window.localStorage.getItem('frame-list') || '[]')); }
      catch { setItems([]); }
      setFolders(readFolders());
      setStatusMap(readStatusMap());
    };
    const refreshActivity = () => setEvents(readActivity());
    load();
    refreshActivity();
    window.addEventListener('storage', load);
    window.addEventListener('frame-list-changed', load);
    window.addEventListener('frame-folders-changed', load);
    window.addEventListener('frame-status-changed', load);
    window.addEventListener('frame-activity-changed', refreshActivity);
    return () => {
      window.removeEventListener('storage', load);
      window.removeEventListener('frame-list-changed', load);
      window.removeEventListener('frame-folders-changed', load);
      window.removeEventListener('frame-status-changed', load);
      window.removeEventListener('frame-activity-changed', refreshActivity);
    };
  }, []);

  const likedIds = useMemo(
    () => new Set(events.filter(event => event.action === 'rated' && (event.score || 0) >= 4).map(event => event.item.id)),
    [events],
  );

  const displayItems = useMemo(() => {
    let source = [...items];
    if (activeFolder !== 'all') {
      const folder = folders.find((f) => f.id === activeFolder);
      const idSet = new Set(folder?.itemIds || []);
      source = source.filter((item) => idSet.has(item.id));
    }
    if (tab === 'Liked') source = source.filter(item => likedIds.has(item.id));
    else if (tab === 'Plan') source = source.filter(item => (statusMap[item.id] || 'plan') === 'plan');
    else if (tab === 'Watching') source = source.filter(item => statusMap[item.id] === 'watching');
    else if (tab === 'Completed') source = source.filter(item => statusMap[item.id] === 'completed');

    if (sort === 'Title A–Z') source.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'Year') source.sort((a, b) => (b.year || 0) - (a.year || 0));
    return source;
  }, [activeFolder, folders, items, likedIds, sort, statusMap, tab]);

  function remove(item: Item) {
    const next = items.filter(entry => entry.id !== item.id);
    setItems(next);
    recordActivity('removed', item);
    try { window.localStorage.setItem('frame-list', JSON.stringify(next)); window.dispatchEvent(new Event('frame-list-changed')); } catch { /* state stays updated */ }
  }

  function handleCreateFolder(e: React.FormEvent) {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setFolders(createFolder(newFolderName));
    setNewFolderName('');
    setShowFolderInput(false);
  }

  const tonight = pick || displayItems[0] || null;
  const tonightPoster = mediaSrc(tonight?.poster);

  return <div className="lb-saved-page">
    <div className="lb-saved-topbar"><Link href="/my-list"><ArrowLeft size={17}/> <span>MY BOX</span></Link><Link href="/my-list" className="lb-saved-avatar">F</Link></div>
    <header className="lb-saved-header"><div><span className="lb-eyebrow">FOLDERS &amp; WATCH STATUS</span><h1>Saved<span>.</span></h1><p>Organize titles into custom folders and track what you plan to watch or finished.</p></div><span className="lb-count-pill">{items.length} {items.length === 1 ? 'TITLE' : 'TITLES'}</span></header>

    <div className="ag-folder-bar" aria-label="Custom folders">
      <button type="button" className={`ag-filter-chip ${activeFolder === 'all' ? 'active' : ''}`} onClick={() => setActiveFolder('all')}>All Saved</button>
      {folders.map((folder) => (
        <span key={folder.id} className="ag-folder-chip-wrap">
          <button
            type="button"
            className={`ag-filter-chip ${activeFolder === folder.id ? 'active' : ''}`}
            onClick={() => setActiveFolder(folder.id)}
          >
            {folder.name} ({folder.itemIds.length})
          </button>
          {!['weekend', 'friends', 'oscars', 'rewatch'].includes(folder.id) && (
            <button
              type="button"
              className="ag-folder-del"
              aria-label={`Delete folder ${folder.name}`}
              onClick={() => { setFolders(deleteFolder(folder.id)); if (activeFolder === folder.id) setActiveFolder('all'); }}
            >
              <X size={11} />
            </button>
          )}
        </span>
      ))}
      <button type="button" className="ag-filter-chip" onClick={() => setShowFolderInput(v => !v)}>
        <FolderPlus size={13} /> New folder
      </button>
    </div>

    {showFolderInput && (
      <form className="ag-folder-form" onSubmit={handleCreateFolder}>
        <input value={newFolderName} onChange={e => setNewFolderName(e.target.value)} placeholder="Folder name (e.g. Sci-Fi Night)" maxLength={28} />
        <button type="submit">Create</button>
      </form>
    )}

    <div className="lb-saved-controls">
      <div className="lb-saved-tabs" role="tablist" aria-label="Watch status">
        {(['All', 'Plan', 'Watching', 'Completed', 'Liked'] as SavedTab[]).map(value => (
          <button type="button" key={value} role="tab" aria-selected={tab === value} className={tab === value ? 'active' : ''} onClick={() => setTab(value)}>
            {value === 'Plan' ? 'Want to Watch' : value}
          </button>
        ))}
      </div>
      <div className="lb-saved-tools">
        <div className="lb-view-toggle" aria-label="Choose layout">
          <button type="button" className={view === 'grid' ? 'active' : ''} aria-label="Grid view" onClick={() => setView('grid')}><Grid2X2 size={15}/></button>
          <button type="button" className={view === 'list' ? 'active' : ''} aria-label="List view" onClick={() => setView('list')}><List size={16}/></button>
        </div>
        <select className="lb-sort-select" aria-label="Sort saved titles" value={sort} onChange={event => setSort(event.target.value)}>
          <option>Recently added</option><option>Title A–Z</option><option>Year</option>
        </select>
      </div>
    </div>

    <div className="lb-saved-meta"><span>{tab.toUpperCase()} <i/> {displayItems.length} TITLES</span><Link href="/explore">Add films <ChevronRight size={14}/></Link></div>

    {displayItems.length ? view === 'grid' ? (
      <div className="lb-saved-grid">{displayItems.map((item, index) => <PosterCard item={item} key={item.id} index={index}/>)}</div>
    ) : (
      <div className="lb-saved-list">
        {displayItems.map(item => {
          const poster = mediaSrc(item.poster);
          const status = statusMap[item.id] || 'plan';
          return (
            <article className="lb-saved-row" key={item.id}>
              {poster ? <Link href={`/title/${encodeURIComponent(item.id)}`} className="lb-saved-row-poster"><img src={poster} alt=""/></Link> : <span className="lb-saved-row-poster fallback">F</span>}
              <Link href={`/title/${encodeURIComponent(item.id)}`} className="lb-saved-row-copy">
                <b>{item.title} {item.latest && <span className="ag-new-ep-pill">NEW EP</span>}</b>
                <span>{item.year || item.season || 'FRAME catalog'} · {item.kind || 'FEATURE'}</span>
              </Link>
              <select
                aria-label={`Watch status for ${item.title}`}
                className="ag-status-mini-select"
                value={status}
                onChange={(e) => setTitleStatus(item.id, e.target.value as WatchStatus)}
              >
                <option value="plan">Want to Watch</option>
                <option value="watching">Watching</option>
                <option value="completed">Completed</option>
              </select>
              <button type="button" aria-label={`Remove ${item.title}`} onClick={() => remove(item)}><Trash2 size={16}/></button>
            </article>
          );
        })}
      </div>
    ) : (
      <div className="lb-saved-empty">
        <span className="lb-tilted-poster"><Film size={23}/></span>
        <h2>Nothing in this view yet.</h2>
        <p>Save a title, assign it to a folder, or switch status tabs.</p>
        <Link href="/explore" className="lb-primary-button"><Film size={16}/> Explore films</Link>
      </div>
    )}

    {displayItems.length > 0 && <section className="lb-tonight-card">{tonightPoster && <img src={tonightPoster} alt=""/>}<div className="lb-tonight-shade"/><div className="lb-tonight-copy"><span className="lb-tonight-label"><span className="lb-eyebrow">TONIGHT&apos;S PICK</span><img src="/frame-ticket-sticker.png" alt="" aria-hidden="true"/></span><h2>{tonight?.title || 'A film night is calling.'}</h2><p>{tonight ? 'One from your shelf. Let fate choose the mood.' : 'Save a few titles and let FRAME choose one for you.'}</p><div className="lb-tonight-actions"><button type="button" onClick={() => { const source = displayItems.length ? displayItems : items; setPick(source.length ? source[Math.floor(Math.random() * source.length)] : null); }}><Shuffle size={15}/> Shuffle</button>{tonight && <Link href={`/title/${encodeURIComponent(tonight.id)}`}>See title <ChevronRight size={14}/></Link>}</div></div><Dice5 className="lb-tonight-dice" size={34}/></section>}
  </div>;
}
