'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  ChevronRight,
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
import { mediaSrc } from '@/lib/media';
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

type ResolvedMeta = {
  id?: string;
  poster?: string;
};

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
  const [selectedSagaId, setSelectedSagaId] = useState<string | null>(null);
  const [phaseFilter, setPhaseFilter] = useState<string>('All');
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
  const [resolvedMap, setResolvedMap] = useState<Record<string, ResolvedMeta>>({});
  const requestedQueriesRef = useRef<Set<string>>(new Set());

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
        const merged = [...fromHome, ...fromMovies, ...fromSeries, ...fromSaved, ...fromProgress];
        setCatalogItems(merged);
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

        // Pre-populate poster/id matches from live catalog
        setResolvedMap((prev) => {
          const next = { ...prev };
          for (const item of merged) {
            if (item.poster && !next[item.title.toLowerCase()]) {
              next[item.title.toLowerCase()] = { id: item.id, poster: item.poster };
            }
          }
          return next;
        });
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

  const selectedSaga = useMemo(
    () => allSagas.find((s) => s.id === selectedSagaId) || null,
    [allSagas, selectedSagaId],
  );

  const eraGroups = useMemo(() => {
    const groups = groupItemsByTimeline(catalogItems);
    return eraSort === 'oldest' ? [...groups].reverse() : groups;
  }, [catalogItems, eraSort]);

  const resolveEntryMeta = useCallback(async (entry: TrilogyEntry) => {
    const cacheKey = entry.title.toLowerCase();
    if (entry.itemId || requestedQueriesRef.current.has(cacheKey)) return;
    requestedQueriesRef.current.add(cacheKey);
    try {
      const res = await fetch(`/api/v1/search?q=${encodeURIComponent(entry.searchQuery)}`);
      const data = (await res.json()) as { items?: Item[] };
      const items = data?.items || [];
      const exact =
        items.find((item) => item.year === entry.year) ||
        items.find((item) => item.title.toLowerCase().includes(entry.title.toLowerCase())) ||
        items[0];
      if (exact) {
        setResolvedMap((prev) => ({
          ...prev,
          [cacheKey]: { id: exact.id, poster: exact.poster },
        }));
      }
    } catch {
      /* keep fallback cover */
    }
  }, []);

  // Resolve lead cover posters for saga cards
  useEffect(() => {
    for (const saga of filteredSagas) {
      const lead = saga.entries[0];
      if (lead && !lead.itemId) {
        void resolveEntryMeta(lead);
      }
    }
  }, [filteredSagas, resolveEntryMeta]);

  // Resolve all movie posters when a timeline card is opened
  useEffect(() => {
    if (!selectedSaga) return;
    for (const entry of selectedSaga.entries) {
      if (!entry.itemId) {
        void resolveEntryMeta(entry);
      }
    }
  }, [selectedSaga, resolveEntryMeta]);

  function getEntryMeta(entry: TrilogyEntry): ResolvedMeta {
    if (entry.itemId) {
      const match = catalogItems.find((i) => i.id === entry.itemId);
      return { id: entry.itemId, poster: match?.poster };
    }
    const direct = resolvedMap[entry.title.toLowerCase()];
    if (direct) return direct;
    const fuzzy = catalogItems.find(
      (i) => i.title.toLowerCase().includes(entry.title.toLowerCase()) && i.poster,
    );
    return fuzzy ? { id: fuzzy.id, poster: fuzzy.poster } : {};
  }

  function getSagaCoverPoster(saga: TrilogySaga): string | undefined {
    for (const entry of saga.entries) {
      const meta = getEntryMeta(entry);
      if (meta.poster) return mediaSrc(meta.poster);
    }
    return undefined;
  }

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
    const known = getEntryMeta(entry);
    if (known.id) {
      router.push(`/title/${encodeURIComponent(known.id)}`);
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

  function openSagaCard(sagaId: string) {
    setSelectedSagaId(sagaId);
    setPhaseFilter('All');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
        <p>Select a trilogy or universe card to open its cover page and watch order.</p>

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
              onClick={() => { setMode('chronological'); setSelectedSagaId(null); }}
            >
              <Clock size={14} /> Year Timeline
            </button>
          </div>

          {mode === 'chronological' && (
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

          {selectedSaga ? (
            (() => {
              const allEntries = sortedEntries(selectedSaga);
              const phases = Array.from(new Set(allEntries.map((e) => e.phase).filter((p): p is string => !!p)));
              const entries = phaseFilter === 'All' ? allEntries : allEntries.filter((e) => e.phase === phaseFilter);
              const completedCount = allEntries.filter((e) => watchedMap[`${selectedSaga.id}:${e.title}`]).length;
              const pct = Math.round((completedCount / allEntries.length) * 100);
              const coverPoster = getSagaCoverPoster(selectedSaga);

              return (
                <div
                  className="ag-timeline-detail"
                  style={{ '--saga-accent': selectedSaga.accent } as React.CSSProperties}
                >
                  <div className="ag-timeline-detail-bar">
                    <button
                      type="button"
                      className="ag-surprise-pill"
                      onClick={() => setSelectedSagaId(null)}
                    >
                      <ArrowLeft size={14} /> <span>All Timelines</span>
                    </button>
                    <button
                      type="button"
                      className="ag-surprise-pill"
                      onClick={() => setOrderMode((o) => (o === 'chrono' ? 'release' : 'chrono'))}
                    >
                      <ArrowUpDown size={14} />
                      <span>{orderMode === 'chrono' ? 'Order: Story / Chronological' : 'Order: Release Year'}</span>
                    </button>
                  </div>

                  <div className="ag-timeline-cover">
                    {coverPoster ? (
                      <img src={coverPoster} alt={selectedSaga.name} className="ag-timeline-cover-bg" />
                    ) : (
                      <div className="ag-timeline-cover-fallback" aria-hidden="true" />
                    )}
                    <div className="ag-timeline-cover-scrim" aria-hidden="true" />
                    <div className="ag-timeline-cover-content">
                      <span className="ag-saga-badge">
                        <GitBranch size={12} /> {selectedSaga.category.toUpperCase()} · {allEntries.length} FILMS {selectedSaga.autoDetected ? '· AUTO-DETECTED' : ''}
                      </span>
                      <h2>{selectedSaga.name}</h2>
                      <p>{selectedSaga.subtitle}</p>
                      <div className="ag-timeline-cover-foot">
                        <div className="ag-saga-progress">
                          <span>{completedCount}/{allEntries.length} watched</span>
                          <div className="ag-saga-bar">
                            <span style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                        <button
                          type="button"
                          className="ag-node-watch-btn"
                          onClick={() => setMarathonSagaId(selectedSaga.id)}
                        >
                          <Play size={12} fill="currentColor" />
                          <span>{marathonSagaId === selectedSaga.id ? 'Marathon Active' : 'Start Marathon'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {phases.length > 0 && (
                    <div className="ag-filter-options" aria-label="Filter by phase or era">
                      {['All', ...phases].map((phase) => (
                        <button
                          key={phase}
                          type="button"
                          className={`ag-filter-chip ${phaseFilter === phase ? 'active' : ''}`}
                          onClick={() => setPhaseFilter(phase)}
                        >
                          {phase}
                        </button>
                      ))}
                    </div>
                  )}

                  <ol className="ag-timeline-detail-list">
                    {entries.map((entry, idx) => {
                      const key = `${selectedSaga.id}:${entry.title}`;
                      const isWatched = !!watchedMap[key];
                      const isResolving = resolvingKey === key;
                      const meta = getEntryMeta(entry);
                      const posterSrc = mediaSrc(meta.poster);

                      return (
                        <li key={entry.title} className={`ag-timeline-movie-row ${isWatched ? 'is-watched' : ''}`}>
                          <div className="ag-node-marker">
                            <button
                              type="button"
                              className={`ag-node-check ${isWatched ? 'checked' : ''}`}
                              aria-label={isWatched ? `Mark ${entry.title} unwatched` : `Mark ${entry.title} watched`}
                              onClick={() => toggleWatched(selectedSaga.id, entry.title)}
                              title="Toggle watched"
                            >
                              {isWatched ? <Check size={13} strokeWidth={2.5} /> : <span>{String(idx + 1).padStart(2, '0')}</span>}
                            </button>
                            {idx < entries.length - 1 && <span className="ag-node-line" aria-hidden="true" />}
                          </div>

                          <div className="ag-timeline-movie-poster">
                            {posterSrc ? (
                              <img src={posterSrc} alt={entry.title} loading="lazy" />
                            ) : (
                              <div className="ag-timeline-movie-fallback">
                                <Film size={18} />
                              </div>
                            )}
                          </div>

                          <div className="ag-timeline-movie-info">
                            <div className="ag-node-meta">
                              <span className="ag-node-year">{entry.year}</span>
                              {entry.phase && <span className="ag-node-tag">{entry.phase}</span>}
                              {entry.tag && (
                                <span className={`ag-node-tag tag-${entry.tag.toLowerCase().replace(/[^a-z]/g, '')}`}>
                                  {entry.tag}
                                </span>
                              )}
                              {entry.note && <span className="ag-node-note">{entry.note}</span>}
                            </div>
                            <h3>{entry.title}</h3>
                          </div>

                          <div className="ag-timeline-movie-actions">
                            <button
                              type="button"
                              className="ag-node-watch-btn"
                              disabled={isResolving}
                              onClick={() => void openEntryInCatalog(selectedSaga.id, entry)}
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
                        </li>
                      );
                    })}
                  </ol>
                </div>
              );
            })()
          ) : (
            <>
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

              <div className="ag-saga-card-grid">
                {filteredSagas.map((saga) => {
                  const completedCount = saga.entries.filter((e) => watchedMap[`${saga.id}:${e.title}`]).length;
                  const pct = Math.round((completedCount / saga.entries.length) * 100);
                  const coverPoster = getSagaCoverPoster(saga);

                  return (
                    <button
                      key={saga.id}
                      type="button"
                      className="ag-saga-grid-card"
                      style={{ '--saga-accent': saga.accent } as React.CSSProperties}
                      onClick={() => openSagaCard(saga.id)}
                    >
                      <div className="ag-saga-grid-art">
                        {coverPoster ? (
                          <img src={coverPoster} alt={saga.name} loading="lazy" />
                        ) : (
                          <div className="ag-saga-grid-fallback">
                            <GitBranch size={28} />
                          </div>
                        )}
                        <div className="ag-saga-grid-scrim" aria-hidden="true" />
                        <span className="ag-saga-grid-count">{saga.entries.length} FILMS</span>
                        {saga.autoDetected && <span className="ag-saga-grid-auto">AUTO</span>}
                      </div>

                      <div className="ag-saga-grid-body">
                        <span className="ag-saga-badge">
                          <GitBranch size={11} /> {saga.category.toUpperCase()}
                        </span>
                        <h2>{saga.name}</h2>
                        <p>{saga.subtitle}</p>
                        <div className="ag-saga-grid-foot">
                          <div className="ag-saga-bar">
                            <span style={{ width: `${pct}%` }} />
                          </div>
                          <span className="ag-saga-grid-open">
                            {completedCount}/{saga.entries.length} <ChevronRight size={14} />
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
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
