import type { Item } from './types';

export type WatchProgressEntry = {
  id: string;
  groupKey: string;
  title: string;
  poster?: string;
  kind?: string;
  episodeIndex: number;
  episodeLabel?: string;
  hostKey?: string;
  currentTime: number;
  duration: number;
  updatedAt: number;
};

const PROGRESS_KEY = 'frame-continue-watching';
const MAX_ENTRIES = 18;

export function readWatchProgress(): WatchProgressEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = JSON.parse(window.localStorage.getItem(PROGRESS_KEY) || '[]') as WatchProgressEntry[];
    return Array.isArray(raw) ? raw.sort((a, b) => b.updatedAt - a.updatedAt) : [];
  } catch {
    return [];
  }
}

export function getTitleProgress(id: string, episodeIndex?: number): WatchProgressEntry | null {
  const entries = readWatchProgress();
  if (typeof episodeIndex === 'number') {
    return entries.find((entry) => entry.id === id && entry.episodeIndex === episodeIndex) || null;
  }
  return entries.find((entry) => entry.id === id) || null;
}

export function saveWatchProgress(entry: WatchProgressEntry) {
  if (typeof window === 'undefined' || !entry.id || !entry.groupKey) return;
  try {
    const entries = readWatchProgress().filter((item) => item.id !== entry.id);
    const next = [entry, ...entries].slice(0, MAX_ENTRIES);
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('frame-progress-changed'));
  } catch {
    /* localStorage may be restricted in private browsing */
  }
}

export function removeWatchProgress(id: string) {
  if (typeof window === 'undefined') return;
  try {
    const next = readWatchProgress().filter((item) => item.id !== id);
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('frame-progress-changed'));
  } catch {
    /* ignore storage failures */
  }
}

export function formatPlaybackTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function pickRandomItem(items: Item[]): Item | null {
  if (!items.length) return null;
  return items[Math.floor(Math.random() * items.length)] || null;
}
