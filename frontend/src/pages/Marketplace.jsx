import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import STATIC_LISTINGS, { PROJECT_TYPES, REGISTRIES, REGIONS } from '../data/listings';
import { useCart } from '../context/CartContext';
import { getUserListings } from '../api/client';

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

function CreditCard({ listing }) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [hovered, setHovered] = useState(false);

  const handleQuickAdd = (e) => {
    e.preventDefault(); e.stopPropagation();
    addToCart(listing, 100);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <Link to={`/credit/${listing.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          backgroundColor: C.card, borderRadius: '10px', border: `1px solid ${hovered ? C.accent : C.border}`,
          overflow: 'hidden', cursor: 'pointer', height: '100%',
          display: 'flex', flexDirection: 'column',
          transform: hovered ? 'translateY(-4px)' : 'translateY(0)',
          boxShadow: hovered ? '0 12px 24px rgba(0,0,0,0.1)' : '0 1px 3px rgba(0,0,0,0.04)',
          transition: 'all 0.25s ease',
        }}
      >
        <div style={{ height: '160px', position: 'relative', overflow: 'hidden' }}>
          {listing.image && !imgError ? (
            <img src={listing.image} alt={listing.name} onError={() => setImgError(true)}
              style={{
                width: '100%', height: '100%', objectFit: 'cover',
                transform: hovered ? 'scale(1.05)' : 'scale(1)',
                transition: 'transform 0.4s ease',
              }} />
          ) : (
            <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #1f2937, #374151)' }} />
          )}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, transparent 40%, rgba(0,0,0,0.7) 100%)' }} />
          <div style={{ position: 'absolute', top: '10px', left: '10px', display: 'flex', gap: '6px' }}>
            <span style={{
              fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '4px',
              backgroundColor: 'rgba(5,150,105,0.9)', color: '#fff',
            }}>{listing.registry}</span>
            {listing.user_listed && (
              <span style={{
                fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '4px',
                backgroundColor: 'rgba(217,119,6,0.9)', color: '#fff',
              }}>USER LISTED</span>
            )}
          </div>
          <div style={{ position: 'absolute', top: '10px', right: '10px' }}>
            <span style={{
              fontSize: '10px', fontWeight: 700, padding: '3px 8px', borderRadius: '4px',
              backgroundColor: 'rgba(0,0,0,0.5)', color: '#fff', backdropFilter: 'blur(4px)',
            }}>{listing.rating}</span>
          </div>
          <div style={{ position: 'absolute', bottom: '10px', left: '10px', right: '10px' }}>
            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.7)' }}>
              {listing.registryId} · Vintage {listing.vintage}
            </div>
          </div>
        </div>

        <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8px' }}>
            <div>
              <span style={{ fontSize: '22px', fontWeight: 800, color: C.text }}>
                {'\u20B9'}{listing.pricePerTon.toLocaleString('en-IN')}
              </span>
              <span style={{ fontSize: '12px', color: C.textTer, marginLeft: '2px' }}>/tCO2e</span>
            </div>
            <span style={{
              fontSize: '11px', fontWeight: 600, color: C.accent,
              padding: '3px 8px', backgroundColor: C.accentBg, borderRadius: '4px',
            }}>
              {listing.available >= 100000
                ? (listing.available / 100000).toFixed(1) + 'L'
                : listing.available >= 1000
                ? Math.round(listing.available / 1000) + 'K'
                : listing.available} avail
            </span>
          </div>

          <h3 style={{
            fontSize: '14px', fontWeight: 600, color: C.text, margin: '0 0 8px 0', lineHeight: 1.4,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          }}>{listing.name}</h3>

          <div style={{ fontSize: '12px', color: C.textSec, marginBottom: '2px' }}>{listing.region}</div>
          <div style={{ fontSize: '11px', color: C.textTer, marginBottom: '14px' }}>{listing.developer}</div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
            <span style={{
              fontSize: '10px', fontWeight: 600, padding: '3px 8px', borderRadius: '4px',
              backgroundColor: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0',
            }}>{listing.type}</span>
            <span style={{
              fontSize: '10px', fontWeight: 500, padding: '3px 8px', borderRadius: '4px',
              backgroundColor: C.bg, color: C.textSec, border: `1px solid ${C.border}`,
            }}>{listing.methodology.length > 14 ? listing.methodology.substring(0, 14) + '\u2026' : listing.methodology}</span>
          </div>

          <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: '12px', display: 'flex', gap: '8px', marginTop: 'auto' }}>
            <button onClick={handleQuickAdd} style={{
              flex: 1, padding: '9px', borderRadius: '6px', border: 'none',
              backgroundColor: added ? C.accentBg : C.accent, color: added ? C.accent : '#fff',
              fontSize: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: 'Inter, sans-serif',
              transition: 'all 0.15s',
            }}>
              {added ? 'Added' : 'Add 100 tCO2e'}
            </button>
            <Link to={`/verify?listingId=${listing.id}`}
              onClick={(e) => e.stopPropagation()} style={{
                padding: '9px 14px', borderRadius: '6px', border: `1px solid ${C.border}`,
                backgroundColor: C.card, color: C.textSec, fontSize: '12px', fontWeight: 600,
                textDecoration: 'none', fontFamily: 'Inter, sans-serif',
                display: 'flex', alignItems: 'center',
              }}
            >Verify</Link>
          </div>
        </div>
      </div>
    </Link>
  );
}

function FeaturedCard({ listing }) {
  const [imgError, setImgError] = useState(false);
  return (
    <Link to={`/credit/${listing.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
      <div style={{
        display: 'flex', borderRadius: '10px', overflow: 'hidden',
        backgroundColor: C.navy, height: '200px', cursor: 'pointer',
        transition: 'box-shadow 0.3s',
      }}
        onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.2)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none'; }}
      >
        <div style={{ width: '340px', position: 'relative', overflow: 'hidden', flexShrink: 0 }}>
          {listing.image && !imgError ? (
            <img src={listing.image} alt="" onError={() => setImgError(true)}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #1f2937, #374151)' }} />
          )}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, transparent 60%, #111827 100%)' }} />
        </div>
        <div style={{ flex: 1, padding: '24px 28px', display: 'flex', flexDirection: 'column', justifyContent: 'center', color: '#fff' }}>
          <div style={{ fontSize: '10px', fontWeight: 700, color: C.accent, textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '8px' }}>Featured Project</div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 8px 0', lineHeight: 1.3 }}>{listing.name}</h2>
          <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)', marginBottom: '16px' }}>
            {listing.developer} · {listing.region} · {listing.registryId}
          </div>
          <div style={{ display: 'flex', gap: '20px', alignItems: 'baseline' }}>
            <div>
              <span style={{ fontSize: '28px', fontWeight: 800 }}>{'\u20B9'}{listing.pricePerTon.toLocaleString('en-IN')}</span>
              <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)', marginLeft: '4px' }}>/tCO2e</span>
            </div>
            <span style={{ fontSize: '12px', color: C.accent, fontWeight: 600 }}>
              {listing.available >= 100000
                ? (listing.available / 100000).toFixed(1) + 'L'
                : listing.available >= 1000
                ? Math.round(listing.available / 1000) + 'K'
                : listing.available} tCO2e available
            </span>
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
  const [userListings, setUserListings] = useState([]);

  useEffect(() => {
    getUserListings('approved').then(data => {
      const mapped = (data.listings || []).map(l => ({
        id: `user-${l.id}`,
        name: l.name, developer: l.developer || '', type: l.type || '',
        registry: l.registry || '', registryId: l.registry_id || '',
        vintage: l.vintage || 2024, country: l.country || 'India', region: l.region || '',
        pricePerTon: l.price_per_ton || 0, available: l.available || 0,
        totalIssued: l.total_issued || 0, methodology: l.methodology || '',
        rating: l.rating || 'B+', verified: true,
        latitude: l.latitude, longitude: l.longitude,
        description: l.description || '', cobenefits: l.cobenefits || [], sdgs: [],
        image: l.image, projectStart: l.project_start, crediting_period: l.crediting_period,
        user_listed: true,
      }));
      setUserListings(mapped);
    }).catch(() => {});
  }, []);

  const LISTINGS = [...STATIC_LISTINGS, ...userListings];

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

  const featured = LISTINGS.find(l => l.id === 2) || LISTINGS[0];
  const typeCounts = {};
  LISTINGS.forEach(l => { typeCounts[l.type] = (typeCounts[l.type] || 0) + 1; });
  const typeChips = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]);

  const selectStyle = {
    padding: '8px 12px', borderRadius: '6px', border: `1px solid ${C.border}`,
    fontSize: '12px', fontFamily: 'Inter, sans-serif', color: C.text,
    backgroundColor: C.card, cursor: 'pointer', outline: 'none',
  };

  return (
    <div style={{ fontFamily: 'Inter, -apple-system, sans-serif' }}>
      <div style={{ backgroundColor: C.navy, padding: '40px 32px 64px', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div>
              <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#fff', margin: '0 0 10px 0', letterSpacing: '-0.5px' }}>
                Carbon Credit Marketplace
              </h1>
              <p style={{ fontSize: '15px', color: 'rgba(255,255,255,0.45)', margin: 0, maxWidth: '500px', lineHeight: 1.6 }}>
                Buy, retire, and verify carbon credits from Verra VCS and Gold Standard. Every credit AI-verified through our 5-layer engine.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '24px', marginBottom: '8px' }}>
              {[
                { value: LISTINGS.length, label: 'Projects' },
                { value: formatINR(LISTINGS.reduce((s, l) => s + l.available, 0)), label: 'Credits' },
                { value: '5-Layer', label: 'AI Verified' },
              ].map(s => (
                <div key={s.label} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#fff' }}>{s.value}</div>
                  <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.35)', marginTop: '2px' }}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1400px', margin: '-32px auto 0', padding: '0 32px', position: 'relative', zIndex: 10 }}>
        <div style={{
          backgroundColor: C.card, borderRadius: '10px', border: `1px solid ${C.border}`,
          boxShadow: '0 4px 16px rgba(0,0,0,0.08)', display: 'flex', alignItems: 'center',
          padding: '6px 6px 6px 20px', gap: '12px',
        }}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" style={{ flexShrink: 0 }}>
            <circle cx="8" cy="8" r="6" stroke={C.textTer} strokeWidth="1.5"/>
            <path d="M13 13L16 16" stroke={C.textTer} strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <input type="text" placeholder='Search projects, regions, registries...'
            value={search} onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1, border: 'none', fontSize: '14px', fontFamily: 'Inter, sans-serif',
              color: C.text, outline: 'none', padding: '12px 0', backgroundColor: 'transparent',
            }}
          />
          <div style={{ display: 'flex', gap: '8px' }}>
            <Link to="/list" style={{
              textDecoration: 'none', padding: '10px 18px', fontSize: '13px', fontWeight: 600,
              color: C.accent, fontFamily: 'Inter, sans-serif',
              border: `1px solid ${C.accent}`, borderRadius: '6px',
            }}>
              List Credits
            </Link>
            <Link to="/verify" style={{
              textDecoration: 'none', padding: '10px 18px', fontSize: '13px', fontWeight: 600,
              color: '#fff', fontFamily: 'Inter, sans-serif', backgroundColor: C.navy,
              borderRadius: '6px',
            }}>
              Verify
            </Link>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '24px 32px 0' }}>
        <FeaturedCard listing={featured} />
      </div>

      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px 32px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
          <button
            onClick={() => setTypeFilter('All Types')}
            style={{
              padding: '7px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: 600,
              border: typeFilter === 'All Types' ? `2px solid ${C.accent}` : `1px solid ${C.border}`,
              backgroundColor: typeFilter === 'All Types' ? C.accentBg : C.card,
              color: typeFilter === 'All Types' ? C.accent : C.textSec,
              cursor: 'pointer', fontFamily: 'Inter, sans-serif',
            }}
          >All ({LISTINGS.length})</button>
          {typeChips.map(([type, count]) => (
            <button key={type}
              onClick={() => setTypeFilter(typeFilter === type ? 'All Types' : type)}
              style={{
                padding: '7px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: 600,
                border: typeFilter === type ? `2px solid ${C.accent}` : `1px solid ${C.border}`,
                backgroundColor: typeFilter === type ? C.accentBg : C.card,
                color: typeFilter === type ? C.accent : C.textSec,
                cursor: 'pointer', fontFamily: 'Inter, sans-serif',
              }}
            >{type} ({count})</button>
          ))}
        </div>
      </div>

      <div style={{ backgroundColor: C.bg, padding: '0 0 60px' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 32px' }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            marginBottom: '16px', flexWrap: 'wrap', gap: '10px',
          }}>
            <div style={{ fontSize: '15px', fontWeight: 700, color: C.text }}>
              {filtered.length} Projects
              {typeFilter !== 'All Types' && <span style={{ fontWeight: 400, color: C.textSec }}> in {typeFilter}</span>}
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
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
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '16px' }}>
            {filtered.map((listing) => <CreditCard key={listing.id} listing={listing} />)}
          </div>

          {filtered.length === 0 && (
            <div style={{
              textAlign: 'center', padding: '60px 0', color: C.textTer,
              backgroundColor: C.card, borderRadius: '10px', border: `1px solid ${C.border}`,
            }}>
              <div style={{ fontSize: '15px', fontWeight: 600, marginBottom: '6px', color: C.textSec }}>No projects found</div>
              <div style={{ fontSize: '13px' }}>Try adjusting your filters.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
