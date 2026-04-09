import { useState, useEffect } from 'react';
import { createListing, getUserListings, verifyListing, deleteListing } from '../api/client';

const C = {
  navy: '#111827', text: '#111827', textSec: '#4b5563', textTer: '#6b7280',
  border: '#d1d5db', bg: '#f3f4f6', card: '#fff',
  accent: '#166534', accentBg: '#f0fdf4',
  warn: '#92400e', warnBg: '#fffbeb',
  danger: '#991b1b', dangerBg: '#fef2f2',
};

const INITIAL = {
  name: '', developer: '', type: 'Solar', registry: 'Verra VCS', registry_id: '',
  vintage: 2024, country: 'India', region: '', price_per_ton: '',
  available: '', total_issued: '', methodology: '', latitude: '', longitude: '',
  description: '', cobenefits: '', project_start: '', crediting_period: '',
  seller_name: '', seller_email: '',
};

const PROJECT_TYPES = ['Solar', 'Wind', 'REDD+', 'Afforestation', 'Mangrove', 'Cookstove', 'Biogas', 'Clean Transport', 'Clean Industry', 'Clean Water', 'Other'];

const inputStyle = {
  width: '100%', padding: '10px 12px', borderRadius: '4px', border: `1px solid ${C.border}`,
  fontSize: '14px', fontFamily: 'Inter, sans-serif', color: C.text, boxSizing: 'border-box',
  outline: 'none', backgroundColor: '#fff',
};

const labelStyle = { fontSize: '12px', fontWeight: 600, color: C.textSec, marginBottom: '4px', display: 'block' };

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: '14px' }}>
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  );
}

