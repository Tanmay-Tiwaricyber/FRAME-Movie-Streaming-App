import type { Item } from './types';

export type WatchStatus = 'plan' | 'watching' | 'completed';

export type WatchFolder = {
  id: string;
  name: string;
  itemIds: string[];
};

export type TitleNote = {
  text: string;
  spoilerFree?: boolean;
  updatedAt: number;
};

const FOLDERS_KEY = 'frame-folders';
const STATUS_KEY = 'frame-watch-status';
const NOTES_KEY = 'frame-title-notes';
const LIST_KEY = 'frame-list';

export const DEFAULT_FOLDERS: WatchFolder[] = [
  { id: 'weekend', name: 'Weekend Watch', itemIds: [] },
  { id: 'friends', name: 'With Friends', itemIds: [] },
  { id: 'oscars', name: 'Oscar Winners', itemIds: [] },
  { id: 'rewatch', name: 'Rewatch List', itemIds: [] },
];

export function readSavedList(): Item[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(window.localStorage.getItem(LIST_KEY) || '[]') as Item[];
  } catch {
    return [];
  }
}

export function readFolders(): WatchFolder[] {
  if (typeof window === 'undefined') return DEFAULT_FOLDERS;
  try {
    const raw = JSON.parse(window.localStorage.getItem(FOLDERS_KEY) || 'null') as WatchFolder[] | null;
    if (Array.isArray(raw) && raw.length > 0) return raw;
    return DEFAULT_FOLDERS;
  } catch {
    return DEFAULT_FOLDERS;
  }
}

export function saveFolders(folders: WatchFolder[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders));
    window.dispatchEvent(new Event('frame-folders-changed'));
  } catch { /* ignore */ }
}

export function createFolder(name: string): WatchFolder[] {
  const clean = name.trim().slice(0, 28);
  if (!clean) return readFolders();
  const folders = readFolders();
  const id = `${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36).slice(-4)}`;
  const next = [...folders, { id, name: clean, itemIds: [] }];
  saveFolders(next);
  return next;
}

export function toggleItemInFolder(folderId: string, itemId: string): WatchFolder[] {
  const folders = readFolders();
  const next = folders.map((f) => {
    if (f.id !== folderId) return f;
    const exists = f.itemIds.includes(itemId);
    return {
      ...f,
      itemIds: exists ? f.itemIds.filter((id) => id !== itemId) : [...f.itemIds, itemId],
    };
  });
  saveFolders(next);
  return next;
}

export function deleteFolder(folderId: string): WatchFolder[] {
  const next = readFolders().filter((f) => f.id !== folderId);
  saveFolders(next);
  return next;
}

export function readStatusMap(): Record<string, WatchStatus> {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(window.localStorage.getItem(STATUS_KEY) || '{}') as Record<string, WatchStatus>;
  } catch {
    return {};
  }
}

export function getTitleStatus(id: string): WatchStatus {
  return readStatusMap()[id] || 'plan';
}

export function setTitleStatus(id: string, status: WatchStatus) {
  if (typeof window === 'undefined') return;
  try {
    const map = readStatusMap();
    map[id] = status;
    window.localStorage.setItem(STATUS_KEY, JSON.stringify(map));
    window.dispatchEvent(new Event('frame-status-changed'));
  } catch { /* ignore */ }
}

export function readNotesMap(): Record<string, TitleNote> {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(window.localStorage.getItem(NOTES_KEY) || '{}') as Record<string, TitleNote>;
  } catch {
    return {};
  }
}

export function getTitleNote(id: string): TitleNote | null {
  return readNotesMap()[id] || null;
}

export function saveTitleNote(id: string, text: string, spoilerFree = true) {
  if (typeof window === 'undefined') return;
  try {
    const map = readNotesMap();
    if (!text.trim()) {
      delete map[id];
    } else {
      map[id] = { text: text.trim().slice(0, 500), spoilerFree, updatedAt: Date.now() };
    }
    window.localStorage.setItem(NOTES_KEY, JSON.stringify(map));
    window.dispatchEvent(new Event('frame-notes-changed'));
  } catch { /* ignore */ }
}

export function exportFrameBackup(): string {
  if (typeof window === 'undefined') return '{}';
  const payload: Record<string, unknown> = { exportedAt: new Date().toISOString(), app: 'FRAME' };
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (key && key.startsWith('frame-')) {
      const val = window.localStorage.getItem(key);
      if (val !== null) {
        try { payload[key] = JSON.parse(val); }
        catch { payload[key] = val; }
      }
    }
  }
  return JSON.stringify(payload, null, 2);
}

export function importFrameBackup(jsonText: string): number {
  if (typeof window === 'undefined') return 0;
  const parsed = JSON.parse(jsonText) as Record<string, unknown>;
  let count = 0;
  for (const [key, value] of Object.entries(parsed)) {
    if (!key.startsWith('frame-')) continue;
    window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    count++;
  }
  window.dispatchEvent(new Event('frame-list-changed'));
  window.dispatchEvent(new Event('frame-activity-changed'));
  window.dispatchEvent(new Event('frame-progress-changed'));
  window.dispatchEvent(new Event('frame-folders-changed'));
  window.dispatchEvent(new Event('frame-status-changed'));
  window.dispatchEvent(new Event('frame-notes-changed'));
  return count;
}
