import Link from 'next/link';
import { ArrowLeft, Film } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="page-wrap inner-page" style={{ minHeight: '70vh', display: 'grid', placeItems: 'center' }}>
      <div className="empty-state" style={{ maxWidth: 520, textAlign: 'center', margin: '0 auto' }}>
        <span className="section-kicker">404 • NOT FOUND</span>
        <h2 style={{ marginTop: 10 }}>This title isn’t in our catalog.</h2>
        <p>The page you’re looking for may have moved or is no longer available.</p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 20 }}>
          <Link href="/" className="jh-btn-primary is-blue">
            <ArrowLeft size={16} /> Back to Home
          </Link>
          <Link href="/explore" className="jh-btn-glass">
            <Film size={16} /> Explore Catalog
          </Link>
        </div>
      </div>
    </div>
  );
}
