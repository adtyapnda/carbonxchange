import { useState, useEffect } from 'react';
import SatelliteMap from './SatelliteMap';

const C = {
  navy: '#111827', text: '#1f2937', textSec: '#6b7280', textTer: '#9ca3af',
  border: '#e5e7eb', bg: '#f9fafb', card: '#fff', accent: '#059669',
};

const LAYERS = [
  { id: 'registry', title: 'Registry Verification', detail: 'Querying Verra VCS, Gold Standard, and ACR registries...' },
  { id: 'document', title: 'Document Intelligence', detail: 'Running NLP analysis for greenwashing, contradictions...' },
  { id: 'news', title: 'News & Controversy Scan', detail: 'Searching DuckDuckGo and Google News for fraud, lawsuits...' },
  { id: 'geospatial', title: 'Geospatial Consistency', detail: 'Validating coordinates against OpenStreetMap land use data...' },
  { id: 'ndvi', title: 'NDVI Satellite Analysis', detail: 'Querying Sentinel-2 imagery via Google Earth Engine...' },
];

export default function VerificationLoader({ projectData }) {
  const [activeLayer, setActiveLayer] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const layerInterval = setInterval(() => {
      setActiveLayer((prev) => (prev < 4 ? prev + 1 : prev));
    }, 2500);
    const progressInterval = setInterval(() => {
      setProgress((prev) => Math.min(prev + 1, 95));
    }, 150);
    return () => { clearInterval(layerInterval); clearInterval(progressInterval); };
  }, []);

  const lat = projectData?.latitude;
  const lng = projectData?.longitude;

  return (
    <div>
      <div style={{
        backgroundColor: C.navy, borderRadius: '6px', padding: '24px', marginBottom: '16px', color: '#fff',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 4px 0' }}>
              Analyzing: {projectData?.project_name || 'Project'}
            </h2>
            <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.4)', margin: 0, fontFamily: 'monospace' }}>
              Running 5-layer AI verification engine...
            </p>
          </div>
          <div style={{ fontSize: '24px', fontWeight: 700, color: C.accent, fontFamily: 'monospace' }}>
            {progress}%
          </div>
        </div>
        <div style={{ height: '3px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
          <div style={{
            height: '100%', width: `${progress}%`,
            backgroundColor: C.accent, borderRadius: '2px',
            transition: 'width 0.15s linear',
          }} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: '16px' }}>
        <div style={{ flex: 1 }}>
          {LAYERS.map((layer, i) => {
            const status = i < activeLayer ? 'done' : i === activeLayer ? 'active' : 'pending';
            return (
              <div key={layer.id} style={{
                display: 'flex', gap: '14px', marginBottom: '8px',
                padding: '14px 16px', borderRadius: '6px',
                backgroundColor: status === 'active' ? C.card : status === 'done' ? '#f0fdf4' : C.bg,
                border: `1px solid ${status === 'active' ? C.accent : status === 'done' ? '#d1fae5' : C.border}`,
                transition: 'all 0.3s',
              }}>
                <div style={{
                  width: '32px', height: '32px', borderRadius: '6px',
                  backgroundColor: status === 'done' ? '#d1fae5' : status === 'active' ? '#ecfdf5' : C.bg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '12px', fontWeight: 700, fontFamily: 'monospace',
                  color: status === 'done' ? C.accent : status === 'active' ? C.text : C.textTer,
                  flexShrink: 0, position: 'relative',
                  border: `1px solid ${status === 'done' ? '#a7f3d0' : status === 'active' ? C.accent : C.border}`,
                }}>
                  {status === 'done' ? '\u2713' : `L${i + 1}`}
                  {status === 'active' && (
                    <div style={{
                      position: 'absolute', inset: '-3px', borderRadius: '8px',
                      border: `2px solid ${C.accent}`, opacity: 0.4,
                      animation: 'pulse-ring 1.5s ease-out infinite',
                    }} />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{
                    fontSize: '13px', fontWeight: 600,
                    color: status === 'done' ? C.accent : status === 'active' ? C.text : C.textTer,
                    marginBottom: '2px',
                  }}>
                    {layer.title}
                    {status === 'done' && <span style={{ color: C.accent, marginLeft: '8px', fontWeight: 500, fontSize: '11px' }}>Complete</span>}
                  </div>
                  <div style={{ fontSize: '11px', color: status === 'active' ? C.textSec : C.textTer, fontFamily: 'monospace' }}>
                    {status === 'active' ? layer.detail : status === 'done' ? 'Analysis complete' : 'Waiting...'}
                  </div>
                  {status === 'active' && (
                    <div style={{ marginTop: '8px', height: '2px', backgroundColor: C.border, borderRadius: '1px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', backgroundColor: C.accent, borderRadius: '1px', animation: 'loader-bar 2s ease-in-out infinite' }} />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ width: '300px', flexShrink: 0 }}>
          {lat && lng ? (
            <div>
              <SatelliteMap latitude={lat} longitude={lng} zoom={10} height={200} label="Project Location" />
              <div style={{ marginTop: '8px', padding: '12px', backgroundColor: C.card, borderRadius: '6px', border: `1px solid ${C.border}` }}>
                <div style={{ fontSize: '10px', color: C.textTer, marginBottom: '6px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Geospatial Scan
                </div>
                <div style={{ fontSize: '12px', color: C.textSec, lineHeight: 1.5 }}>
                  Scanning land use at <span style={{ fontFamily: 'monospace', fontSize: '11px', color: C.text }}>
                    {lat.toFixed(4)}N, {lng.toFixed(4)}E
                  </span> via OpenStreetMap Overpass API + Google Earth Engine Sentinel-2.
                </div>
              </div>
            </div>
          ) : (
            <div style={{
              height: '260px', backgroundColor: C.navy, borderRadius: '6px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'rgba(255,255,255,0.3)', fontSize: '12px',
            }}>
              No coordinates provided
            </div>
          )}

          <div style={{ marginTop: '10px', padding: '12px', backgroundColor: C.card, borderRadius: '6px', border: `1px solid ${C.border}` }}>
            <div style={{ fontSize: '10px', color: C.textTer, marginBottom: '8px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Data Sources
            </div>
            {[
              'Verra VCS Registry',
              'Gold Standard Registry',
              'DuckDuckGo Search',
              'Google News RSS',
              'OpenStreetMap Nominatim',
              'OSM Overpass API',
              'Google Earth Engine',
              'Sentinel-2 (ESA)',
            ].map((src, i) => (
              <div key={src} style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                fontSize: '11px', color: C.textSec, padding: '2px 0', fontFamily: 'monospace',
              }}>
                <span style={{
                  width: '5px', height: '5px', borderRadius: '50%',
                  backgroundColor: i <= activeLayer * 1.6 ? C.accent : C.border,
                  transition: 'background-color 0.3s',
                }} />
                {src}
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse-ring {
          0% { transform: scale(1); opacity: 0.4; }
          100% { transform: scale(1.25); opacity: 0; }
        }
        @keyframes loader-bar {
          0% { width: 0%; }
          50% { width: 80%; }
          100% { width: 100%; }
        }
      `}</style>
    </div>
  );
}
