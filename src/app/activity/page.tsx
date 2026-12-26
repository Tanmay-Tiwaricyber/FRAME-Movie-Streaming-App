'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, CheckSquare, Film, Play, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { readActivity, type FrameActivity } from '@/lib/activity';
import {
  formatPlaybackTime,
  readWatchProgress,
  removeWatchProgress,
  type WatchProgressEntry,
} from '@/lib/watchProgress';
import { mediaSrc } from '@/lib/media';

function timeAgo(timestamp: number) {
  const minutes = Math.max(1, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? 'Yesterday' : `${days}d ago`;
}

export default function ActivityPage() {
  const [events, setEvents] = useState<FrameActivity[]>([]);
  const [watchHistory, setWatchHistory] = useState<WatchProgressEntry[]>([]);
  const [initial, setInitial] = useState('');
  const [selectMode, setSelectMode] = useState(false);
  const [selectedEventIds, setSelectedEventIds] = useState<Set<string>>(new Set());
  const [selectedWatchIds, setSelectedWatchIds] = useState<Set<string>>(new Set());
  const [customClearOpen, setCustomClearOpen] = useState(false);

  useEffect(() => {
    const refresh = () => {
      setEvents(readActivity());
      setWatchHistory(readWatchProgress());
      try {
        const name = (window.localStorage.getItem('frame-name') || '').trim();
        setInitial(name ? name[0].toUpperCase() : '');
      } catch {
        setInitial('');
      }
    };
    refresh();
    window.addEventListener('frame-activity-changed', refresh);
    window.addEventListener('frame-progress-changed', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('frame-activity-changed', refresh);
      window.removeEventListener('frame-progress-changed', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  function writeEvents(next: FrameActivity[]) {
    setEvents(next);
    try {
      window.localStorage.setItem('frame-activity', JSON.stringify(next));
      window.dispatchEvent(new Event('frame-activity-changed'));
    } catch { /* ignore */ }
  }

  function clearAllActivity() {
    writeEvents([]);
    try {
      window.localStorage.removeItem('frame-continue-watching');
      setWatchHistory([]);
      window.dispatchEvent(new Event('frame-progress-changed'));
    } catch { /* ignore */ }
    setSelectedEventIds(new Set());
    setSelectedWatchIds(new Set());
    setSelectMode(false);
    setCustomClearOpen(false);
  }

  function clearWatchHistoryAll() {
    try {
      window.localStorage.removeItem('frame-continue-watching');
      setWatchHistory([]);
      window.dispatchEvent(new Event('frame-progress-changed'));
    } catch { /* ignore */ }
    setSelectedWatchIds(new Set());
    setCustomClearOpen(false);
  }

  function removeSingleEvent(id: string) {
    writeEvents(events.filter((e) => e.id !== id));
    setSelectedEventIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  function removeGroupEvents(idsToRemove: Set<string>) {
    writeEvents(events.filter((e) => !idsToRemove.has(e.id)));
  }

  function clearByAction(action: 'rated' | 'watchlist' | 'older7d') {
    if (action === 'rated') {
      writeEvents(events.filter((e) => e.action !== 'rated'));
    } else if (action === 'watchlist') {
      writeEvents(events.filter((e) => e.action !== 'saved' && e.action !== 'removed'));
    } else {
      writeEvents(events.filter((e) => Date.now() - e.at < 7 * 86400000));
    }
    setCustomClearOpen(false);
  }

  function toggleEventSelect(id: string) {
    setSelectedEventIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleWatchSelect(id: string) {
    setSelectedWatchIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function clearSelected() {
    if (selectedEventIds.size > 0) {
      writeEvents(events.filter((e) => !selectedEventIds.has(e.id)));
    }
    if (selectedWatchIds.size > 0) {
      for (const id of selectedWatchIds) {
        removeWatchProgress(id);
      }
      setWatchHistory(readWatchProgress());
    }
    setSelectedEventIds(new Set());
    setSelectedWatchIds(new Set());
    setSelectMode(false);
  }

  const today = new Date().toDateString();
  const todayEvents = events.filter(event => new Date(event.at).toDateString() === today);
  const thisWeek = events.filter(event => Date.now() - event.at < 7 * 86400000 && new Date(event.at).toDateString() !== today);
  const earlier = events.filter(event => Date.now() - event.at >= 7 * 86400000);
  const hasAny = events.length > 0 || watchHistory.length > 0;
  const totalSelected = selectedEventIds.size + selectedWatchIds.size;

  const describe = (event: FrameActivity) =>
    event.action === 'rated'
      ? <>rated <b>{event.item.title}</b> <span className="lb-activity-stars">{event.score ?? 0}★</span></>
      : event.action === 'saved'
        ? <>added <b>{event.item.title}</b> to watchlist</>
        : <>removed <b>{event.item.title}</b> from watchlist</>;

  const renderRows = (group: FrameActivity[]) => group.map(event => {
    const poster = mediaSrc(event.item.poster);
    const isChecked = selectedEventIds.has(event.id);
    return (
      <article className={`lb-notification-row ${isChecked ? 'is-selected' : ''}`} key={event.id}>
        {selectMode && (
          <button
            type="button"
            className={`ag-activity-select-box ${isChecked ? 'checked' : ''}`}
            onClick={() => toggleEventSelect(event.id)}
            aria-label={`Select ${event.item.title}`}
          >
            {isChecked && <Check size={12} strokeWidth={3} />}
          </button>
        )}
        <span className="lb-notification-avatar">{initial || <Film size={14} />}<i /></span>
        <div className="lb-notification-copy">
          <p>{describe(event)}</p>
          <span>{timeAgo(event.at)}</span>
        </div>
        {poster ? (
          <Link href={`/title/${encodeURIComponent(event.item.id)}`} className="lb-notification-poster">
            <img src={poster} alt={event.item.title} />
          </Link>
        ) : (
          <Link href={`/title/${encodeURIComponent(event.item.id)}`} className="lb-notification-poster fallback">
            <Film size={17} />
          </Link>
        )}
        {!selectMode && (
          <button
            type="button"
            className="ag-activity-row-remove"
            onClick={() => removeSingleEvent(event.id)}
            aria-label={`Remove ${event.item.title} activity`}
            title="Remove item"
          >
            <X size={14} />
          </button>
        )}
      </article>
    );
  });

  return (
    <div className="ag-page lb-activity-page">
      <div className="ag-mobile-top">
        <span className="ag-hero-page-title">Activity</span>
        <Link href="/my-list" className="ag-hero-avatar" aria-label="Library">{initial || 'L'}</Link>
      </div>
      <header className="ag-page-head lb-activity-header">
        <div className="ag-activity-top-bar">
          <div>
            <h1>Activity</h1>
          </div>
          {hasAny && (
            <div className="ag-activity-clear-tools">
              <button
                type="button"
                className={`ag-filter-chip ${selectMode ? 'active' : ''}`}
                onClick={() => {
                  setSelectMode(v => !v);
                  setSelectedEventIds(new Set());
                  setSelectedWatchIds(new Set());
                  setCustomClearOpen(false);
                }}
              >
                <CheckSquare size={13} /> {selectMode ? 'Cancel' : 'Select'}
              </button>

              {selectMode && totalSelected > 0 ? (
                <button type="button" className="ag-clear-danger-btn" onClick={clearSelected}>
                  <Trash2 size={13} /> Clear Selected ({totalSelected})
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className={`ag-filter-chip ${customClearOpen ? 'active' : ''}`}
                    onClick={() => setCustomClearOpen(v => !v)}
                  >
                    <SlidersHorizontal size={13} /> Custom Clear
                  </button>
                  <button type="button" className="ag-clear-danger-btn" onClick={clearAllActivity} aria-label="Clear all activity">
                    <Trash2 size={13} /> Clear All
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {customClearOpen && hasAny && (
          <div className="ag-custom-clear-bar" role="region" aria-label="Custom activity clear options">
            <span>Custom clear:</span>
            {watchHistory.length > 0 && (
              <button type="button" className="ag-filter-chip" onClick={clearWatchHistoryAll}>
                Watch History ({watchHistory.length})
              </button>
            )}
            {events.some(e => e.action === 'rated') && (
              <button type="button" className="ag-filter-chip" onClick={() => clearByAction('rated')}>
                Ratings Only
              </button>
            )}
            {events.some(e => e.action === 'saved' || e.action === 'removed') && (
              <button type="button" className="ag-filter-chip" onClick={() => clearByAction('watchlist')}>
                Watchlist Logs
              </button>
            )}
            {earlier.length > 0 && (
              <button type="button" className="ag-filter-chip" onClick={() => clearByAction('older7d')}>
                Older than 7d
              </button>
            )}
            <button type="button" className="ag-clear-danger-btn" onClick={clearAllActivity}>
              Everything
            </button>
          </div>
        )}
      </header>

      <div className="lb-notification-groups">
        {watchHistory.length > 0 && (
          <section>
            <div className="ag-activity-group-head">
              <h2>Watched <i /></h2>
              <button type="button" className="ag-group-clear-btn" onClick={clearWatchHistoryAll}>
                Clear Watched
              </button>
            </div>
            {watchHistory.map(entry => {
              const poster = mediaSrc(entry.poster);
              const watchHref = `/watch?id=${encodeURIComponent(entry.id)}&group=${encodeURIComponent(entry.groupKey)}&ep=${entry.episodeIndex}`;
              const isChecked = selectedWatchIds.has(entry.id);
              return (
                <article className={`lb-notification-row ${isChecked ? 'is-selected' : ''}`} key={`watch-${entry.id}-${entry.episodeIndex}`}>
                  {selectMode && (
                    <button
                      type="button"
                      className={`ag-activity-select-box ${isChecked ? 'checked' : ''}`}
                      onClick={() => toggleWatchSelect(entry.id)}
                      aria-label={`Select ${entry.title}`}
                    >
                      {isChecked && <Check size={12} strokeWidth={3} />}
                    </button>
                  )}
                  <span className="lb-notification-avatar"><Play size={13} fill="currentColor" /><i /></span>
                  <div className="lb-notification-copy">
                    <p>
                      <b>{entry.title}</b>
                      {entry.episodeLabel ? ` · ${entry.episodeLabel}` : ''} ({formatPlaybackTime(entry.currentTime)})
                    </p>
                    <span>{timeAgo(entry.updatedAt)}</span>
                  </div>
                  {poster ? (
                    <Link href={watchHref} className="lb-notification-poster"><img src={poster} alt={entry.title} /></Link>
                  ) : (
                    <Link href={watchHref} className="lb-notification-poster fallback"><Film size={17} /></Link>
                  )}
                  {!selectMode && (
                    <button
                      type="button"
                      className="ag-activity-row-remove"
                      onClick={() => { removeWatchProgress(entry.id); setWatchHistory(readWatchProgress()); }}
                      aria-label={`Remove ${entry.title} from watch history`}
                      title="Remove item"
                    >
                      <X size={14} />
                    </button>
                  )}
                </article>
              );
            })}
          </section>
        )}
        {todayEvents.length > 0 && (
          <section>
            <div className="ag-activity-group-head">
              <h2>Today <i /></h2>
              <button type="button" className="ag-group-clear-btn" onClick={() => removeGroupEvents(new Set(todayEvents.map(e => e.id)))}>
                Clear Today
              </button>
            </div>
            {renderRows(todayEvents)}
          </section>
        )}
        {thisWeek.length > 0 && (
          <section>
            <div className="ag-activity-group-head">
              <h2>This week</h2>
              <button type="button" className="ag-group-clear-btn" onClick={() => removeGroupEvents(new Set(thisWeek.map(e => e.id)))}>
                Clear Week
              </button>
            </div>
            {renderRows(thisWeek)}
          </section>
        )}
        {earlier.length > 0 && (
          <section>
            <div className="ag-activity-group-head">
              <h2>Earlier</h2>
              <button type="button" className="ag-group-clear-btn" onClick={() => removeGroupEvents(new Set(earlier.map(e => e.id)))}>
                Clear Earlier
              </button>
            </div>
            {renderRows(earlier)}
          </section>
        )}
        {!hasAny && (
          <section className="lb-activity-empty">
            <Film size={24} />
            <h2>No activity yet</h2>
            <Link href="/explore" className="lb-primary-button"><Film size={16} /> Explore</Link>
          </section>
        )}
      </div>
    </div>
  );
}
