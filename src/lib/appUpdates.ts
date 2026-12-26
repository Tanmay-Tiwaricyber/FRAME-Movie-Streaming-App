export type AppRelease = {
  version: string;
  date: string;
  title: string;
  tag: 'Latest' | 'Major' | 'Update';
  highlights: string[];
};

export const APP_INFO = {
  name: 'FRAME',
  tagline: 'Stream Films, Series & Anime with Timelines & Smart Player',
  currentVersion: 'v2.4.0',
  developer: 'Tanmay Tiwari',
  developerAlias: 'Silent Programmer',
  stack: ['Next.js 15', 'React 19', 'TypeScript', 'PWA'],
};

export const APP_VERSION_HISTORY: AppRelease[] = [
  {
    version: 'v2.4.0',
    date: 'Dec 26, 2026',
    title: 'About App, Working Trailers & Share Sheet',
    tag: 'Latest',
    highlights: [
      'Added About App section with full Version History & Developer credits (Tanmay Tiwari aka Silent Programmer)',
      'Added /api/v1/trailer YouTube resolver for real playable trailer embeds inside the movie page',
      'Upgraded Share button with native share, clipboard fallback, and WhatsApp / X / Telegram share sheet',
      'Upgraded Similar Titles on movie pages with multi-source genre & catalog matching; removed Cast and About sections',
    ],
  },
  {
    version: 'v2.3.0',
    date: 'Dec 26, 2026',
    title: 'Complete MCU & Multiverse Timelines + Skip Intro Fix',
    tag: 'Major',
    highlights: [
      'Added complete structured MCU timeline (Phase 1–6 up to Avengers: Doomsday)',
      'Added Spider-Man Complete Multiverse, X-Men & Deadpool, Middle-earth, Star Wars, Harry Potter & Mission: Impossible timelines',
      'Added Phase / Era filter pills inside Timeline detail view and clickable Timeline Cover Cards',
      'Fixed Skip Intro with introSkipped state, configurable duration (30s–120s), Auto-Skip toggle & S shortcut',
    ],
  },
  {
    version: 'v2.2.0',
    date: 'Dec 26, 2026',
    title: 'Audio Switcher, Auto-Sync Timelines & Activity Controls',
    tag: 'Major',
    highlights: [
      'Added Audio / Language switcher in Video Player (HTML5 audioTracks + dubbed/dual-audio stream filter)',
      'Added Auto-Sync & Auto-Detected Catalog Franchises on /timeline that update when new movies are added',
      'Added Clear All, Custom Clear (Watch History, Ratings, Watchlist Logs, >7d), Select Mode & per-item delete on /activity',
      'Removed static placeholder data from Activity page and streamlined mobile top navbar',
    ],
  },
  {
    version: 'v2.1.0',
    date: 'Dec 26, 2026',
    title: 'Folders, Watch Status, Subtitles, Gestures & PWA',
    tag: 'Major',
    highlights: [
      'Added Custom Watchlist Folders, Want to Watch / Watching / Completed statuses, and Spoiler-Free Notes',
      'Added Year-in-Review Watch Stats, New-Episode Alerts, and JSON Backup / Restore in Library',
      'Added Mood & Runtime Picker ("I have 90 mins") on Explore and "Because You Watched" row on Home',
      'Added Custom .vtt/.srt Subtitle Loader with sync offset, Mobile Brightness/Volume Swipes, Screen Lock & Watch Together sync links',
      'Added PWA manifest & offline service worker install support',
    ],
  },
  {
    version: 'v2.0.0',
    date: 'Dec 26, 2026',
    title: 'Continue Watching, Timeline Page & Pro Video Player',
    tag: 'Major',
    highlights: [
      'Launched /timeline page with story vs. release order and marathon queue tracking',
      'Added Continue Watching rail with auto-save & resume playback prompt',
      'Added Picture-in-Picture (PiP), Theater Mode, Sleep Timer, Up Next auto-advance & keyboard shortcuts (?)',
      'Added Surprise Me random pick and global / search shortcut',
    ],
  },
  {
    version: 'v1.0.0',
    date: '2026',
    title: 'Initial FRAME Release',
    tag: 'Update',
    highlights: [
      'Core streaming catalog for Films, Series & Anime with Home, Explore, Search, Title & Watch pages',
      'Dark & Light theme support with liquid-glass mobile dock',
    ],
  },
];