export default function ListCredits() {
  const [form, setForm] = useState(INITIAL);
  const [listings, setListings] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [verifyingId, setVerifyingId] = useState(null);
  const [success, setSuccess] = useState('');
  const [tab, setTab] = useState('form');

  const fetchListings = async () => {
    try {
      const data = await getUserListings();
      setListings(data.listings || []);
    } catch (e) { console.error(e); }
  };

  useEffect(() => { fetchListings(); }, []);

  const handleChange = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        price_per_ton: parseFloat(form.price_per_ton) || 0,
        available: parseFloat(form.available) || 0,
        total_issued: parseFloat(form.total_issued) || 0,
        latitude: parseFloat(form.latitude) || null,
        longitude: parseFloat(form.longitude) || null,
        vintage: parseInt(form.vintage) || 2024,
        cobenefits: form.cobenefits.split(',').map(s => s.trim()).filter(Boolean),
      };
      await createListing(payload);
      setSuccess('Listing submitted! It will be verified before appearing on the marketplace.');
      setForm(INITIAL);
      setTab('listings');
      await fetchListings();
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (id) => {
    setVerifyingId(id);
    try {
      const result = await verifyListing(id);
      setSuccess(`Verification complete: Score ${result.score}/100 — ${result.status}`);
      await fetchListings();
    } catch (e) { console.error(e); }
    finally { setVerifyingId(null); }
  };

  const handleDelete = async (id) => {
    await deleteListing(id);
    await fetchListings();
  };

  return (
    <div style={{ backgroundColor: C.bg, minHeight: '100vh' }}>
      <div style={{ backgroundColor: C.navy, padding: '32px', color: '#fff' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 6px 0' }}>List Carbon Credits</h1>
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)', margin: 0 }}>
            Submit your carbon credit project for verification and listing on the marketplace.
          </p>
        </div>
      </div>

      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '24px 32px' }}>
        {success && (
          <div style={{
            padding: '12px 16px', backgroundColor: C.accentBg, borderRadius: '4px',
            color: C.accent, fontSize: '13px', marginBottom: '16px', border: '1px solid #a7f3d0',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          }}>
            <span>{success}</span>
            <button onClick={() => setSuccess('')} style={{ border: 'none', background: 'none', color: C.accent, cursor: 'pointer', fontWeight: 600 }}>x</button>
          </div>
        )}

        <div style={{ display: 'flex', gap: '0', marginBottom: '24px', borderBottom: `1px solid ${C.border}` }}>
          {[{ id: 'form', label: 'New Listing' }, { id: 'listings', label: `My Listings (${listings.length})` }].map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              padding: '12px 24px', border: 'none', backgroundColor: 'transparent',
              color: tab === t.id ? C.text : C.textTer, fontSize: '14px',
              fontWeight: tab === t.id ? 700 : 500, fontFamily: 'Inter, sans-serif',
              cursor: 'pointer', borderBottom: tab === t.id ? `2px solid ${C.accent}` : '2px solid transparent',
              marginBottom: '-1px',
            }}>{t.label}</button>
          ))}
        </div>

        {tab === 'form' && (
          <form onSubmit={handleSubmit} style={{ backgroundColor: C.card, borderRadius: '6px', border: `1px solid ${C.border}`, padding: '28px' }}>
            <h2 style={{ fontSize: '16px', fontWeight: 700, color: C.text, margin: '0 0 20px 0' }}>Project Details</h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 20px' }}>
              <Field label="Project Name *">
                <input required value={form.name} onChange={e => handleChange('name', e.target.value)} style={inputStyle} placeholder="e.g. Sundarbans Mangrove Restoration" />
              </Field>
              <Field label="Developer / Organization *">
                <input required value={form.developer} onChange={e => handleChange('developer', e.target.value)} style={inputStyle} placeholder="Your organization name" />
              </Field>
              <Field label="Project Type">
                <select value={form.type} onChange={e => handleChange('type', e.target.value)} style={inputStyle}>
                  {PROJECT_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Registry">
                <select value={form.registry} onChange={e => handleChange('registry', e.target.value)} style={inputStyle}>
                  <option>Verra VCS</option>
                  <option>Gold Standard</option>
                  <option>ACR</option>
                  <option>Other</option>
                </select>
              </Field>
              <Field label="Registry ID">
                <input value={form.registry_id} onChange={e => handleChange('registry_id', e.target.value)} style={inputStyle} placeholder="e.g. VCS-5577" />
              </Field>
              <Field label="Methodology">
                <input value={form.methodology} onChange={e => handleChange('methodology', e.target.value)} style={inputStyle} placeholder="e.g. VM0033, ACM0002" />
              </Field>
              <Field label="Vintage Year">
                <input type="number" value={form.vintage} onChange={e => handleChange('vintage', e.target.value)} style={inputStyle} />
              </Field>
              <Field label="Region">
                <input value={form.region} onChange={e => handleChange('region', e.target.value)} style={inputStyle} placeholder="e.g. Maharashtra, India" />
              </Field>
            </div>

            <h2 style={{ fontSize: '16px', fontWeight: 700, color: C.text, margin: '24px 0 16px 0' }}>Credits & Pricing</h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0 20px' }}>
              <Field label="Price per tCO2e (INR) *">
                <input required type="number" value={form.price_per_ton} onChange={e => handleChange('price_per_ton', e.target.value)} style={inputStyle} placeholder="e.g. 850" />
              </Field>
              <Field label="Available Credits (tCO2e) *">
                <input required type="number" value={form.available} onChange={e => handleChange('available', e.target.value)} style={inputStyle} placeholder="e.g. 50000" />
              </Field>
              <Field label="Total Issued (tCO2e)">
                <input type="number" value={form.total_issued} onChange={e => handleChange('total_issued', e.target.value)} style={inputStyle} placeholder="e.g. 100000" />
              </Field>
            </div>

            <h2 style={{ fontSize: '16px', fontWeight: 700, color: C.text, margin: '24px 0 16px 0' }}>Location</h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0 20px' }}>
              <Field label="Latitude">
                <input type="number" step="any" value={form.latitude} onChange={e => handleChange('latitude', e.target.value)} style={inputStyle} placeholder="e.g. 21.94" />
              </Field>
              <Field label="Longitude">
                <input type="number" step="any" value={form.longitude} onChange={e => handleChange('longitude', e.target.value)} style={inputStyle} placeholder="e.g. 88.89" />
              </Field>
              <Field label="Country">
                <input value={form.country} onChange={e => handleChange('country', e.target.value)} style={inputStyle} />
              </Field>
            </div>

            <h2 style={{ fontSize: '16px', fontWeight: 700, color: C.text, margin: '24px 0 16px 0' }}>Additional Info</h2>

            <Field label="Description">
              <textarea value={form.description} onChange={e => handleChange('description', e.target.value)}
                style={{ ...inputStyle, minHeight: '100px', resize: 'vertical' }}
                placeholder="Describe the project, methodology, and impact..." />
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 20px' }}>
              <Field label="Co-benefits (comma-separated)">
                <input value={form.cobenefits} onChange={e => handleChange('cobenefits', e.target.value)} style={inputStyle} placeholder="e.g. Biodiversity, Community, Water" />
              </Field>
              <Field label="Crediting Period">
                <input value={form.crediting_period} onChange={e => handleChange('crediting_period', e.target.value)} style={inputStyle} placeholder="e.g. 2020-2040" />
              </Field>
            </div>

            <h2 style={{ fontSize: '16px', fontWeight: 700, color: C.text, margin: '24px 0 16px 0' }}>Seller Information</h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 20px' }}>
              <Field label="Your Name *">
                <input required value={form.seller_name} onChange={e => handleChange('seller_name', e.target.value)} style={inputStyle} />
              </Field>
              <Field label="Email *">
                <input required type="email" value={form.seller_email} onChange={e => handleChange('seller_email', e.target.value)} style={inputStyle} />
              </Field>
            </div>

            <div style={{ marginTop: '24px', display: 'flex', gap: '10px' }}>
              <button type="submit" disabled={submitting} style={{
                padding: '12px 32px', borderRadius: '4px', border: 'none',
                backgroundColor: C.navy, color: '#fff', fontSize: '14px', fontWeight: 600,
                cursor: submitting ? 'wait' : 'pointer', opacity: submitting ? 0.6 : 1,
              }}>{submitting ? 'Submitting...' : 'Submit for Verification'}</button>
            </div>

            <div style={{ marginTop: '12px', fontSize: '12px', color: C.textTer }}>
              Your listing will be automatically verified through our 5-layer AI engine before appearing on the marketplace.
            </div>
          </form>
        )}

        {tab === 'listings' && (
          <div>
            {listings.length === 0 ? (
              <div style={{
                textAlign: 'center', padding: '60px 0', backgroundColor: C.card,
                borderRadius: '6px', border: `1px solid ${C.border}`,
              }}>
                <div style={{ fontSize: '15px', fontWeight: 600, color: C.textSec, marginBottom: '6px' }}>No listings yet</div>
                <div style={{ fontSize: '13px', color: C.textTer }}>Submit a project using the form above.</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {listings.map(l => {
                  const statusColors = {
                    pending: { bg: C.warnBg, color: C.warn, label: 'Pending Verification' },
                    approved: { bg: C.accentBg, color: C.accent, label: 'Approved' },
                    rejected: { bg: C.dangerBg, color: C.danger, label: 'Rejected' },
                  };
                  const s = statusColors[l.status] || statusColors.pending;
                  return (
                    <div key={l.id} style={{
                      backgroundColor: C.card, borderRadius: '6px', border: `1px solid ${C.border}`,
                      padding: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    }}>
                      <div>
                        <div style={{ fontSize: '15px', fontWeight: 600, color: C.text }}>{l.name}</div>
                        <div style={{ fontSize: '12px', color: C.textTer, marginTop: '2px' }}>
                          {l.registry} · {l.registry_id} · {l.type} · {l.available?.toLocaleString('en-IN')} tCO2e
                        </div>
                        <div style={{ display: 'flex', gap: '8px', marginTop: '8px', alignItems: 'center' }}>
                          <span style={{
                            fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '3px',
                            backgroundColor: s.bg, color: s.color,
                          }}>{s.label}</span>
                          {l.verified_score != null && (
                            <span style={{ fontSize: '11px', color: C.textTer }}>Score: {l.verified_score}/100</span>
                          )}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {l.status === 'pending' && (
                          <button onClick={() => handleVerify(l.id)} disabled={verifyingId === l.id} style={{
                            padding: '8px 16px', borderRadius: '4px', border: 'none',
                            backgroundColor: C.navy, color: '#fff', fontSize: '12px', fontWeight: 600,
                            cursor: verifyingId === l.id ? 'wait' : 'pointer',
                            opacity: verifyingId === l.id ? 0.6 : 1,
                          }}>{verifyingId === l.id ? 'Verifying...' : 'Verify Now'}</button>
                        )}
                        <button onClick={() => handleDelete(l.id)} style={{
                          padding: '8px 12px', borderRadius: '4px', border: `1px solid ${C.border}`,
                          backgroundColor: C.card, color: C.textTer, fontSize: '12px', cursor: 'pointer',
                        }}>Delete</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
