'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpDown,
  Check,
  Clock,
  Film,
  GitBranch,
  Layers,
  LoaderCircle,
  Play,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { PosterCard } from '@/components/PosterCard';
import type { Item, Row } from '@/lib/types';
import {
  buildAutoCatalogTrilogies,
  CURATED_TRILOGIES,
  groupItemsByTimeline,
  type TrilogyEntry,
  type TrilogySaga,
} from '@/lib/timelines';
import { readWatchProgress, type WatchProgressEntry } from '@/lib/watchProgress';
import { readSavedList } from '@/lib/watchlistStore';

const WATCHED_KEY = 'frame-timeline-watched';

function readWatchedMap(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(window.localStorage.getItem(WATCHED_KEY) || '{}') as Record<string, boolean>;
  } catch {
    return {};
  }
}

export default function TimelinePage() {
  const router = useRouter();
  const [mode, setMode] = useState<'trilogies' | 'chronological'>('trilogies');
  const [sagaCategory, setSagaCategory] = useState<'All' | 'Trilogy' | 'Saga' | 'Franchise' | 'Universe'>('All');
  const [orderMode, setOrderMode] = useState<'chrono' | 'release'>('chrono');
  const [eraSort, setEraSort] = useState<'newest' | 'oldest'>('newest');
  const [watchedMap, setWatchedMap] = useState<Record<string, boolean>>({});
  const [progressList, setProgressList] = useState<WatchProgressEntry[]>([]);
  const [catalogItems, setCatalogItems] = useState<Item[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [resolvingKey, setResolvingKey] = useState('');
  const [marathonSagaId, setMarathonSagaId] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [syncing, setSyncing] = useState(false);

  const syncCatalog = useCallback((silent = false) => {
    if (!silent) setSyncing(true);
    Promise.all([
      fetch('/api/v1/home', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : { rows: [] })).catch(() => ({ rows: [] })),
      fetch('/api/v1/browse?type=movie', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : { items: [] })).catch(() => ({ items: [] })),
      fetch('/api/v1/browse?type=series', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : { items: [] })).catch(() => ({ items: [] })),
    ])
      .then(([homeData, movieData, seriesData]) => {
        const fromHome = ((homeData?.rows || []) as Row[]).flatMap((r) => r.items || []);
        const fromMovies = (movieData?.items || []) as Item[];
        const fromSeries = (seriesData?.items || []) as Item[];
        const fromSaved = readSavedList();
        const fromProgress: Item[] = readWatchProgress().map((p) => ({
          id: p.id,
          title: p.title,
          poster: p.poster,
          kind: p.kind,
        }));
        setCatalogItems([...fromHome, ...fromMovies, ...fromSeries, ...fromSaved, ...fromProgress]);
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      })
      .finally(() => {
        setLoadingCatalog(false);
        setSyncing(false);
      });
  }, []);

  useEffect(() => {
    setWatchedMap(readWatchedMap());
    setProgressList(readWatchProgress());
    const syncProgress = () => {
      setProgressList(readWatchProgress());
      syncCatalog(true);
    };
    syncCatalog(false);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncCatalog(true);
    };
    const interval = window.setInterval(() => syncCatalog(true), 60000);

    window.addEventListener('frame-progress-changed', syncProgress);
    window.addEventListener('frame-list-changed', syncProgress);
    window.addEventListener('frame-activity-changed', syncProgress);
    window.addEventListener('focus', syncProgress);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('frame-progress-changed', syncProgress);
      window.removeEventListener('frame-list-changed', syncProgress);
      window.removeEventListener('frame-activity-changed', syncProgress);
      window.removeEventListener('focus', syncProgress);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [syncCatalog]);

  const allSagas = useMemo(() => {
    const auto = buildAutoCatalogTrilogies(
      catalogItems,
      CURATED_TRILOGIES.map((s) => s.name),
    );
    return [...auto, ...CURATED_TRILOGIES];
  }, [catalogItems]);

  const filteredSagas = useMemo(() => {
    if (sagaCategory === 'All') return allSagas;
    return allSagas.filter((saga) => saga.category === sagaCategory);
  }, [allSagas, sagaCategory]);

  const eraGroups = useMemo(() => {
    const groups = groupItemsByTimeline(catalogItems);
    return eraSort === 'oldest' ? [...groups].reverse() : groups;
  }, [catalogItems, eraSort]);

  function toggleWatched(sagaId: string, entryTitle: string) {
    const key = `${sagaId}:${entryTitle}`;
    setWatchedMap((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(WATCHED_KEY, JSON.stringify(next));
      } catch {
        /* ignore storage failures */
      }
      return next;
    });
  }

  async function openEntryInCatalog(sagaId: string, entry: TrilogyEntry) {
    if (entry.itemId) {
      router.push(`/title/${encodeURIComponent(entry.itemId)}`);
      return;
    }
    const key = `${sagaId}:${entry.title}`;
    setResolvingKey(key);
    try {
      const res = await fetch(`/api/v1/search?q=${encodeURIComponent(entry.searchQuery)}`);
      const data = (await res.json()) as { items?: Item[] };
      const items = data?.items || [];
      const exact =
        items.find((item) => item.year === entry.year) ||
        items.find((item) => item.title.toLowerCase().includes(entry.title.toLowerCase())) ||
        items[0];
      if (exact) {
        router.push(`/title/${encodeURIComponent(exact.id)}`);
        return;
      }
    } catch {
      /* fallback to search page */
    } finally {
      setResolvingKey('');
    }
    router.push(`/search?q=${encodeURIComponent(entry.searchQuery)}`);
  }

  function sortedEntries(saga: TrilogySaga) {
    const copy = [...saga.entries];
    if (orderMode === 'release') {
      return copy.sort((a, b) => a.year - b.year || a.part - b.part);
    }
    return copy.sort((a, b) => a.chronoOrder - b.chronoOrder);
  }

  return (
    <div className="ag-page ag-timeline-page">
      <div className="ag-mobile-top">
        <span className="ag-hero-page-title">Timeline</span>
        <Link href="/my-list" className="ag-hero-avatar" aria-label="Library">F</Link>
      </div>

      <header className="ag-page-head">
        <span className="ag-hero-eyebrow">CHRONOLOGY &amp; SAGAS</span>
        <h1>Timeline &amp; Trilogies</h1>
        <p>Watch iconic trilogies in story or release order, or browse the catalog across eras.</p>

        <div className="ag-explore-head-row">
          <div className="ag-pill-tabs" role="tablist" aria-label="Timeline view mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'trilogies'}
              className={mode === 'trilogies' ? 'active' : ''}
              onClick={() => setMode('trilogies')}
            >
              <Layers size={14} /> Trilogies &amp; Sagas
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'chronological'}
              className={mode === 'chronological' ? 'active' : ''}
              onClick={() => setMode('chronological')}
            >
              <Clock size={14} /> Year Timeline
            </button>
          </div>

          {mode === 'trilogies' ? (
            <button
              type="button"
              className="ag-surprise-pill"
              onClick={() => setOrderMode((o) => (o === 'chrono' ? 'release' : 'chrono'))}
            >
              <ArrowUpDown size={14} />
              <span>{orderMode === 'chrono' ? 'Order: Story / Chronological' : 'Order: Release Year'}</span>
            </button>
          ) : (
            <button
              type="button"
              className="ag-surprise-pill"
              onClick={() => setEraSort((s) => (s === 'newest' ? 'oldest' : 'newest'))}
            >
              <ArrowUpDown size={14} />
              <span>{eraSort === 'newest' ? 'Newest First' : 'Oldest First'}</span>
            </button>
          )}
          <button
            type="button"
            className="ag-surprise-pill"
            onClick={() => syncCatalog(false)}
            disabled={syncing}
            title="Sync latest movies into timeline"
          >
            <RefreshCw size={13} className={syncing ? 'spin' : ''} />
            <span>{lastSyncedAt ? `Synced ${lastSyncedAt}` : 'Auto-Sync'}</span>
          </button>
        </div>
      </header>

      {mode === 'trilogies' ? (
        <section className="ag-section" aria-label="Curated trilogies and sagas">
          {marathonSagaId && (() => {
            const activeSaga = allSagas.find((s) => s.id === marathonSagaId);
            if (!activeSaga) return null;
            const ordered = sortedEntries(activeSaga);
            const nextEntry = ordered.find((e) => !watchedMap[`${activeSaga.id}:${e.title}`]) || ordered[0];
            return (
              <div className="ag-marathon-banner" role="region" aria-label="Active marathon queue">
                <div>
                  <span className="ag-saga-badge">MARATHON QUEUE · {activeSaga.name}</span>
                  <strong>Up Next: {nextEntry.title} ({nextEntry.year})</strong>
                </div>
                <div className="ag-marathon-actions">
                  <button type="button" className="ag-node-watch-btn" onClick={() => void openEntryInCatalog(activeSaga.id, nextEntry)}>
                    <Play size={12} fill="currentColor" /> Watch Next
                  </button>
                  <button type="button" className="ag-filter-chip" onClick={() => toggleWatched(activeSaga.id, nextEntry.title)}>
                    Mark Watched
                  </button>
                  <button type="button" className="ag-filter-chip" onClick={() => setMarathonSagaId(null)}>
                    End
                  </button>
                </div>
              </div>
            );
          })()}

          <div className="ag-filter-options ag-timeline-filters">
            {(['All', 'Trilogy', 'Saga', 'Franchise', 'Universe'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                className={`ag-filter-chip ${sagaCategory === cat ? 'active' : ''}`}
                onClick={() => setSagaCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="ag-saga-list">
            {filteredSagas.map((saga) => {
              const entries = sortedEntries(saga);
              const completedCount = entries.filter((e) => watchedMap[`${saga.id}:${e.title}`]).length;
              const pct = Math.round((completedCount / entries.length) * 100);

              return (
                <article
                  key={saga.id}
                  className="ag-saga-card"
                  style={{ '--saga-accent': saga.accent } as React.CSSProperties}
                >
                  <div className="ag-saga-head">
                    <div>
                      <span className="ag-saga-badge">
                        <GitBranch size={12} /> {saga.category.toUpperCase()} · {entries.length} FILMS {saga.autoDetected ? '· AUTO-DETECTED' : ''}
                      </span>
                      <h2>{saga.name}</h2>
                      <p>{saga.subtitle}</p>
                    </div>
                    <div className="ag-saga-progress">
                      <span>{completedCount}/{entries.length} watched</span>
                      <div className="ag-saga-bar">
                        <span style={{ width: `${pct}%` }} />
                      </div>
                      <button
                        type="button"
                        className="ag-marathon-start-btn"
                        onClick={() => setMarathonSagaId(saga.id)}
                      >
                        <Play size={11} fill="currentColor" /> {marathonSagaId === saga.id ? 'Marathon Active' : 'Start Marathon'}
                      </button>
                    </div>
                  </div>

                  <ol className="ag-saga-track">
                    {entries.map((entry, idx) => {
                      const key = `${saga.id}:${entry.title}`;
                      const isWatched = !!watchedMap[key];
                      const isResolving = resolvingKey === key;

                      return (
                        <li key={entry.title} className={`ag-saga-node ${isWatched ? 'is-watched' : ''}`}>
                          <div className="ag-node-marker">
                            <button
                              type="button"
                              className={`ag-node-check ${isWatched ? 'checked' : ''}`}
                              aria-label={isWatched ? `Mark ${entry.title} unwatched` : `Mark ${entry.title} watched`}
                              onClick={() => toggleWatched(saga.id, entry.title)}
                              title="Toggle watched"
                            >
                              {isWatched ? <Check size={13} strokeWidth={2.5} /> : <span>{idx + 1}</span>}
                            </button>
                            {idx < entries.length - 1 && <span className="ag-node-line" aria-hidden="true" />}
                          </div>

                          <div className="ag-node-body">
                            <div className="ag-node-meta">
                              <span className="ag-node-year">{entry.year}</span>
                              {entry.tag && <span className={`ag-node-tag tag-${entry.tag.toLowerCase().replace(/[^a-z]/g, '')}`}>{entry.tag}</span>}
                              {entry.note && <span className="ag-node-note">{entry.note}</span>}
                            </div>
                            <h3>{entry.title}</h3>
                            <div className="ag-node-actions">
                              <button
                                type="button"
                                className="ag-node-watch-btn"
                                disabled={isResolving}
                                onClick={() => void openEntryInCatalog(saga.id, entry)}
                              >
                                {isResolving ? (
                                  <LoaderCircle size={13} className="spin" />
                                ) : (
                                  <Play size={12} fill="currentColor" />
                                )}
                                <span>{isResolving ? 'Finding…' : 'Watch'}</span>
                              </button>
                              <Link
                                href={`/search?q=${encodeURIComponent(entry.searchQuery)}`}
                                className="ag-node-search-btn"
                                aria-label={`Search ${entry.title}`}
                              >
                                <Search size={13} />
                              </Link>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="ag-section" aria-label="Chronological catalog timeline">
          {eraGroups.length > 0 && (
            <div className="ag-era-jump-row" aria-label="Jump to era">
              {eraGroups.map((group) => (
                <a key={group.era} href={`#era-${group.era.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`} className="ag-filter-chip">
                  {group.era}
                </a>
              ))}
            </div>
          )}

          {loadingCatalog ? (
            <div className="lb-loading"><i /> Building timeline…</div>
          ) : eraGroups.length ? (
            <div className="ag-era-timeline">
              {eraGroups.map((group) => {
                const anchorId = `era-${group.era.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`;
                return (
                  <div className="ag-era-block" id={anchorId} key={group.era}>
                    <div className="ag-era-spine">
                      <span className="ag-era-dot"><Sparkles size={12} /></span>
                      <span className="ag-era-line" aria-hidden="true" />
                    </div>
                    <div className="ag-era-content">
                      <div className="ag-era-header">
                        <h2>{group.era}</h2>
                        <span>{group.label}</span>
                      </div>
                      <div className="ag-poster-grid">
                        {group.items.slice(0, 12).map((item, idx) => {
                          const inProgress = progressList.some((p) => p.id === item.id);
                          return (
                            <div key={item.id} className={inProgress ? 'ag-timeline-in-progress' : undefined}>
                              <PosterCard item={item} index={idx} />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="ag-empty-box">
              <Film size={22} strokeWidth={1.75} />
              <h3>No timeline items yet</h3>
              <p>Try exploring the catalog or switching to Trilogies &amp; Sagas.</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
