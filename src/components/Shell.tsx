'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Bell, Bookmark, Compass, Home, Library, Menu, Moon, Search, Sun, X } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { SplashScreen } from '@/components/SplashScreen';

type Theme = 'dark' | 'light';

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [theme, setTheme] = useState<Theme>('dark');

  useEffect(() => {
    const saved = window.localStorage.getItem('frame-theme');
    const next: Theme = saved === 'light' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
  }, []);

  function toggleTheme() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem('frame-theme', next);
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/search?q=${encodeURIComponent(q)}`);
    setOpen(false);
  }

  const nav = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/explore', label: 'Explore', icon: Compass },
    { href: '/activity', label: 'Activity', icon: Bell },
    { href: '/my-list', label: 'Library', icon: Library },
  ];
  const mobileNav = [...nav, { href: '/search', label: 'Search', icon: Search }];

  const isTabScreen = ['/', '/explore', '/activity', '/my-list', '/saved', '/search'].includes(path);

  return <div className={`app-shell ${path === '/' ? 'lb-shell-home' : path === '/my-list' ? 'lb-shell-profile' : ''} ${isTabScreen ? 'ag-tab-screen' : ''}`}>
    <SplashScreen />
    <header className="rc-header">
      <div className="rc-header-inner">
        <Link href="/" className="rc-brand" aria-label="FRAME home">
          <span className="rc-brand-mark"><img src="/frame-logo.jpg" alt="FRAME" /></span>
          <span className="rc-brand-word">FRAME</span>
        </Link>
        <nav className="rc-nav" aria-label="Main navigation">
          {nav.map(({ href, label }) => <Link key={href} href={href} className={`rc-nav-link ${path === href ? 'rc-nav-active' : ''}`}>{label}</Link>)}
        </nav>
        <div className="rc-header-right">
          <form className="rc-search" onSubmit={search} role="search">
            <Search size={15} strokeWidth={1.75}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search titles" aria-label="Search the catalog"/><kbd>/</kbd>
          </form>
          <button type="button" className="rc-icon-cell" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>{theme === 'dark' ? <Sun size={16} strokeWidth={1.75}/> : <Moon size={16} strokeWidth={1.75}/>}</button>
          <Link href="/my-list" className="rc-icon-cell ag-avatar-pill" aria-label="Open Library" title="Library"><Bookmark size={15} strokeWidth={1.75}/></Link>
          <button type="button" className={`rc-icon-cell rc-mobile-toggle ${open ? 'is-open' : ''}`} onClick={() => setOpen(value => !value)} aria-label={open ? 'Close menu' : 'Open menu'}>{open ? <X size={17} strokeWidth={1.75}/> : <Menu size={17} strokeWidth={1.75}/>}</button>
        </div>
      </div>
    </header>

    {open && <div className="rc-mobile-menu">
      <nav aria-label="Mobile navigation">{mobileNav.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={() => setOpen(false)} className={`rc-mobile-link ${path === href ? 'rc-mobile-active' : ''}`}><Icon size={17} strokeWidth={1.75}/><span>{label}</span></Link>)}</nav>
      <form className="rc-search rc-mobile-search" onSubmit={search} role="search"><Search size={15} strokeWidth={1.75}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search titles" aria-label="Search the catalog"/><button type="submit">Go</button></form>
    </div>}

    <main className="main-content">
      {children}
    </main>
    <footer className="rc-footer"><span>FRAME © 2026</span><Link href="/explore">Browse Catalog</Link></footer>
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
