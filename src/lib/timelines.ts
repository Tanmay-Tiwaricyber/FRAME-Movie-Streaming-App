import type { Item } from './types';

export type TrilogyEntry = {
  part: number;
  chronoOrder: number;
  title: string;
  year: number;
  searchQuery: string;
  note?: string;
  tag?: 'Core' | 'Spin-off' | 'Post-credits';
  itemId?: string;
};

export type TrilogySaga = {
  id: string;
  name: string;
  subtitle: string;
  category: 'Trilogy' | 'Saga' | 'Franchise' | 'Universe';
  accent: string;
  autoDetected?: boolean;
  entries: TrilogyEntry[];
};

export const CURATED_TRILOGIES: TrilogySaga[] = [
  {
    id: 'dark-knight',
    name: 'The Dark Knight Trilogy',
    subtitle: 'Christopher Nolan’s grounded Gotham chronicle',
    category: 'Trilogy',
    accent: '#389bff',
    entries: [
      { part: 1, chronoOrder: 1, title: 'Batman Begins', year: 2005, searchQuery: 'Batman Begins', note: 'Origin of the vigilante' },
      { part: 2, chronoOrder: 2, title: 'The Dark Knight', year: 2008, searchQuery: 'The Dark Knight', note: 'The Joker’s chaos' },
      { part: 3, chronoOrder: 3, title: 'The Dark Knight Rises', year: 2012, searchQuery: 'The Dark Knight Rises', note: 'Bane & Gotham’s reckoning' },
    ],
  },
  {
    id: 'lord-of-the-rings',
    name: 'The Lord of the Rings',
    subtitle: 'The War of the Ring across Middle-earth',
    category: 'Trilogy',
    accent: '#f5c518',
    entries: [
      { part: 1, chronoOrder: 1, title: 'The Fellowship of the Ring', year: 2001, searchQuery: 'Fellowship of the Ring', note: 'The journey begins' },
      { part: 2, chronoOrder: 2, title: 'The Two Towers', year: 2002, searchQuery: 'The Two Towers', note: 'Helm’s Deep & divided paths' },
      { part: 3, chronoOrder: 3, title: 'The Return of the King', year: 2003, searchQuery: 'Return of the King', note: 'Mount Doom & the crown' },
    ],
  },
  {
    id: 'john-wick',
    name: 'John Wick Saga',
    subtitle: 'Baba Yaga’s war against the High Table',
    category: 'Saga',
    accent: '#ef4444',
    entries: [
      { part: 1, chronoOrder: 1, title: 'John Wick', year: 2014, searchQuery: 'John Wick', note: 'Back in the game' },
      { part: 2, chronoOrder: 2, title: 'John Wick: Chapter 2', year: 2017, searchQuery: 'John Wick Chapter 2', note: 'Blood oath in Rome' },
      { part: 3, chronoOrder: 3, title: 'John Wick: Chapter 3 – Parabellum', year: 2019, searchQuery: 'John Wick Parabellum', note: 'Excommunicado' },
      { part: 4, chronoOrder: 4, title: 'John Wick: Chapter 4', year: 2023, searchQuery: 'John Wick Chapter 4', note: 'The final duel' },
    ],
  },
  {
    id: 'spider-verse',
    name: 'Spider-Verse Trilogy',
    subtitle: 'Miles Morales across animated dimensions',
    category: 'Trilogy',
    accent: '#ec4899',
    entries: [
      { part: 1, chronoOrder: 1, title: 'Spider-Man: Into the Spider-Verse', year: 2018, searchQuery: 'Into the Spider-Verse', note: 'Leap of faith' },
      { part: 2, chronoOrder: 2, title: 'Spider-Man: Across the Spider-Verse', year: 2023, searchQuery: 'Across the Spider-Verse', note: 'The Spider Society' },
    ],
  },
  {
    id: 'dune',
    name: 'Dune Chronicles',
    subtitle: 'Denis Villeneuve’s Arrakis epic',
    category: 'Saga',
    accent: '#f59e0b',
    entries: [
      { part: 1, chronoOrder: 1, title: 'Dune', year: 2021, searchQuery: 'Dune 2021', note: 'Fall of House Atreides' },
      { part: 2, chronoOrder: 2, title: 'Dune: Part Two', year: 2024, searchQuery: 'Dune Part Two', note: 'Rise of Muad’Dib' },
    ],
  },
  {
    id: 'star-wars-skywalker',
    name: 'Star Wars: Original & Prequel Timeline',
    subtitle: 'Compare Release Order vs. In-Universe Chronology',
    category: 'Franchise',
    accent: '#38bdf8',
    entries: [
      { part: 4, chronoOrder: 1, title: 'The Phantom Menace', year: 1999, searchQuery: 'Phantom Menace', note: 'Episode I · Fall of the Republic begins' },
      { part: 5, chronoOrder: 2, title: 'Attack of the Clones', year: 2002, searchQuery: 'Attack of the Clones', note: 'Episode II · Clone Wars erupt' },
      { part: 6, chronoOrder: 3, title: 'Revenge of the Sith', year: 2005, searchQuery: 'Revenge of the Sith', note: 'Episode III · Rise of Vader' },
      { part: 1, chronoOrder: 4, title: 'A New Hope', year: 1977, searchQuery: 'Star Wars A New Hope', note: 'Episode IV · The Rebellion sparks' },
      { part: 2, chronoOrder: 5, title: 'The Empire Strikes Back', year: 1980, searchQuery: 'Empire Strikes Back', note: 'Episode V · The dark turn' },
      { part: 3, chronoOrder: 6, title: 'Return of the Jedi', year: 1983, searchQuery: 'Return of the Jedi', note: 'Episode VI · Fall of the Empire' },
    ],
  },
  {
    id: 'godfather',
    name: 'The Godfather Trilogy',
    subtitle: 'The Corleone family’s rise and reckoning',
    category: 'Trilogy',
    accent: '#a855f7',
    entries: [
      { part: 1, chronoOrder: 1, title: 'The Godfather', year: 1972, searchQuery: 'The Godfather', note: 'Vito’s legacy' },
      { part: 2, chronoOrder: 2, title: 'The Godfather Part II', year: 1974, searchQuery: 'Godfather Part II', note: 'Past & power' },
      { part: 3, chronoOrder: 3, title: 'The Godfather Part III', year: 1990, searchQuery: 'Godfather Part III', note: 'Final confession' },
    ],
  },
  {
    id: 'matrix',
    name: 'The Matrix Trilogy',
    subtitle: 'Neo’s awakening beyond the simulation',
    category: 'Trilogy',
    accent: '#10b981',
    entries: [
      { part: 1, chronoOrder: 1, title: 'The Matrix', year: 1999, searchQuery: 'The Matrix', note: 'The red pill' },
      { part: 2, chronoOrder: 2, title: 'The Matrix Reloaded', year: 2003, searchQuery: 'Matrix Reloaded', note: 'The Architect' },
      { part: 3, chronoOrder: 3, title: 'The Matrix Revolutions', year: 2003, searchQuery: 'Matrix Revolutions', note: 'Battle for Zion' },
    ],
  },
  {
    id: 'mcu-infinity',
    name: 'MCU: Infinity Saga Essentials',
    subtitle: 'Key Phase 1–3 timeline with post-credit milestones',
    category: 'Universe',
    accent: '#6366f1',
    entries: [
      { part: 5, chronoOrder: 1, title: 'Captain America: The First Avenger', year: 2011, searchQuery: 'Captain America First Avenger', note: '1940s · Tesseract origin', tag: 'Core' },
      { part: 1, chronoOrder: 2, title: 'Iron Man', year: 2008, searchQuery: 'Iron Man 2008', note: 'Nick Fury post-credits', tag: 'Post-credits' },
      { part: 6, chronoOrder: 3, title: 'The Avengers', year: 2012, searchQuery: 'The Avengers 2012', note: 'Battle of New York', tag: 'Core' },
      { part: 10, chronoOrder: 4, title: 'Guardians of the Galaxy', year: 2014, searchQuery: 'Guardians of the Galaxy', note: 'Cosmic spin-off & Power Stone', tag: 'Spin-off' },
      { part: 19, chronoOrder: 5, title: 'Avengers: Infinity War', year: 2018, searchQuery: 'Avengers Infinity War', note: 'The Snap', tag: 'Post-credits' },
      { part: 22, chronoOrder: 6, title: 'Avengers: Endgame', year: 2019, searchQuery: 'Avengers Endgame', note: 'Time Heist finale', tag: 'Core' },
    ],
  },
  {
    id: 'monsterverse',
    name: 'MonsterVerse Timeline',
    subtitle: 'Titans across decades from Skull Island to Hollow Earth',
    category: 'Universe',
    accent: '#14b8a6',
    entries: [
      { part: 2, chronoOrder: 1, title: 'Kong: Skull Island', year: 2017, searchQuery: 'Kong Skull Island', note: '1973 · Monarch expedition', tag: 'Spin-off' },
      { part: 1, chronoOrder: 2, title: 'Godzilla', year: 2014, searchQuery: 'Godzilla 2014', note: 'San Francisco awakening', tag: 'Core' },
      { part: 3, chronoOrder: 3, title: 'Godzilla: King of the Monsters', year: 2019, searchQuery: 'Godzilla King of the Monsters', note: 'Ghidorah & Titans rise', tag: 'Post-credits' },
      { part: 4, chronoOrder: 4, title: 'Godzilla vs. Kong', year: 2021, searchQuery: 'Godzilla vs Kong', note: 'Hollow Earth clash', tag: 'Core' },
      { part: 5, chronoOrder: 5, title: 'Godzilla x Kong: The New Empire', year: 2024, searchQuery: 'Godzilla x Kong', note: 'Skar King & Shimo', tag: 'Core' },
    ],
  },
  {
    id: 'conjuring',
    name: 'The Conjuring Universe',
    subtitle: 'In-universe haunting chronology from 1952 to 1981',
    category: 'Universe',
    accent: '#f43f5e',
    entries: [
      { part: 5, chronoOrder: 1, title: 'The Nun', year: 2018, searchQuery: 'The Nun', note: '1952 · Valak origin', tag: 'Spin-off' },
      { part: 4, chronoOrder: 2, title: 'Annabelle: Creation', year: 2017, searchQuery: 'Annabelle Creation', note: '1955 · Dollmaker', tag: 'Spin-off' },
      { part: 1, chronoOrder: 3, title: 'The Conjuring', year: 2013, searchQuery: 'The Conjuring', note: '1971 · Perron farmhouse', tag: 'Core' },
      { part: 3, chronoOrder: 4, title: 'The Conjuring 2', year: 2016, searchQuery: 'The Conjuring 2', note: '1977 · Enfield poltergeist', tag: 'Core' },
    ],
  },
];

