import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const location = useLocation();
  const { items } = useCart();
  const isActive = (path) => path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <header style={{
      backgroundColor: '#111827', borderBottom: '1px solid #1f2937',
      position: 'sticky', top: 0, zIndex: 100, width: '100%',
    }}>
      <div style={{
        width: '100%', padding: '0 32px', boxSizing: 'border-box',
        display: 'grid', gridTemplateColumns: '1fr auto 1fr',
        alignItems: 'center', height: '56px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/images/logo.png" alt="CX" style={{ height: '28px', width: '28px', objectFit: 'contain', borderRadius: '4px' }} />
            <span style={{ fontSize: '18px', fontWeight: 700, color: '#fff', fontFamily: 'Inter, sans-serif', letterSpacing: '-0.3px' }}>
              Carbon<span style={{ color: '#059669' }}>Xchange</span>
            </span>
          </Link>
          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)', borderLeft: '1px solid #374151', paddingLeft: '12px' }}>
            All India
          </span>
        </div>

        <nav style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {[
            { to: '/', label: 'Marketplace' },
            { to: '/verify', label: 'Verification' },
            { to: '/monitor', label: 'Monitor' },
            { to: '/list', label: 'List Credits' },
            { to: '/cart', label: 'Cart' },
          ].map((link) => (
            <Link key={link.to} to={link.to} style={{
              textDecoration: 'none', padding: '8px 20px', fontSize: '14px', fontWeight: 500,
              color: isActive(link.to) ? '#fff' : 'rgba(255,255,255,0.5)',
              fontFamily: 'Inter, sans-serif',
              borderBottom: isActive(link.to) ? '2px solid #059669' : '2px solid transparent',
            }}>
              {link.label}
              {link.to === '/cart' && items.length > 0 && (
                <span style={{
                  fontSize: '10px', fontWeight: 700, padding: '1px 5px', borderRadius: '3px',
                  backgroundColor: '#059669', color: '#fff', marginLeft: '6px',
                }}>
                  {items.length}
                </span>
              )}
            </Link>
          ))}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '50%',
            backgroundColor: '#1f2937', border: '1px solid #374151',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="rgba(255,255,255,0.6)">
              <circle cx="8" cy="5" r="3"/>
              <path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6"/>
            </svg>
          </div>
        </div>
      </div>
    </header>
  );
}
