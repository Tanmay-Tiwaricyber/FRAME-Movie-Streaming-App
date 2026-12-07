'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Film } from 'lucide-react';
import { readActivity, type FrameActivity } from '@/lib/activity';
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
  useEffect(() => {
    const refresh = () => setEvents(readActivity());
    refresh();
    window.addEventListener('frame-activity-changed', refresh);
    window.addEventListener('storage', refresh);
    return () => { window.removeEventListener('frame-activity-changed', refresh); window.removeEventListener('storage', refresh); };
  }, []);

  const today = new Date().toDateString();
  const todayEvents = events.filter(event => new Date(event.at).toDateString() === today);
  const thisWeek = events.filter(event => Date.now() - event.at < 7 * 86400000 && new Date(event.at).toDateString() !== today);
  const earlier = events.filter(event => Date.now() - event.at >= 7 * 86400000);
  const describe = (event: FrameActivity) => event.action === 'rated' ? <>rated <b>{event.item.title}</b> <span className="lb-activity-stars">{event.score ?? 0}★</span></> : event.action === 'saved' ? <>added <b>{event.item.title}</b> to your watchlist</> : <>removed <b>{event.item.title}</b> from your watchlist</>;
  const renderRows = (group: FrameActivity[]) => group.map(event => { const poster = mediaSrc(event.item.poster); return <article className="lb-notification-row" key={event.id}><span className="lb-notification-avatar">F<i/></span><div className="lb-notification-copy"><p>You {describe(event)}</p><span>{timeAgo(event.at)}</span></div>{poster ? <Link href={`/title/${encodeURIComponent(event.item.id)}`} className="lb-notification-poster"><img src={poster} alt=""/></Link> : <Link href={`/title/${encodeURIComponent(event.item.id)}`} className="lb-notification-poster fallback"><Film size={17}/></Link>}</article>; });

  return <div className="ag-page lb-activity-page">
    <div className="ag-mobile-top">
      <span className="ag-hero-page-title">Activity</span>
      <Link href="/my-list" className="ag-hero-avatar" aria-label="Library">F</Link>
    </div>
    <header className="ag-page-head lb-activity-header"><div><span className="ag-hero-eyebrow">YOUR FILM DIARY</span><h1>Activity</h1><p>Your recent saves and ratings, on this device.</p></div></header>
    <div className="lb-notification-groups">
      {todayEvents.length > 0 && <section><h2>Today <i/></h2>{renderRows(todayEvents)}</section>}
      {thisWeek.length > 0 && <section><h2>This week</h2>{renderRows(thisWeek)}</section>}
      {earlier.length > 0 && <section><h2>Earlier</h2>{renderRows(earlier)}</section>}
      {!events.length && <section className="lb-activity-empty"><div className="lb-activity-empty-avatar">F<i/></div><span className="lb-eyebrow">YOUR MOVIE DIARY</span><h2>Your next rating starts a story.</h2><p>Save a movie or rate a title and your activity will collect here, only on this device.</p><Link href="/explore" className="lb-primary-button"><Film size={16}/> Find a film</Link></section>}
    </div>
  </div>;
}