export type TimelineEraGroup = {
  era: string;
  label: string;
  items: Item[];
};

export function groupItemsByTimeline(items: Item[]): TimelineEraGroup[] {
  const unique = new Map<string, Item>();
  for (const item of items) {
    if (!unique.has(item.id)) unique.set(item.id, item);
  }

  const buckets = new Map<string, Item[]>();
  for (const item of unique.values()) {
    const year = item.year || 0;
    let key = 'Undated / Classics';
    if (year >= 2026) key = '2026 · Latest Releases';
    else if (year === 2025) key = '2025';
    else if (year === 2024) key = '2024';
    else if (year >= 2020) key = '2020 – 2023';
    else if (year >= 2010) key = '2010s';
    else if (year >= 2000) key = '2000s';
    else if (year > 0) key = '1990s & Earlier';

    const list = buckets.get(key) || [];
    list.push(item);
    buckets.set(key, list);
  }

  const order = [
    '2026 · Latest Releases',
    '2025',
    '2024',
    '2020 – 2023',
    '2010s',
    '2000s',
    '1990s & Earlier',
    'Undated / Classics',
  ];

  return order
    .filter((key) => (buckets.get(key)?.length || 0) > 0)
    .map((key) => ({
      era: key,
      label: `${buckets.get(key)!.length} titles`,
      items: buckets.get(key)!.sort((a, b) => (b.year || 0) - (a.year || 0)),
    }));
}

