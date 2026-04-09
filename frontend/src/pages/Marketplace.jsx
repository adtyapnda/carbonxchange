import { useState } from 'react';
import { Link } from 'react-router-dom';
import LISTINGS, { PROJECT_TYPES, REGISTRIES, REGIONS } from '../data/listings';
import { useCart } from '../context/CartContext';

const C = {
  navy: '#111827', text: '#1f2937', textSec: '#6b7280', textTer: '#9ca3af',
  border: '#e5e7eb', bg: '#f9fafb', card: '#fff', accent: '#059669', accentBg: '#ecfdf5',
  danger: '#dc2626',
};

function formatINR(amount) {
  if (amount >= 10000000) return '\u20B9' + (amount / 10000000).toFixed(1) + ' Cr';
  if (amount >= 100000) return '\u20B9' + (amount / 100000).toFixed(1) + ' L';
  if (amount >= 1000) return '\u20B9' + (amount / 1000).toFixed(0) + 'K';
  return '\u20B9' + amount;
}

function ProjectImage({ listing, height = 160 }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div style={{
      height: `${height}px`, position: 'relative', overflow: 'hidden',
      backgroundColor: '#1f2937',
    }}>
      {listing.image && !imgError && (
        <img src={listing.image} alt={listing.name} onError={() => setImgError(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', inset: 0 }} />
      )}
      <div style={{
        position: 'absolute', inset: 0,
        background: listing.image && !imgError
          ? 'linear-gradient(to bottom, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0.55) 100%)'
          : 'linear-gradient(to bottom, rgba(31,41,55,0.8) 0%, rgba(17,24,39,0.95) 100%)',
      }} />
      <div style={{
        position: 'absolute', inset: 0, padding: '10px 12px',
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{
            fontSize: '10px', fontWeight: 600, padding: '2px 7px', borderRadius: '3px',
            backgroundColor: 'rgba(255,255,255,0.15)', color: '#fff', fontFamily: 'monospace',
          }}>{listing.registry}</span>
          <span style={{
            fontSize: '10px', fontWeight: 600, padding: '2px 7px', borderRadius: '3px',
            backgroundColor: 'rgba(255,255,255,0.15)', color: '#fff', fontFamily: 'monospace',
          }}>{listing.rating}</span>
        </div>
        <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.6)', fontFamily: 'monospace' }}>
          {listing.registryId} · {listing.vintage}
        </div>
      </div>
    </div>
  );
}

function CreditCard({ listing }) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);

  const handleQuickAdd = (e) => {
    e.preventDefault(); e.stopPropagation();
    addToCart(listing, 100);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <Link to={`/credit/${listing.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
      <div style={{
        backgroundColor: C.card, borderRadius: '6px', border: `1px solid ${C.border}`,
        overflow: 'hidden', transition: 'box-shadow 0.2s', cursor: 'pointer',
      }}
        onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.08)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none'; }}
      >
        <ProjectImage listing={listing} height={140} />

        <div style={{ padding: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '6px' }}>
            <div>
              <span style={{ fontSize: '18px', fontWeight: 700, color: C.text, fontFamily: 'monospace' }}>
                {'\u20B9'}{listing.pricePerTon.toLocaleString('en-IN')}
              </span>
              <span style={{ fontSize: '11px', color: C.textTer, marginLeft: '2px' }}>/tCO2e</span>
            </div>
            <span style={{
              fontSize: '10px', fontWeight: 600, color: C.accent, fontFamily: 'monospace',
              padding: '2px 6px', backgroundColor: C.accentBg, borderRadius: '3px',
            }}>
              {listing.available >= 100000
                ? (listing.available / 100000).toFixed(1) + 'L'
                : listing.available >= 1000
                ? Math.round(listing.available / 1000) + 'K'
                : listing.available} avail
            </span>
          </div>

          <h3 style={{
            fontSize: '13px', fontWeight: 600, color: C.text, margin: '0 0 6px 0', lineHeight: 1.35,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          }}>{listing.name}</h3>

          <div style={{ fontSize: '12px', color: C.textSec, marginBottom: '2px' }}>{listing.region}</div>
          <div style={{ fontSize: '11px', color: C.textTer, marginBottom: '12px' }}>{listing.developer}</div>

          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginBottom: '12px' }}>
            <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '3px', backgroundColor: C.bg, color: C.textSec, border: `1px solid ${C.border}` }}>
              {listing.type}
            </span>
            <span style={{ fontSize: '10px', padding: '2px 6px', borderRadius: '3px', backgroundColor: C.bg, color: C.textSec, border: `1px solid ${C.border}`, fontFamily: 'monospace' }}>
              {listing.methodology.length > 12 ? listing.methodology.substring(0, 12) + '\u2026' : listing.methodology}
            </span>
          </div>

          <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: '10px', display: 'flex', gap: '8px' }}>
            <button onClick={handleQuickAdd} style={{
              flex: 1, padding: '7px', borderRadius: '4px', border: 'none',
              backgroundColor: added ? C.accentBg : C.navy, color: added ? C.accent : '#fff',
              fontSize: '12px', fontWeight: 600, cursor: 'pointer', fontFamily: 'Inter, sans-serif',
              transition: 'all 0.15s',
            }}>
              {added ? 'Added' : 'Add 100 tCO2e'}
            </button>
            <Link to={`/verify?listingId=${listing.id}`}
              onClick={(e) => e.stopPropagation()} style={{
                padding: '7px 12px', borderRadius: '4px', border: `1px solid ${C.border}`,
                backgroundColor: C.card, color: C.textSec, fontSize: '12px', fontWeight: 600,
                textDecoration: 'none', fontFamily: 'Inter, sans-serif',
              }}
            >Verify</Link>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function Marketplace() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All Types');
  const [registryFilter, setRegistryFilter] = useState('All Registries');
  const [regionFilter, setRegionFilter] = useState('All Regions');
  const [sortBy, setSortBy] = useState('price-asc');

  let filtered = LISTINGS.filter((l) => {
    const matchesSearch = !search ||
      l.name.toLowerCase().includes(search.toLowerCase()) ||
      l.developer.toLowerCase().includes(search.toLowerCase()) ||
      l.region.toLowerCase().includes(search.toLowerCase()) ||
      l.registryId.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === 'All Types' || l.type === typeFilter;
    const matchesRegistry = registryFilter === 'All Registries' || l.registry === registryFilter;
    const matchesRegion = regionFilter === 'All Regions' || l.region.includes(regionFilter);
    return matchesSearch && matchesType && matchesRegistry && matchesRegion;
  });

  filtered.sort((a, b) => {
    switch (sortBy) {
      case 'price-asc': return a.pricePerTon - b.pricePerTon;
      case 'price-desc': return b.pricePerTon - a.pricePerTon;
      case 'available': return b.available - a.available;
      case 'vintage': return b.vintage - a.vintage;
      default: return 0;
    }
  });

  const selectStyle = {
    padding: '8px 12px', borderRadius: '4px', border: `1px solid ${C.border}`,
    fontSize: '12px', fontFamily: 'Inter, sans-serif', color: C.text,
    backgroundColor: C.card, cursor: 'pointer', outline: 'none',
  };

  return (
    <div style={{ fontFamily: 'Inter, -apple-system, sans-serif' }}>
      <div style={{ backgroundColor: C.navy, padding: '40px 32px 60px', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <h1 style={{ fontSize: '26px', fontWeight: 700, color: '#fff', margin: '0 0 8px 0', letterSpacing: '-0.3px' }}>
            Carbon Credit Marketplace
          </h1>
          <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.4)', margin: 0, maxWidth: '500px' }}>
            Buy, retire, and verify carbon credits from Verra VCS and Gold Standard. Every credit AI-verified.
          </p>
        </div>
      </div>

      <div style={{ maxWidth: '1000px', margin: '-24px auto 0', padding: '0 32px', position: 'relative', zIndex: 10 }}>
        <div style={{
          backgroundColor: C.card, borderRadius: '6px', border: `1px solid ${C.border}`,
          boxShadow: '0 2px 12px rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center',
          padding: '4px 4px 4px 16px', gap: '12px',
        }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
            <circle cx="7" cy="7" r="5" stroke={C.textTer} strokeWidth="1.5"/>
            <path d="M11 11L14 14" stroke={C.textTer} strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <input type="text" placeholder='Search projects, regions, registries...'
            value={search} onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1, border: 'none', fontSize: '13px', fontFamily: 'Inter, sans-serif',
              color: C.text, outline: 'none', padding: '10px 0', backgroundColor: 'transparent',
            }}
          />
          <Link to="/verify" style={{
            textDecoration: 'none', padding: '8px 14px', fontSize: '12px', fontWeight: 600,
            color: C.card, fontFamily: 'Inter, sans-serif', backgroundColor: C.navy,
            borderRadius: '4px',
          }}>
            Verify Credits
          </Link>
        </div>
      </div>

      <div style={{ height: '24px' }} />

      <div style={{ backgroundColor: C.bg, padding: '20px 0 60px' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 32px' }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            marginBottom: '16px', flexWrap: 'wrap', gap: '10px',
          }}>
            <div style={{ fontSize: '14px', fontWeight: 600, color: C.text }}>
              {filtered.length} Projects
              {typeFilter !== 'All Types' && <span style={{ fontWeight: 400, color: C.textSec }}> in {typeFilter}</span>}
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={selectStyle}>
                {PROJECT_TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
              <select value={registryFilter} onChange={(e) => setRegistryFilter(e.target.value)} style={selectStyle}>
                {REGISTRIES.map((r) => <option key={r}>{r}</option>)}
              </select>
              <select value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} style={selectStyle}>
                {REGIONS.map((r) => <option key={r}>{r}</option>)}
              </select>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={selectStyle}>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="available">Most Available</option>
                <option value="vintage">Newest Vintage</option>
              </select>
              {typeFilter !== 'All Types' && (
                <button onClick={() => setTypeFilter('All Types')} style={{
                  ...selectStyle, color: C.textSec, fontWeight: 600,
                }}>Clear filter</button>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px' }}>
            {filtered.map((listing) => <CreditCard key={listing.id} listing={listing} />)}
          </div>

          {filtered.length === 0 && (
            <div style={{
              textAlign: 'center', padding: '60px 0', color: C.textTer,
              backgroundColor: C.card, borderRadius: '6px', border: `1px solid ${C.border}`,
            }}>
              <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '4px', color: C.textSec }}>No projects found</div>
              <div style={{ fontSize: '13px' }}>Try adjusting your filters.</div>
            </div>
          )}
        </div>
      </div>

      <div style={{ backgroundColor: C.navy, padding: '32px 24px', textAlign: 'center' }}>
        <div style={{
          display: 'flex', justifyContent: 'center', gap: '40px', flexWrap: 'wrap',
          maxWidth: '900px', margin: '0 auto',
        }}>
          {[
            { value: LISTINGS.length, label: 'Active Projects' },
            { value: formatINR(LISTINGS.reduce((s, l) => s + l.available, 0)), label: 'Credits Available' },
            { value: new Set(LISTINGS.map((l) => l.region.split(', ').pop())).size, label: 'Indian States' },
          ].map((stat) => (
            <div key={stat.label}>
              <div style={{ fontSize: '22px', fontWeight: 700, color: '#fff', fontFamily: 'monospace' }}>{stat.value}</div>
              <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)', marginTop: '2px' }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
