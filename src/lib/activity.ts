import type { Item } from './types';

export type FrameActivity = {
  id: string;
  action: 'saved' | 'removed' | 'rated';
  item: Item;
  at: number;
  score?: number;
};

const KEY = 'frame-activity';

export function readActivity(): FrameActivity[] {
  if (typeof window === 'undefined') return [];
  try { return JSON.parse(window.localStorage.getItem(KEY) || '[]') as FrameActivity[]; }
  catch { return []; }
}

export function recordActivity(action: FrameActivity['action'], item: Item, score?: number) {
  if (typeof window === 'undefined') return;
  try {
    const events = readActivity();
    events.unshift({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, action, item, at: Date.now(), score });
    window.localStorage.setItem(KEY, JSON.stringify(events.slice(0, 80)));
    window.dispatchEvent(new Event('frame-activity-changed'));
  } catch { /* local activity is a best-effort device feature */ }
}