function normalizeFranchiseRoot(title: string): string {
  return title
    .replace(/\(\d{4}\)/g, '')
    .replace(/[:\-–]\s*(part|chapter|vol\.?|volume|episode)\s*(\d+|[ivx]+).*$/i, '')
    .replace(/\s+(part|chapter|vol\.?|volume)\s*(\d+|[ivx]+).*$/i, '')
    .replace(/\s+(\d+|[ivx]{2,4})$/i, '')
    .replace(/[:\-–]\s+.*$/, '')
    .trim();
}

export function buildAutoCatalogTrilogies(items: Item[], existingNames: string[]): TrilogySaga[] {
  const unique = new Map<string, Item>();
  for (const item of items) {
    if (!unique.has(item.id)) unique.set(item.id, item);
  }

  const existingLower = existingNames.map((n) => n.toLowerCase());
  const groups = new Map<string, Item[]>();

  for (const item of unique.values()) {
    const root = normalizeFranchiseRoot(item.title);
    if (root.length < 4) continue;
    const key = root.toLowerCase();
    if (existingLower.some((name) => name.includes(key) || key.includes(name))) continue;
    const list = groups.get(key) || [];
    list.push(item);
    groups.set(key, list);
  }

  const sagas: TrilogySaga[] = [];
  for (const [key, groupItems] of groups.entries()) {
    if (groupItems.length < 2) continue;
    const sorted = [...groupItems].sort((a, b) => (a.year || 9999) - (b.year || 9999) || a.title.localeCompare(b.title));
    const displayRoot = normalizeFranchiseRoot(sorted[0].title);
    sagas.push({
      id: `auto-${key.replace(/[^a-z0-9]+/g, '-')}`,
      name: `${displayRoot} Series`,
      subtitle: 'Auto-detected from live FRAME catalog additions',
      category: sorted.length === 3 ? 'Trilogy' : 'Franchise',
      accent: '#38bdf8',
      autoDetected: true,
      entries: sorted.slice(0, 8).map((item, idx) => ({
        part: idx + 1,
        chronoOrder: idx + 1,
        title: item.title,
        year: item.year || new Date().getFullYear(),
        searchQuery: item.title,
        note: item.kind ? item.kind.toUpperCase() : 'Catalog release',
        itemId: item.id,
      })),
    });
  }

  return sagas.slice(0, 6);
}
