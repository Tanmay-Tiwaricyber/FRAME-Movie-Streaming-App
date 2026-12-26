import type { Item } from './types';

export type TrilogyEntry = {
  part: number;
  chronoOrder: number;
  title: string;
  year: number;
  searchQuery: string;
  note?: string;
  phase?: string;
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
    id: 'mcu-complete',
    name: 'Marvel Cinematic Universe (MCU)',
    subtitle: 'Complete Phase 1–6 timeline from Iron Man to Avengers: Doomsday',
    category: 'Universe',
    accent: '#ef4444',
    entries: [
      { part: 5, chronoOrder: 1, phase: 'Phase 1', title: 'Captain America: The First Avenger', year: 2011, searchQuery: 'Captain America The First Avenger', note: '1940s · Super Soldier & Tesseract', tag: 'Core' },
      { part: 21, chronoOrder: 2, phase: 'Phase 3', title: 'Captain Marvel', year: 2019, searchQuery: 'Captain Marvel 2019', note: '1995 · Carol Danvers & Skrulls', tag: 'Core' },
      { part: 1, chronoOrder: 3, phase: 'Phase 1', title: 'Iron Man', year: 2008, searchQuery: 'Iron Man 2008', note: '2008 · Avengers Initiative begins', tag: 'Post-credits' },
      { part: 2, chronoOrder: 4, phase: 'Phase 1', title: 'The Incredible Hulk', year: 2008, searchQuery: 'The Incredible Hulk 2008', note: 'Bruce Banner on the run', tag: 'Core' },
      { part: 3, chronoOrder: 5, phase: 'Phase 1', title: 'Iron Man 2', year: 2010, searchQuery: 'Iron Man 2', note: 'Black Widow & War Machine debut', tag: 'Core' },
      { part: 4, chronoOrder: 6, phase: 'Phase 1', title: 'Thor', year: 2011, searchQuery: 'Thor 2011', note: 'Asgard & Loki’s fall', tag: 'Core' },
      { part: 6, chronoOrder: 7, phase: 'Phase 1', title: 'The Avengers', year: 2012, searchQuery: 'The Avengers 2012', note: 'Battle of New York · Thanos tease', tag: 'Post-credits' },
      { part: 7, chronoOrder: 8, phase: 'Phase 2', title: 'Iron Man 3', year: 2013, searchQuery: 'Iron Man 3', note: 'Post-New York PTSD & Mandarin', tag: 'Core' },
      { part: 8, chronoOrder: 9, phase: 'Phase 2', title: 'Thor: The Dark World', year: 2013, searchQuery: 'Thor The Dark World', note: 'Reality Stone (Aether)', tag: 'Core' },
      { part: 9, chronoOrder: 10, phase: 'Phase 2', title: 'Captain America: The Winter Soldier', year: 2014, searchQuery: 'Captain America The Winter Soldier', note: 'Fall of S.H.I.E.L.D.', tag: 'Core' },
      { part: 10, chronoOrder: 11, phase: 'Phase 2', title: 'Guardians of the Galaxy', year: 2014, searchQuery: 'Guardians of the Galaxy', note: 'Power Stone & cosmic team', tag: 'Core' },
      { part: 15, chronoOrder: 12, phase: 'Phase 3', title: 'Guardians of the Galaxy Vol. 2', year: 2017, searchQuery: 'Guardians of the Galaxy Vol 2', note: 'Ego & Mantis join', tag: 'Core' },
      { part: 11, chronoOrder: 13, phase: 'Phase 2', title: 'Avengers: Age of Ultron', year: 2015, searchQuery: 'Avengers Age of Ultron', note: 'Sokovia, Vision & Mind Stone', tag: 'Core' },
      { part: 12, chronoOrder: 14, phase: 'Phase 2', title: 'Ant-Man', year: 2015, searchQuery: 'Ant-Man 2015', note: 'Scott Lang & Quantum Realm', tag: 'Core' },
      { part: 13, chronoOrder: 15, phase: 'Phase 3', title: 'Captain America: Civil War', year: 2016, searchQuery: 'Captain America Civil War', note: 'Sokovia Accords & Spider-Man debut', tag: 'Core' },
      { part: 24, chronoOrder: 16, phase: 'Phase 4', title: 'Black Widow', year: 2021, searchQuery: 'Black Widow 2021', note: 'Natasha & Yelena in Budapest', tag: 'Spin-off' },
      { part: 18, chronoOrder: 17, phase: 'Phase 3', title: 'Black Panther', year: 2018, searchQuery: 'Black Panther 2018', note: 'Wakanda opens to the world', tag: 'Core' },
      { part: 16, chronoOrder: 18, phase: 'Phase 3', title: 'Spider-Man: Homecoming', year: 2017, searchQuery: 'Spider-Man Homecoming', note: 'Peter Parker vs. Vulture', tag: 'Core' },
      { part: 14, chronoOrder: 19, phase: 'Phase 3', title: 'Doctor Strange', year: 2016, searchQuery: 'Doctor Strange 2016', note: 'Time Stone & Mystic Arts', tag: 'Core' },
      { part: 17, chronoOrder: 20, phase: 'Phase 3', title: 'Thor: Ragnarok', year: 2017, searchQuery: 'Thor Ragnarok', note: 'Hela & fall of Asgard', tag: 'Post-credits' },
      { part: 20, chronoOrder: 21, phase: 'Phase 3', title: 'Ant-Man and the Wasp', year: 2018, searchQuery: 'Ant-Man and the Wasp', note: 'Quantum Realm rescue', tag: 'Post-credits' },
      { part: 19, chronoOrder: 22, phase: 'Phase 3', title: 'Avengers: Infinity War', year: 2018, searchQuery: 'Avengers Infinity War', note: 'Thanos collects all 6 Stones', tag: 'Core' },
      { part: 22, chronoOrder: 23, phase: 'Phase 3', title: 'Avengers: Endgame', year: 2019, searchQuery: 'Avengers Endgame', note: 'Time Heist & final battle', tag: 'Core' },
      { part: 23, chronoOrder: 24, phase: 'Phase 3', title: 'Spider-Man: Far From Home', year: 2019, searchQuery: 'Spider-Man Far From Home', note: 'Mysterio & identity revealed', tag: 'Post-credits' },
      { part: 25, chronoOrder: 25, phase: 'Phase 4', title: 'Shang-Chi and the Legend of the Ten Rings', year: 2021, searchQuery: 'Shang-Chi', note: 'The Ten Rings beacon', tag: 'Core' },
      { part: 26, chronoOrder: 26, phase: 'Phase 4', title: 'Eternals', year: 2021, searchQuery: 'Eternals 2021', note: 'Tiamut & Celestial awakening', tag: 'Core' },
      { part: 27, chronoOrder: 27, phase: 'Phase 4', title: 'Spider-Man: No Way Home', year: 2021, searchQuery: 'Spider-Man No Way Home', note: 'Multiverse spell & 3 Spider-Men', tag: 'Core' },
      { part: 28, chronoOrder: 28, phase: 'Phase 4', title: 'Doctor Strange in the Multiverse of Madness', year: 2022, searchQuery: 'Multiverse of Madness', note: 'Scarlet Witch & Incursions', tag: 'Post-credits' },
      { part: 29, chronoOrder: 29, phase: 'Phase 4', title: 'Thor: Love and Thunder', year: 2022, searchQuery: 'Thor Love and Thunder', note: 'Gorr the God Butcher', tag: 'Core' },
      { part: 30, chronoOrder: 30, phase: 'Phase 4', title: 'Black Panther: Wakanda Forever', year: 2022, searchQuery: 'Wakanda Forever', note: 'Shuri & Namor of Talokan', tag: 'Core' },
      { part: 31, chronoOrder: 31, phase: 'Phase 5', title: 'Ant-Man and the Wasp: Quantumania', year: 2023, searchQuery: 'Quantumania', note: 'Kang & Council of Kangs', tag: 'Post-credits' },
      { part: 32, chronoOrder: 32, phase: 'Phase 5', title: 'Guardians of the Galaxy Vol. 3', year: 2023, searchQuery: 'Guardians of the Galaxy Vol 3', note: 'Rocket’s origin & farewell', tag: 'Core' },
      { part: 33, chronoOrder: 33, phase: 'Phase 5', title: 'The Marvels', year: 2023, searchQuery: 'The Marvels', note: 'X-Men universe incursion', tag: 'Post-credits' },
      { part: 34, chronoOrder: 34, phase: 'Phase 5', title: 'Deadpool & Wolverine', year: 2024, searchQuery: 'Deadpool and Wolverine', note: 'TVA, The Void & Fox X-Men', tag: 'Spin-off' },
      { part: 35, chronoOrder: 35, phase: 'Phase 5', title: 'Captain America: Brave New World', year: 2025, searchQuery: 'Captain America Brave New World', note: 'Sam Wilson & Red Hulk', tag: 'Core' },
      { part: 36, chronoOrder: 36, phase: 'Phase 5', title: 'Thunderbolts*', year: 2025, searchQuery: 'Thunderbolts', note: 'The New Avengers assemble', tag: 'Post-credits' },
      { part: 37, chronoOrder: 37, phase: 'Phase 6', title: 'The Fantastic Four: First Steps', year: 2025, searchQuery: 'Fantastic Four First Steps', note: 'Retro-futuristic Earth-828', tag: 'Post-credits' },
      { part: 38, chronoOrder: 38, phase: 'Phase 6', title: 'Spider-Man: Brand New Day', year: 2026, searchQuery: 'Spider-Man Brand New Day', note: 'Street-level Peter Parker', tag: 'Core' },
      { part: 39, chronoOrder: 39, phase: 'Phase 6', title: 'Avengers: Doomsday', year: 2026, searchQuery: 'Avengers Doomsday', note: 'Doctor Doom & Multiverse crisis', tag: 'Core' },
    ],
  },
  {
    id: 'spiderman-complete',
    name: 'Spider-Man Complete Multiverse Timeline',
    subtitle: 'Raimi, Webb, MCU & Spider-Verse across all universes',
    category: 'Universe',
    accent: '#ec4899',
    entries: [
      { part: 1, chronoOrder: 1, phase: 'Raimi', title: 'Spider-Man', year: 2002, searchQuery: 'Spider-Man 2002', note: 'Peter Parker & Green Goblin', tag: 'Core' },
      { part: 2, chronoOrder: 2, phase: 'Raimi', title: 'Spider-Man 2', year: 2004, searchQuery: 'Spider-Man 2 2004', note: 'Doctor Octopus', tag: 'Core' },
      { part: 3, chronoOrder: 3, phase: 'Raimi', title: 'Spider-Man 3', year: 2007, searchQuery: 'Spider-Man 3 2007', note: 'Symbiote & Sandman', tag: 'Core' },
      { part: 4, chronoOrder: 4, phase: 'Webb', title: 'The Amazing Spider-Man', year: 2012, searchQuery: 'The Amazing Spider-Man 2012', note: 'The Lizard & Oscorp', tag: 'Core' },
      { part: 5, chronoOrder: 5, phase: 'Webb', title: 'The Amazing Spider-Man 2', year: 2014, searchQuery: 'The Amazing Spider-Man 2', note: 'Electro & Gwen Stacy', tag: 'Core' },
      { part: 6, chronoOrder: 6, phase: 'MCU', title: 'Spider-Man: Homecoming', year: 2017, searchQuery: 'Spider-Man Homecoming', note: 'Vulture & Stark mentorship', tag: 'Core' },
      { part: 7, chronoOrder: 7, phase: 'Spider-Verse', title: 'Spider-Man: Into the Spider-Verse', year: 2018, searchQuery: 'Into the Spider-Verse', note: 'Miles Morales’ leap of faith', tag: 'Spin-off' },
      { part: 8, chronoOrder: 8, phase: 'MCU', title: 'Spider-Man: Far From Home', year: 2019, searchQuery: 'Spider-Man Far From Home', note: 'Mysterio’s illusion', tag: 'Core' },
      { part: 9, chronoOrder: 9, phase: 'MCU', title: 'Spider-Man: No Way Home', year: 2021, searchQuery: 'Spider-Man No Way Home', note: 'All 3 live-action Peters unite', tag: 'Core' },
      { part: 10, chronoOrder: 10, phase: 'Spider-Verse', title: 'Spider-Man: Across the Spider-Verse', year: 2023, searchQuery: 'Across the Spider-Verse', note: 'Spider-Society & Spot', tag: 'Spin-off' },
      { part: 11, chronoOrder: 11, phase: 'MCU', title: 'Spider-Man: Brand New Day', year: 2026, searchQuery: 'Spider-Man Brand New Day', note: 'New chapter after No Way Home', tag: 'Core' },
    ],
  },
  {
    id: 'xmen-universe',
    name: 'X-Men & Deadpool Timeline',
    subtitle: 'Original timeline, Days of Future Past reset, Logan & Deadpool',
    category: 'Universe',
    accent: '#eab308',
    entries: [
      { part: 5, chronoOrder: 1, phase: 'Prequels', title: 'X-Men: First Class', year: 2011, searchQuery: 'X-Men First Class', note: '1962 · Cuban Missile Crisis', tag: 'Core' },
      { part: 1, chronoOrder: 2, phase: 'Original', title: 'X-Men', year: 2000, searchQuery: 'X-Men 2000', note: 'Wolverine joins Xavier’s school', tag: 'Core' },
      { part: 2, chronoOrder: 3, phase: 'Original', title: 'X2: X-Men United', year: 2003, searchQuery: 'X2 X-Men United', note: 'Alkali Lake & Stryker', tag: 'Core' },
      { part: 3, chronoOrder: 4, phase: 'Original', title: 'X-Men: The Last Stand', year: 2006, searchQuery: 'X-Men The Last Stand', note: 'Dark Phoenix & the cure', tag: 'Core' },
      { part: 6, chronoOrder: 5, phase: 'Reset', title: 'X-Men: Days of Future Past', year: 2014, searchQuery: 'Days of Future Past', note: '1973 / 2023 timeline reset', tag: 'Core' },
      { part: 7, chronoOrder: 6, phase: 'Deadpool', title: 'Deadpool', year: 2016, searchQuery: 'Deadpool 2016', note: 'Wade Wilson’s origin', tag: 'Spin-off' },
      { part: 8, chronoOrder: 7, phase: 'Deadpool', title: 'Deadpool 2', year: 2018, searchQuery: 'Deadpool 2', note: 'Cable & X-Force', tag: 'Spin-off' },
      { part: 9, chronoOrder: 8, phase: 'Finale', title: 'Logan', year: 2017, searchQuery: 'Logan 2017', note: '2029 · Wolverine’s final stand', tag: 'Core' },
      { part: 10, chronoOrder: 9, phase: 'MCU Bridge', title: 'Deadpool & Wolverine', year: 2024, searchQuery: 'Deadpool and Wolverine', note: 'Earth-10005 meets the TVA', tag: 'Post-credits' },
    ],
  },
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
    id: 'middle-earth',
    name: 'Middle-earth: Hobbit & LOTR',
    subtitle: 'Complete 6-film journey from Erebor to Mount Doom',
    category: 'Saga',
    accent: '#f5c518',
    entries: [
      { part: 4, chronoOrder: 1, phase: 'The Hobbit', title: 'The Hobbit: An Unexpected Journey', year: 2012, searchQuery: 'Hobbit Unexpected Journey', note: 'Bilbo finds the One Ring' },
      { part: 5, chronoOrder: 2, phase: 'The Hobbit', title: 'The Hobbit: The Desolation of Smaug', year: 2013, searchQuery: 'Desolation of Smaug', note: 'Smaug awakens in Erebor' },
      { part: 6, chronoOrder: 3, phase: 'The Hobbit', title: 'The Hobbit: The Battle of the Five Armies', year: 2014, searchQuery: 'Battle of the Five Armies', note: 'War for the Lonely Mountain' },
      { part: 1, chronoOrder: 4, phase: 'LOTR', title: 'The Fellowship of the Ring', year: 2001, searchQuery: 'Fellowship of the Ring', note: 'The Fellowship forms' },
      { part: 2, chronoOrder: 5, phase: 'LOTR', title: 'The Two Towers', year: 2002, searchQuery: 'The Two Towers', note: 'Helm’s Deep & divided paths' },
      { part: 3, chronoOrder: 6, phase: 'LOTR', title: 'The Return of the King', year: 2003, searchQuery: 'Return of the King', note: 'Mount Doom & the crown' },
    ],
  },
  {
    id: 'star-wars-skywalker',
    name: 'Star Wars: Complete Skywalker Saga',
    subtitle: 'All 9 episodes plus Rogue One & Solo in story vs release order',
    category: 'Franchise',
    accent: '#38bdf8',
    entries: [
      { part: 4, chronoOrder: 1, phase: 'Prequels', title: 'Star Wars: The Phantom Menace', year: 1999, searchQuery: 'Phantom Menace', note: 'Episode I · Fall of the Republic', tag: 'Core' },
      { part: 5, chronoOrder: 2, phase: 'Prequels', title: 'Star Wars: Attack of the Clones', year: 2002, searchQuery: 'Attack of the Clones', note: 'Episode II · Clone Wars begin', tag: 'Core' },
      { part: 6, chronoOrder: 3, phase: 'Prequels', title: 'Star Wars: Revenge of the Sith', year: 2005, searchQuery: 'Revenge of the Sith', note: 'Episode III · Rise of Vader', tag: 'Core' },
      { part: 10, chronoOrder: 4, phase: 'Anthology', title: 'Solo: A Star Wars Story', year: 2018, searchQuery: 'Solo A Star Wars Story', note: 'Young Han & Chewbacca', tag: 'Spin-off' },
      { part: 8, chronoOrder: 5, phase: 'Anthology', title: 'Rogue One: A Star Wars Story', year: 2016, searchQuery: 'Rogue One', note: 'Stealing the Death Star plans', tag: 'Spin-off' },
      { part: 1, chronoOrder: 6, phase: 'Originals', title: 'Star Wars: A New Hope', year: 1977, searchQuery: 'Star Wars A New Hope', note: 'Episode IV · Rebellion sparks', tag: 'Core' },
      { part: 2, chronoOrder: 7, phase: 'Originals', title: 'The Empire Strikes Back', year: 1980, searchQuery: 'Empire Strikes Back', note: 'Episode V · Hoth & Bespin', tag: 'Core' },
      { part: 3, chronoOrder: 8, phase: 'Originals', title: 'Return of the Jedi', year: 1983, searchQuery: 'Return of the Jedi', note: 'Episode VI · Fall of the Empire', tag: 'Core' },
      { part: 7, chronoOrder: 9, phase: 'Sequels', title: 'Star Wars: The Force Awakens', year: 2015, searchQuery: 'The Force Awakens', note: 'Episode VII · Rey & Kylo Ren', tag: 'Core' },
      { part: 9, chronoOrder: 10, phase: 'Sequels', title: 'Star Wars: The Last Jedi', year: 2017, searchQuery: 'The Last Jedi', note: 'Episode VIII · Ahch-To & Crait', tag: 'Core' },
      { part: 11, chronoOrder: 11, phase: 'Sequels', title: 'Star Wars: The Rise of Skywalker', year: 2019, searchQuery: 'Rise of Skywalker', note: 'Episode IX · Exegol finale', tag: 'Core' },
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
      { part: 5, chronoOrder: 5, title: 'From the World of John Wick: Ballerina', year: 2025, searchQuery: 'Ballerina 2025', note: 'Ruska Roma spin-off', tag: 'Spin-off' },
    ],
  },
  {
    id: 'harry-potter',
    name: 'Harry Potter Complete Saga',
    subtitle: 'All 8 Hogwarts years in order',
    category: 'Saga',
    accent: '#8b5cf6',
    entries: [
      { part: 1, chronoOrder: 1, title: 'Harry Potter and the Sorcerer’s Stone', year: 2001, searchQuery: 'Harry Potter Sorcerer Stone', note: 'Year 1 · Hogwarts letter' },
      { part: 2, chronoOrder: 2, title: 'Harry Potter and the Chamber of Secrets', year: 2002, searchQuery: 'Chamber of Secrets', note: 'Year 2 · Tom Riddle’s diary' },
      { part: 3, chronoOrder: 3, title: 'Harry Potter and the Prisoner of Azkaban', year: 2004, searchQuery: 'Prisoner of Azkaban', note: 'Year 3 · Sirius Black' },
      { part: 4, chronoOrder: 4, title: 'Harry Potter and the Goblet of Fire', year: 2005, searchQuery: 'Goblet of Fire', note: 'Year 4 · Triwizard Tournament' },
      { part: 5, chronoOrder: 5, title: 'Harry Potter and the Order of the Phoenix', year: 2007, searchQuery: 'Order of the Phoenix', note: 'Year 5 · Dumbledore’s Army' },
      { part: 6, chronoOrder: 6, title: 'Harry Potter and the Half-Blood Prince', year: 2009, searchQuery: 'Half-Blood Prince', note: 'Year 6 · Horcruxes revealed' },
      { part: 7, chronoOrder: 7, title: 'Harry Potter and the Deathly Hallows – Part 1', year: 2010, searchQuery: 'Deathly Hallows Part 1', note: 'Year 7 · The hunt begins' },
      { part: 8, chronoOrder: 8, title: 'Harry Potter and the Deathly Hallows – Part 2', year: 2011, searchQuery: 'Deathly Hallows Part 2', note: 'Battle of Hogwarts' },
    ],
  },
  {
    id: 'mission-impossible',
    name: 'Mission: Impossible Saga',
    subtitle: 'Ethan Hunt’s IMF operations from 1996 to The Final Reckoning',
    category: 'Saga',
    accent: '#0ea5e9',
    entries: [
      { part: 1, chronoOrder: 1, title: 'Mission: Impossible', year: 1996, searchQuery: 'Mission Impossible 1996', note: 'Prague & Langley vault' },
      { part: 2, chronoOrder: 2, title: 'Mission: Impossible 2', year: 2000, searchQuery: 'Mission Impossible 2', note: 'Chimera virus' },
      { part: 3, chronoOrder: 3, title: 'Mission: Impossible III', year: 2006, searchQuery: 'Mission Impossible III', note: 'The Rabbit’s Foot' },
      { part: 4, chronoOrder: 4, title: 'Mission: Impossible – Ghost Protocol', year: 2011, searchQuery: 'Ghost Protocol', note: 'Burj Khalifa climb' },
      { part: 5, chronoOrder: 5, title: 'Mission: Impossible – Rogue Nation', year: 2015, searchQuery: 'Rogue Nation', note: 'The Syndicate & Ilsa Faust' },
      { part: 6, chronoOrder: 6, title: 'Mission: Impossible – Fallout', year: 2018, searchQuery: 'Mission Impossible Fallout', note: 'Kashmir & HALO jump' },
      { part: 7, chronoOrder: 7, title: 'Mission: Impossible – Dead Reckoning', year: 2023, searchQuery: 'Dead Reckoning', note: 'The Entity & the key' },
      { part: 8, chronoOrder: 8, title: 'Mission: Impossible – The Final Reckoning', year: 2025, searchQuery: 'Final Reckoning', note: 'Final confrontation' },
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
