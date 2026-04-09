import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import LISTINGS from '../data/listings';
import { useCart } from '../context/CartContext';

const C = {
  navy: '#1a2332', green: '#00b865', greenBg: '#e6f9ef',
  text: '#091e42', textSec: '#505f79', textTer: '#8993a4',
  border: '#e4e8ee', bg: '#f4f5f7', card: '#fff', red: '#d63031',
};

const TYPE_GRADIENTS = {
  'REDD+': 'linear-gradient(135deg, #065f46, #059669, #34d399)',
  'Solar': 'linear-gradient(135deg, #92400e, #d97706, #fcd34d)',
  'Wind': 'linear-gradient(135deg, #1e3a5f, #2563eb, #60a5fa)',
  'Mangrove': 'linear-gradient(135deg, #134e4a, #0d9488, #5eead4)',
  'Afforestation': 'linear-gradient(135deg, #14532d, #16a34a, #86efac)',
  'Cookstove': 'linear-gradient(135deg, #7f1d1d, #dc2626, #fca5a5)',
  'Biogas': 'linear-gradient(135deg, #365314, #65a30d, #bef264)',
  'Clean Water': 'linear-gradient(135deg, #0c4a6e, #0284c7, #7dd3fc)',
};

export default function CreditDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const listing = LISTINGS.find((l) => l.id === Number(id));
  const [tons, setTons] = useState(100);
  const [added, setAdded] = useState(false);
  const [imgError, setImgError] = useState(false);

  if (!listing) {
    return (
      <div style={{ maxWidth: '800px', margin: '60px auto', textAlign: 'center' }}>
        <h2 style={{ color: C.text }}>Credit not found</h2>
        <Link to="/" style={{ color: C.green }}>Back to marketplace</Link>
      </div>
    );
  }

  const handleAdd = () => {
    if (tons > 0) { addToCart(listing, tons); setAdded(true); setTimeout(() => setAdded(false), 2000); }
  };

  const total = tons * listing.pricePerTon;
  const similar = LISTINGS.filter((l) => l.type === listing.type && l.id !== listing.id).slice(0, 3);
  const gradient = TYPE_GRADIENTS[listing.type] || TYPE_GRADIENTS['REDD+'];

  return (
    <div style={{ backgroundColor: C.bg, minHeight: '100vh' }}>
      <div style={{ backgroundColor: C.card, borderBottom: `1px solid ${C.border}`, padding: '10px 0' }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '0 24px', fontSize: '13px', color: C.textTer }}>
          <Link to="/" style={{ color: C.green, textDecoration: 'none' }}>Marketplace</Link>
          {' > '}
          <span style={{ color: C.textSec }}>{listing.type}</span>
          {' > '}
          <span style={{ color: C.text }}>{listing.name}</span>
        </div>
      </div>

      <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '24px' }}>
        <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              backgroundColor: C.card, borderRadius: '8px', border: `1px solid ${C.border}`,
              overflow: 'hidden', marginBottom: '16px',
            }}>
              <div style={{
                height: '220px', position: 'relative', overflow: 'hidden', background: gradient,
              }}>
                {listing.image && !imgError && (
                  <img
                    src={listing.image}
                    alt={listing.name}
                    onError={() => setImgError(true)}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', position: 'absolute', inset: 0 }}
                  />
                )}
                <div style={{
                  position: 'absolute', inset: 0,
                  background: listing.image && !imgError
                    ? 'linear-gradient(to bottom, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.5) 100%)'
                    : 'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.15) 100%)',
                }} />
                <div style={{
                  position: 'absolute', bottom: '20px', left: '24px', display: 'flex', gap: '8px', flexWrap: 'wrap',
                }}>
                  {[
                    'Verified', listing.registry, `Rating: ${listing.rating}`, `Vintage ${listing.vintage}`,
                  ].map((badge) => (
                    <span key={badge} style={{
                      fontSize: '11px', fontWeight: 600, padding: '4px 10px', borderRadius: '4px',
                      backgroundColor: 'rgba(255,255,255,0.2)', color: '#fff', backdropFilter: 'blur(4px)',
                    }}>
                      {badge}
                    </span>
                  ))}
                </div>
              </div>

              <div style={{ padding: '24px' }}>
                <h1 style={{ fontSize: '22px', fontWeight: 800, color: C.text, margin: '0 0 8px 0' }}>
                  {listing.name}
                </h1>
                <p style={{ fontSize: '14px', color: C.textSec, margin: '0 0 4px 0' }}>
                  by <strong>{listing.developer}</strong>
                </p>
                <p style={{ fontSize: '13px', color: C.textTer, margin: '0 0 20px 0' }}>
                  {listing.region}, India
                </p>

                <p style={{ fontSize: '14px', color: C.textSec, lineHeight: 1.7, margin: '0 0 24px 0' }}>
                  {listing.description}
                </p>

                <div style={{
                  display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1px',
                  backgroundColor: C.border, borderRadius: '6px', overflow: 'hidden', marginBottom: '20px',
                }}>
                  {[
                    { label: 'Project Type', value: listing.type },
                    { label: 'Methodology', value: listing.methodology },
                    { label: 'Registry ID', value: listing.registryId },
                    { label: 'Total Issued', value: listing.totalIssued.toLocaleString('en-IN') + ' tCO2e' },
                    { label: 'Available', value: listing.available.toLocaleString('en-IN') + ' tCO2e' },
                    { label: 'Crediting Period', value: listing.crediting_period || 'N/A' },
                    { label: 'Location', value: listing.region },
                    { label: 'Coordinates', value: `${listing.latitude}°N, ${listing.longitude}°E` },
                    { label: 'Project Start', value: listing.projectStart ? new Date(listing.projectStart).getFullYear() : 'N/A' },
                  ].map((d) => (
                    <div key={d.label} style={{ backgroundColor: C.card, padding: '14px 16px' }}>
                      <div style={{ fontSize: '11px', color: C.textTer, fontWeight: 500, marginBottom: '3px' }}>{d.label}</div>
                      <div style={{ fontSize: '13px', color: C.text, fontWeight: 600 }}>{d.value}</div>
                    </div>
                  ))}
                </div>

                {listing.sdgs && listing.sdgs.length > 0 && (
                  <div style={{ marginBottom: '20px' }}>
                    <h3 style={{ fontSize: '14px', fontWeight: 700, color: C.text, margin: '0 0 10px 0' }}>
                      Sustainable Development Goals
                    </h3>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {listing.sdgs.map((sdg) => (
                        <span key={sdg} style={{
                          width: '36px', height: '36px', borderRadius: '4px',
                          backgroundColor: C.navy, color: '#fff',
                          fontSize: '13px', fontWeight: 700,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>{sdg}</span>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h3 style={{ fontSize: '14px', fontWeight: 700, color: C.text, margin: '0 0 10px 0' }}>Co-Benefits</h3>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {listing.cobenefits.map((cb) => (
                      <span key={cb} style={{
                        fontSize: '12px', padding: '5px 14px', borderRadius: '20px',
                        backgroundColor: C.greenBg, color: '#166534', fontWeight: 500,
                      }}>{cb}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {similar.length > 0 && (
              <div style={{
                backgroundColor: C.card, borderRadius: '8px', border: `1px solid ${C.border}`, padding: '20px',
              }}>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: C.text, margin: '0 0 16px 0' }}>
                  Similar {listing.type} Projects
                </h3>
                <div style={{ display: 'flex', gap: '12px' }}>
                  {similar.map((s) => (
                    <Link key={s.id} to={`/credit/${s.id}`} style={{
                      textDecoration: 'none', flex: 1,
                      border: `1px solid ${C.border}`, borderRadius: '6px', padding: '14px',
                    }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: C.text, marginBottom: '4px' }}>{s.name}</div>
                      <div style={{ fontSize: '12px', color: C.textTer, marginBottom: '8px' }}>{s.region}</div>
                      <div style={{ fontSize: '16px', fontWeight: 800, color: C.green }}>
                        ₹{s.pricePerTon.toLocaleString('en-IN')}<span style={{ fontSize: '11px', color: C.textTer }}>/tCO2e</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div style={{ width: '320px', flexShrink: 0 }}>
            <div style={{
              backgroundColor: C.card, borderRadius: '8px', border: `1px solid ${C.border}`,
              padding: '24px', position: 'sticky', top: '72px',
            }}>
              <div style={{ fontSize: '28px', fontWeight: 800, color: C.text, marginBottom: '2px' }}>
                ₹{listing.pricePerTon.toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: '13px', color: C.textTer, marginBottom: '20px' }}>per tonne CO2e</div>

              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: C.textSec, marginBottom: '6px' }}>
                Quantity (tCO2e)
              </label>
              <input
                type="number" value={tons}
                onChange={(e) => setTons(Math.min(listing.available, Math.max(1, parseInt(e.target.value) || 0)))}
                min="1" max={listing.available}
                style={{
                  width: '100%', padding: '10px 12px', borderRadius: '4px',
                  border: `1px solid ${C.border}`, fontSize: '14px',
                  fontFamily: 'Inter, sans-serif', boxSizing: 'border-box', marginBottom: '10px', outline: 'none',
                }}
              />

              <div style={{ display: 'flex', gap: '6px', marginBottom: '16px' }}>
                {[100, 500, 1000, 5000, 10000].map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setTons(preset)}
                    style={{
                      flex: 1, padding: '6px', borderRadius: '4px',
                      border: `1px solid ${tons === preset ? C.green : C.border}`,
                      backgroundColor: tons === preset ? C.greenBg : '#fff',
                      color: tons === preset ? '#166534' : C.textTer,
                      fontSize: '11px', fontWeight: 600, cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                    }}
                  >{preset >= 1000 ? preset / 1000 + 'k' : preset}</button>
                ))}
              </div>

              <div style={{
                display: 'flex', justifyContent: 'space-between',
                padding: '14px 0', borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`,
                marginBottom: '16px',
              }}>
                <span style={{ fontSize: '14px', color: C.textSec }}>Total</span>
                <span style={{ fontSize: '20px', fontWeight: 800, color: C.text }}>
                  ₹{total.toLocaleString('en-IN')}
                </span>
              </div>

              <button
                onClick={handleAdd}
                style={{
                  width: '100%', padding: '12px', borderRadius: '4px', border: 'none',
                  backgroundColor: added ? C.greenBg : C.green,
                  color: added ? '#166534' : '#fff',
                  fontSize: '14px', fontWeight: 700, cursor: 'pointer',
                  fontFamily: 'Inter, sans-serif', marginBottom: '8px', transition: 'all 0.15s',
                }}
              >{added ? 'Added to Cart!' : 'Add to Cart'}</button>

              <button
                onClick={() => { handleAdd(); navigate('/cart'); }}
                style={{
                  width: '100%', padding: '12px', borderRadius: '4px',
                  border: `1px solid ${C.border}`, backgroundColor: '#fff',
                  color: C.text, fontSize: '14px', fontWeight: 600,
                  cursor: 'pointer', fontFamily: 'Inter, sans-serif',
                }}
              >Buy Now</button>

              <Link
                to={`/verify?project=${encodeURIComponent(listing.name)}&registry=${listing.registryId}`}
                style={{
                  display: 'block', textAlign: 'center', marginTop: '16px',
                  fontSize: '12px', color: C.green, textDecoration: 'none', fontWeight: 600,
                }}
              >Run AI Verification on this project</Link>

              <div style={{
                marginTop: '20px', padding: '12px', backgroundColor: C.bg, borderRadius: '6px',
                fontSize: '11px', color: C.textTer, lineHeight: 1.6,
              }}>
                All credits are registry-verified and include retirement certificates.
                Prices in INR. GST applicable. Transactions processed within 2-3 business days.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
