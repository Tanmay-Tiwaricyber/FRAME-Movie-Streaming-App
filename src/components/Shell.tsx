'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Bell, Bookmark, Compass, Download, GitBranch, Home, Library, Moon, Search, Sun } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { SplashScreen } from '@/components/SplashScreen';

type Theme = 'dark' | 'light';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useState<Theme>('dark');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
    const onInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onInstallPrompt);
  }, []);

  useEffect(() => {
    const syncTheme = () => {
      const saved = window.localStorage.getItem('frame-theme');
      const next: Theme = saved === 'light' ? 'light' : 'dark';
      setTheme(next);
      document.documentElement.dataset.theme = next;
    };
    syncTheme();
    window.addEventListener('frame-theme-changed', syncTheme);
    window.addEventListener('storage', syncTheme);
    return () => {
      window.removeEventListener('frame-theme-changed', syncTheme);
      window.removeEventListener('storage', syncTheme);
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      if (event.key === '/' && !isInput && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        const input = searchInputRef.current;
        if (input && input.offsetParent !== null) {
          input.focus();
          input.select();
        } else {
          router.push('/search');
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [router]);

  function toggleTheme() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem('frame-theme', next);
    window.dispatchEvent(new Event('frame-theme-changed'));
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  const nav = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/explore', label: 'Explore', icon: Compass },
    { href: '/timeline', label: 'Timeline', icon: GitBranch },
    { href: '/activity', label: 'Activity', icon: Bell },
    { href: '/my-list', label: 'Library', icon: Library },
  ];

  const isTabScreen = ['/', '/explore', '/timeline', '/activity', '/my-list', '/saved', '/search'].includes(path);

  return <div className={`app-shell ${path === '/' ? 'lb-shell-home' : path === '/my-list' ? 'lb-shell-profile' : ''} ${isTabScreen ? 'ag-tab-screen' : ''}`}>
    <SplashScreen />
    <header className="rc-header">
      <div className="rc-header-inner rc-header-wrapped">
        <Link href="/" className="rc-brand" aria-label="FRAME home">
          <span className="rc-brand-mark"><img src="/frame-logo.jpg" alt="FRAME" /></span>
          <span className="rc-brand-word">FRAME</span>
        </Link>
        <nav className="rc-nav rc-nav-wrapped" aria-label="Main navigation">
          {nav.map(({ href, label }) => <Link key={href} href={href} className={`rc-nav-link ${path === href ? 'rc-nav-active' : ''}`}>{label}</Link>)}
        </nav>
        <div className="rc-header-right">
          <form className="rc-search" onSubmit={search} role="search">
            <Search size={15} strokeWidth={1.75}/><input ref={searchInputRef} value={query} onChange={event => setQuery(event.target.value)} placeholder="Search titles" aria-label="Search the catalog"/><kbd>/</kbd>
          </form>
          <button type="button" className="rc-icon-cell" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>{theme === 'dark' ? <Sun size={16} strokeWidth={1.75}/> : <Moon size={16} strokeWidth={1.75}/>}</button>
          {installPrompt && (
            <button
              type="button"
              className="rc-icon-cell ag-install-btn"
              aria-label="Install FRAME app"
              title="Install FRAME app"
              onClick={() => {
                void installPrompt.prompt().then(() => setInstallPrompt(null)).catch(() => undefined);
              }}
            >
              <Download size={15} strokeWidth={1.85} />
            </button>
          )}
          <Link href="/my-list" className="rc-icon-cell ag-avatar-pill" aria-label="Open Library" title="Library"><Bookmark size={15} strokeWidth={1.75}/></Link>
        </div>
      </div>
    </header>

    <main className="main-content">
      {children}
    </main>
    <footer className="rc-footer"><span>FRAME © 2026 · Built by Tanmay Tiwari</span><div style={{ display: 'flex', gap: '14px' }}><Link href="/my-list#about-app">About App</Link><Link href="/explore">Browse Catalog</Link></div></footer>
    <div className="ag-dock-wrap" aria-label="Quick navigation">
      <nav className="ag-dock-pill">
        {nav.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={path === href ? 'page' : undefined} className={path === href ? 'ag-dock-active' : ''}>
            <Icon size={19} strokeWidth={1.9} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
      <Link href="/search" aria-label="Search" aria-current={path === '/search' ? 'page' : undefined} className={`ag-dock-search ${path === '/search' ? 'ag-dock-active' : ''}`}>
        <Search size={20} strokeWidth={2} />
      </Link>
    </div>
  </div>;
}
