'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Film, Play, Trash2 } from 'lucide-react';
import { readActivity, type FrameActivity } from '@/lib/activity';
import { formatPlaybackTime, readWatchProgress, type WatchProgressEntry } from '@/lib/watchProgress';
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

  function clearAllActivity() {
    try {
      window.localStorage.removeItem('frame-activity');
      setEvents([]);
      window.dispatchEvent(new Event('frame-activity-changed'));
    } catch { /* ignore */ }
  }

  const today = new Date().toDateString();
  const todayEvents = events.filter(event => new Date(event.at).toDateString() === today);
  const thisWeek = events.filter(event => Date.now() - event.at < 7 * 86400000 && new Date(event.at).toDateString() !== today);
  const earlier = events.filter(event => Date.now() - event.at >= 7 * 86400000);
  const hasAny = events.length > 0 || watchHistory.length > 0;

  const describe = (event: FrameActivity) =>
    event.action === 'rated'
      ? <>rated <b>{event.item.title}</b> <span className="lb-activity-stars">{event.score ?? 0}★</span></>
      : event.action === 'saved'
        ? <>added <b>{event.item.title}</b> to watchlist</>
        : <>removed <b>{event.item.title}</b> from watchlist</>;

  const renderRows = (group: FrameActivity[]) => group.map(event => {
    const poster = mediaSrc(event.item.poster);
    return (
      <article className="lb-notification-row" key={event.id}>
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
        <div className="ag-explore-head-row" style={{ justifyContent: 'space-between', width: '100%' }}>
          <div>
            <h1>Activity</h1>
          </div>
          {events.length > 0 && (
            <button type="button" className="ag-filter-chip" onClick={clearAllActivity} aria-label="Clear activity log">
              <Trash2 size={13} /> Clear
            </button>
          )}
        </div>
      </header>
      <div className="lb-notification-groups">
        {watchHistory.length > 0 && (
          <section>
            <h2>Watched <i /></h2>
            {watchHistory.map(entry => {
              const poster = mediaSrc(entry.poster);
              const watchHref = `/watch?id=${encodeURIComponent(entry.id)}&group=${encodeURIComponent(entry.groupKey)}&ep=${entry.episodeIndex}`;
              return (
                <article className="lb-notification-row" key={`watch-${entry.id}-${entry.episodeIndex}`}>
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
                </article>
              );
            })}
          </section>
        )}
        {todayEvents.length > 0 && <section><h2>Today <i /></h2>{renderRows(todayEvents)}</section>}
        {thisWeek.length > 0 && <section><h2>This week</h2>{renderRows(thisWeek)}</section>}
        {earlier.length > 0 && <section><h2>Earlier</h2>{renderRows(earlier)}</section>}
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
