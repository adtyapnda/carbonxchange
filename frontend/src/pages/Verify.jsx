import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProjectForm from '../components/ProjectForm';
import Report from '../components/Report';
import VerificationLoader from '../components/VerificationLoader';
import { verifyProject, healthCheck, addToMonitoring } from '../api/client';
import SAMPLE_PROJECTS from '../data/samples';
import LISTINGS from '../data/listings';

const C = {
  navy: '#111827',
  accent: '#059669',
  accentBg: '#ecfdf5',
  text: '#1f2937',
  textSec: '#6b7280',
  textTer: '#9ca3af',
  border: '#e5e7eb',
  bg: '#f9fafb',
  card: '#fff',
  danger: '#dc2626',
};

export default function Verify() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [backendOnline, setBackendOnline] = useState(null);
  const [activeTab, setActiveTab] = useState('form');
  const [lastProjectData, setLastProjectData] = useState(null);
  const [monitorAdded, setMonitorAdded] = useState(false);
  const [duration, setDuration] = useState(null);
  const [transitioning, setTransitioning] = useState(false);
  const [searchParams] = useSearchParams();

  useEffect(() => {
    healthCheck()
      .then(() => setBackendOnline(true))
      .catch(() => setBackendOnline(false));
  }, []);

  const handleSubmit = async (projectData) => {
    setLoading(true);
    setError('');
    setReport(null);
    setDuration(null);
    setLastProjectData(projectData);
    setMonitorAdded(false);
    const startTime = Date.now();
    try {
      const result = await verifyProject(projectData);
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      setDuration(elapsed);
      setTransitioning(true);
      setTimeout(() => {
        setReport(result);
        setActiveTab('report');
        setLoading(false);
        setTransitioning(false);
      }, 600);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const prefill = (() => {
    const listingId = searchParams.get('listingId');
    if (listingId) {
      const listing = LISTINGS.find((l) => l.id === parseInt(listingId, 10));
      if (listing) {
        return {
          project_name: listing.name,
          registry_id: listing.registryId,
          developer: listing.developer,
          project_type: listing.type,
          latitude: String(listing.latitude),
          longitude: String(listing.longitude),
          country: listing.country,
          methodology: listing.methodology,
          claimed_credits: String(listing.totalIssued),
        };
      }
    }
    const project = searchParams.get('project');
    if (project) {
      return {
        project_name: project,
        registry_id: searchParams.get('registry') || '',
      };
    }
    return null;
  })();

  return (
    <div style={{ backgroundColor: C.bg, minHeight: '100vh' }}>
      <div style={{ backgroundColor: C.card, borderBottom: `1px solid ${C.border}`, padding: '10px 0' }}>
        <div style={{
          maxWidth: '1200px', margin: '0 auto', padding: '0 24px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <div style={{ fontSize: '12px', color: C.textTer, fontFamily: 'monospace' }}>
            AI-Powered 5-Layer Verification Engine
          </div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            fontSize: '12px', color: C.textTer,
          }}>
            <span style={{
              display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%',
              backgroundColor: backendOnline === true ? '#34d399' : backendOnline === false ? '#f87171' : '#fbbf24',
            }} />
            {backendOnline === true ? 'API Online' : backendOnline === false ? 'API Offline' : 'Checking...'}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px' }}>
        <div style={{
          display: 'flex', gap: '0', marginBottom: '24px',
          borderBottom: `1px solid ${C.border}`,
        }}>
          {[
            { id: 'form', label: 'New Verification' },
            { id: 'report', label: 'Report', disabled: !report },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => !tab.disabled && setActiveTab(tab.id)}
              disabled={tab.disabled}
              style={{
                padding: '12px 24px', border: 'none', backgroundColor: 'transparent',
                color: tab.disabled ? C.textTer : activeTab === tab.id ? C.text : C.textSec,
                fontSize: '14px', fontWeight: activeTab === tab.id ? 700 : 500,
                fontFamily: 'Inter, sans-serif',
                cursor: tab.disabled ? 'default' : 'pointer',
                borderBottom: activeTab === tab.id ? `2px solid ${C.accent}` : '2px solid transparent',
                marginBottom: '-1px',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading && lastProjectData && (
          <div style={{
            marginBottom: '24px',
            opacity: transitioning ? 0 : 1,
            transform: transitioning ? 'translateY(-10px)' : 'translateY(0)',
            transition: 'opacity 0.5s, transform 0.5s',
          }}>
            <VerificationLoader projectData={lastProjectData} />
          </div>
        )}

        {!loading && activeTab === 'report' && report && (
          <div style={{ marginBottom: '24px' }}>
            <Report report={report} projectData={lastProjectData} duration={duration} />
            <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
              <button
                onClick={() => setActiveTab('form')}
                style={{
                  padding: '10px 20px', borderRadius: '4px',
                  border: `1px solid ${C.border}`, backgroundColor: '#fff',
                  color: C.text, fontSize: '14px', fontWeight: 600,
                  fontFamily: 'Inter, sans-serif', cursor: 'pointer',
                }}
              >
                New Verification
              </button>
              <button
                onClick={async () => {
                  try {
                    await addToMonitoring({ ...lastProjectData, initial_report: report });
                    setMonitorAdded(true);
                  } catch (e) { console.error(e); }
                }}
                disabled={monitorAdded}
                style={{
                  padding: '10px 20px', borderRadius: '4px', border: 'none',
                  backgroundColor: monitorAdded ? C.accentBg : C.navy,
                  color: monitorAdded ? C.accent : '#fff',
                  fontSize: '14px', fontWeight: 600,
                  fontFamily: 'Inter, sans-serif', cursor: monitorAdded ? 'default' : 'pointer',
                }}
              >
                {monitorAdded ? 'Added to Monitoring' : 'Add to Monitoring'}
              </button>
            </div>
          </div>
        )}

        {!loading && activeTab === 'form' && (
        <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
          <div style={{ flex: 2, minWidth: 0 }}>
              <div style={{
                backgroundColor: C.card, borderRadius: '6px',
                padding: '28px', border: `1px solid ${C.border}`,
              }}>
                <h2 style={{ fontSize: '18px', fontWeight: 700, color: C.text, margin: '0 0 20px 0' }}>
                  Verify a Carbon Credit Project
                </h2>

                {prefill && (
                  <div style={{
                    padding: '10px 14px', backgroundColor: C.accentBg, borderRadius: '4px',
                    color: C.accent, fontSize: '12px', marginBottom: '16px',
                    border: '1px solid #a7f3d0',
                  }}>
                    Pre-filled from marketplace: <strong>{prefill.project_name}</strong>
                  </div>
                )}

                {backendOnline === false && (
                  <div style={{
                    padding: '12px 16px', backgroundColor: '#fef2f2', borderRadius: '6px',
                    color: '#991b1b', fontSize: '13px', marginBottom: '16px',
                    border: '1px solid #fecaca',
                  }}>
                    Backend API is offline. Start it with: <code>cd backend && python main.py</code>
                  </div>
                )}

                {error && (
                  <div style={{
                    padding: '12px 16px', backgroundColor: '#fef2f2', borderRadius: '6px',
                    color: '#991b1b', fontSize: '13px', marginBottom: '16px',
                    border: '1px solid #fecaca',
                  }}>
                    {error}
                  </div>
                )}

                <ProjectForm onSubmit={handleSubmit} loading={loading} prefill={prefill} />
              </div>
          </div>

          <div style={{ width: '320px', flexShrink: 0 }}>
            <div style={{
              backgroundColor: C.card, borderRadius: '6px', padding: '20px',
              border: `1px solid ${C.border}`, marginBottom: '16px',
            }}>
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: C.text, margin: '0 0 4px 0' }}>
                Sample Projects
              </h3>
              <p style={{ fontSize: '11px', color: C.textTer, margin: '0 0 14px 0' }}>
                Click to run full 5-layer verification
              </p>
              {SAMPLE_PROJECTS.map((sample, i) => (
                <button
                  key={i}
                  onClick={() => handleSubmit(sample.data)}
                  disabled={loading}
                  style={{
                    display: 'block', width: '100%', textAlign: 'left',
                    padding: '10px 12px', marginBottom: '6px', borderRadius: '4px',
                    border: `1px solid ${C.border}`, backgroundColor: i === SAMPLE_PROJECTS.length - 1 ? '#fef2f2' : C.bg,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    fontFamily: 'Inter, sans-serif', transition: 'all 0.15s',
                  }}
                >
                  <div style={{
                    fontSize: '12px', fontWeight: 600, color: C.text,
                    marginBottom: '2px',
                  }}>
                    {sample.label}
                  </div>
                  <div style={{ fontSize: '10px', color: C.textTer }}>
                    {sample.description}
                  </div>
                </button>
              ))}
            </div>

            <div style={{
              backgroundColor: C.card, borderRadius: '6px', padding: '20px',
              border: `1px solid ${C.border}`,
            }}>
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: C.text, margin: '0 0 14px 0' }}>
                How Verification Works
              </h3>
              {[
                { num: '1', title: 'Registry Check', desc: 'Queries Verra VCS, Gold Standard, and ACR' },
                { num: '2', title: 'Document Intelligence', desc: 'NLP for greenwashing and contradictions' },
                { num: '3', title: 'News & Controversy', desc: 'Searches for fraud allegations and lawsuits' },
                { num: '4', title: 'Geospatial', desc: 'Validates coordinates via OSM' },
                { num: '5', title: 'NDVI Satellite', desc: 'Sentinel-2 imagery via Google Earth Engine' },
              ].map((step) => (
                <div key={step.num} style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                  <div style={{
                    width: '22px', height: '22px', borderRadius: '4px',
                    backgroundColor: C.bg, color: C.textSec,
                    fontSize: '11px', fontWeight: 700, fontFamily: 'monospace',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0, border: `1px solid ${C.border}`,
                  }}>
                    {step.num}
                  </div>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>{step.title}</div>
                    <div style={{ fontSize: '11px', color: C.textTer, lineHeight: 1.4 }}>{step.desc}</div>
                  </div>
                </div>
              ))}

              <div style={{
                marginTop: '16px', padding: '12px', backgroundColor: C.bg,
                borderRadius: '6px', fontSize: '11px', color: C.textTer, lineHeight: 1.5,
              }}>
                <strong style={{ color: C.textSec }}>Scoring:</strong> Each layer scores 0-100. Weighted average with NDVI at 20%. Critical red flags cap score at 45.
              </div>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
