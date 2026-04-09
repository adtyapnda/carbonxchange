import { useState, useEffect } from 'react';
import ScoreGauge from './ScoreGauge';
import RedFlags from './RedFlags';
import SatelliteMap from './SatelliteMap';

const C = {
  navy: '#111827', text: '#111827', textSec: '#4b5563', textTer: '#6b7280',
  border: '#d1d5db', bg: '#f3f4f6', card: '#fff',
  accent: '#166534', accentBg: '#f0fdf4',
  warn: '#92400e', warnBg: '#fffbeb',
  danger: '#991b1b', dangerBg: '#fef2f2',
};

function LayerScore({ label, score, delay = 0 }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setWidth(score), delay + 100);
    return () => clearTimeout(t);
  }, [score, delay]);
  const barColor = score >= 70 ? C.accent : score >= 40 ? C.warn : C.danger;
  return (
    <div style={{ marginBottom: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
        <span style={{ fontSize: '12px', fontWeight: 500, color: 'rgba(255,255,255,0.7)' }}>{label}</span>
        <span style={{ fontSize: '12px', fontWeight: 600, color: barColor, fontFamily: 'monospace' }}>{score}/100</span>
      </div>
      <div style={{ height: '4px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${width}%`, backgroundColor: barColor,
          borderRadius: '2px', transition: 'width 1.2s cubic-bezier(0.4, 0, 0.2, 1)',
        }} />
      </div>
    </div>
  );
}

function StatCard({ label, value, status, icon }) {
  const borderColor = status === 'good' ? C.accent : status === 'bad' ? C.danger : status === 'warn' ? C.warn : C.border;
  const valueColor = status === 'good' ? C.accent : status === 'bad' ? C.danger : status === 'warn' ? C.warn : C.text;
  const bgColor = status === 'good' ? '#f0fdf4' : status === 'bad' ? '#fef2f2' : status === 'warn' ? '#fffbeb' : C.card;
  return (
    <div style={{
      padding: '16px 18px', borderRadius: '8px', border: `1px solid ${C.border}`,
      borderBottom: `3px solid ${borderColor}`, backgroundColor: bgColor, flex: 1, minWidth: '130px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
        <span style={{ fontSize: '16px' }}>{icon}</span>
        <span style={{ fontSize: '11px', color: C.textSec, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</span>
      </div>
      <div style={{ fontSize: '22px', fontWeight: 700, color: valueColor }}>{value}</div>
    </div>
  );
}

function LayerCard({ title, tag, children, defaultOpen = false, score, preview }) {
  const [open, setOpen] = useState(defaultOpen);
  const scoreColor = score >= 70 ? C.accent : score >= 40 ? C.warn : C.danger;

  return (
    <div style={{
      border: `1px solid ${C.border}`, borderRadius: '6px',
      overflow: 'hidden', marginBottom: '10px', backgroundColor: C.card,
    }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: '12px',
          padding: '14px 18px', backgroundColor: open ? '#fafbfc' : C.card,
          border: 'none', cursor: 'pointer', fontFamily: 'Inter, sans-serif',
        }}
      >
        {tag && (
          <span style={{
            fontSize: '10px', fontWeight: 700, color: C.textTer,
            padding: '2px 8px', borderRadius: '3px', backgroundColor: C.bg,
            border: `1px solid ${C.border}`, fontFamily: 'monospace',
          }}>{tag}</span>
        )}
        <div style={{ flex: 1, textAlign: 'left' }}>
          <span style={{ fontSize: '15px', fontWeight: 600, color: C.text }}>{title}</span>
          {!open && preview && (
            <div style={{ fontSize: '12px', color: C.textSec, marginTop: '3px', fontWeight: 400 }}>
              {preview}
            </div>
          )}
        </div>
        {score !== undefined && (
          <span style={{
            fontSize: '14px', fontWeight: 700, color: scoreColor,
            backgroundColor: `${scoreColor}12`, padding: '3px 10px', borderRadius: '4px',
          }}>{score}/100</span>
        )}
        <span style={{ fontSize: '12px', color: C.textTer }}>{open ? '\u25B2' : '\u25BC'}</span>
      </button>
      {open && (
        <div style={{ padding: '16px 18px', borderTop: `1px solid ${C.border}` }}>
          {children}
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, value, status }) {
  const valueColor = status === 'bad' ? C.danger : status === 'good' ? C.accent : C.text;
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', padding: '8px 0',
      borderBottom: `1px solid ${C.bg}`, fontSize: '14px',
    }}>
      <span style={{ color: C.textSec, fontWeight: 500 }}>{label}</span>
      <span style={{ color: valueColor, fontWeight: 600, textAlign: 'right', maxWidth: '60%' }}>{value}</span>
    </div>
  );
}

function generateReportText(report, projectData, regScore, docScore, newsScore, geoScore, ndviScore) {
  const lines = [];
  lines.push('CARBONXCHANGE VERIFICATION REPORT');
  lines.push('='.repeat(50));
  lines.push('');
  lines.push(`Project: ${report.project_name}`);
  lines.push(`Score: ${report.credibility_score}/100`);
  lines.push(`Verdict: ${report.verdict}`);
  lines.push(`Analyzed: ${new Date(report.analyzed_at).toLocaleString()}`);
  if (projectData?.registry_id) lines.push(`Registry ID: ${projectData.registry_id}`);
  if (projectData?.developer) lines.push(`Developer: ${projectData.developer}`);
  if (projectData?.latitude && projectData?.longitude) lines.push(`Location: ${projectData.latitude}, ${projectData.longitude}`);
  lines.push('');
  lines.push('SUMMARY');
  lines.push('-'.repeat(50));
  lines.push(report.summary);
  lines.push('');
  lines.push('LAYER SCORES');
  lines.push('-'.repeat(50));
  lines.push(`  Registry Check:      ${regScore}/100`);
  lines.push(`  Document Intel:      ${docScore}/100`);
  lines.push(`  News & Controversy:  ${newsScore}/100`);
  lines.push(`  Geospatial:          ${geoScore}/100`);
  if (ndviScore !== null) lines.push(`  NDVI Satellite:      ${ndviScore}/100`);
  lines.push('');
  if (report.red_flags.length > 0) {
    lines.push(`RED FLAGS (${report.red_flags.length})`);
    lines.push('-'.repeat(50));
    report.red_flags.forEach(f => lines.push(`  - ${f}`));
    lines.push('');
  }
  lines.push('Generated by CarbonXchange AI Verification Engine');
  lines.push('Data Sources: Verra VCS, Gold Standard, ACR, Groq AI, Google Earth Engine, OSM, DuckDuckGo, Google News');
  return lines.join('\n');
}

export default function Report({ report, projectData, duration }) {
  const [showContent, setShowContent] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShowContent(true), 200);
    return () => clearTimeout(t);
  }, []);

  if (!report) return null;

  const { registry_result, document_result, news_result, geospatial_result, ndvi_result } = report;
  const scoreColor = report.credibility_score >= 70 ? C.accent : report.credibility_score >= 40 ? C.warn : C.danger;
  const verdictBg = report.verdict === 'Verified' ? '#059669' : report.verdict === 'Suspicious' ? '#d97706' : '#dc2626';

  const regScore = registry_result ? (registry_result.is_registered ? (registry_result.double_counting_risk ? 45 : (registry_result.is_retired ? 50 : 85)) : 30) : 50;
  const docScore = document_result ? Math.max(10, Math.round(100 - document_result.greenwashing_score * 80 - document_result.contradictions.length * 15 - (document_result.calculation_consistent ? 0 : 25))) : 50;
  const newsScore = news_result ? Math.max(10, Math.round(100 - (news_result.fraud_allegations ? 40 : 0) - (news_result.legal_disputes ? 20 : 0) - (news_result.regulatory_actions ? 25 : 0) - news_result.controversies.length * 10)) : 50;
  const geoScore = geospatial_result ? (geospatial_result.land_use_match ? 85 : 35) - (geospatial_result.red_flags?.length || 0) * 10 : 50;
  const ndviScore = ndvi_result?.available ? Math.round(
    (ndvi_result.mean_ndvi > 0.6 ? 90 : ndvi_result.mean_ndvi > 0.4 ? 75 : ndvi_result.mean_ndvi > 0.2 ? 55 : 30)
    + (ndvi_result.ndvi_trend === 'increasing' ? 10 : ndvi_result.ndvi_trend === 'decreasing' ? -20 : 0)
    - (ndvi_result.anomaly_detected ? 15 : 0)
    - (ndvi_result.matches_project_type ? 0 : 20)
  ) : null;

  const lat = projectData?.latitude;
  const lng = projectData?.longitude;
  const layerCount = report.ndvi_incorporated ? 5 : 4;

  // Layer preview summaries
  const regPreview = registry_result
    ? (registry_result.is_registered
      ? `Registered on ${registry_result.registry_name}${registry_result.is_retired ? ' — RETIRED' : ''}${registry_result.double_counting_risk ? ' — Double-counting risk' : ''}`
      : 'Not found on any registry')
    : 'No registry data';
  const docPreview = document_result
    ? `${(document_result.greenwashing_score * 100).toFixed(0)}% greenwashing score, ${document_result.contradictions.length} contradictions${!document_result.calculation_consistent ? ', inconsistent calculations' : ''}`
    : 'No document analyzed';
  const newsPreview = news_result
    ? (news_result.controversies.length === 0
      ? `${news_result.articles_found} articles found, no controversies`
      : `${news_result.controversies.length} controversies${news_result.fraud_allegations ? ', fraud allegations' : ''}${news_result.legal_disputes ? ', legal disputes' : ''}`)
    : 'No news data';
  const geoPreview = geospatial_result
    ? (geospatial_result.land_use_match
      ? `Land use matches — ${geospatial_result.detected_land_use || 'confirmed'}`
      : `Mismatch: expected ${geospatial_result.claimed_land_use}, found ${geospatial_result.detected_land_use}`)
    : 'No geospatial data';
  const ndviPreview = ndvi_result?.available
    ? `NDVI ${ndvi_result.mean_ndvi?.toFixed(2)} (${ndvi_result.vegetation_health || 'N/A'}), trend ${ndvi_result.ndvi_trend}${ndvi_result.anomaly_detected ? ' — anomaly detected' : ''}`
    : null;

  const handleCopyReport = () => {
    const text = generateReportText(report, projectData, regScore, docScore, newsScore, Math.max(0, Math.min(100, geoScore)), ndviScore);
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleDownloadReport = () => {
    const text = generateReportText(report, projectData, regScore, docScore, newsScore, Math.max(0, Math.min(100, geoScore)), ndviScore);
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CarbonXchange_Report_${report.project_name.replace(/[^a-zA-Z0-9]/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ opacity: showContent ? 1 : 0, transform: showContent ? 'translateY(0)' : 'translateY(12px)', transition: 'opacity 0.5s, transform 0.5s' }}>
      {/* Verdict Banner */}
      <div style={{
        backgroundColor: verdictBg, borderRadius: '8px 8px 0 0', padding: '14px 24px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '22px' }}>
            {report.verdict === 'Verified' ? '\u2713' : report.verdict === 'Suspicious' ? '\u26a0' : '\u2717'}
          </span>
          <div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#fff', letterSpacing: '1px', textTransform: 'uppercase' }}>
              {report.verdict}
            </div>
            <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.8)' }}>
              Credibility Score: {report.credibility_score}/100
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={handleCopyReport}
            style={{
              padding: '6px 14px', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.3)',
              backgroundColor: 'rgba(255,255,255,0.1)', color: '#fff', fontSize: '12px',
              fontWeight: 600, cursor: 'pointer', fontFamily: 'Inter, sans-serif',
            }}
          >
            {copied ? '\u2713 Copied' : 'Copy Report'}
          </button>
          <button
            onClick={handleDownloadReport}
            style={{
              padding: '6px 14px', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.3)',
              backgroundColor: 'rgba(255,255,255,0.15)', color: '#fff', fontSize: '12px',
              fontWeight: 600, cursor: 'pointer', fontFamily: 'Inter, sans-serif',
            }}
          >
            Download
          </button>
        </div>
      </div>

      {/* Score Header */}
      <div style={{
        backgroundColor: C.navy, borderRadius: '0 0 6px 6px', padding: '28px', marginBottom: '16px',
        display: 'flex', gap: '28px', alignItems: 'center', color: '#fff',
      }}>
        <ScoreGauge score={report.credibility_score} verdict={report.verdict} size="large" animate />
        <div style={{ flex: 1 }}>
          <h2 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 6px 0', color: '#fff' }}>
            {report.project_name}
          </h2>
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', margin: '0 0 20px 0' }}>
            Analyzed {new Date(report.analyzed_at).toLocaleString()}
            {duration && <span style={{ color: '#6ee7b7', marginLeft: '8px' }}>Completed in {duration}s</span>}
            {' '}&middot; {layerCount}-Layer AI Verification
            {report.ndvi_incorporated && <span style={{ color: '#6ee7b7', marginLeft: '6px' }}>+ Sentinel-2 NDVI</span>}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 24px' }}>
            <LayerScore label="Registry" score={Math.max(0, regScore)} delay={0} />
            <LayerScore label="Document" score={Math.max(0, docScore)} delay={200} />
            <LayerScore label="News" score={Math.max(0, newsScore)} delay={400} />
            <LayerScore label="Geospatial" score={Math.max(0, Math.min(100, geoScore))} delay={600} />
            {ndviScore !== null && <LayerScore label="NDVI Satellite" score={Math.max(0, Math.min(100, ndviScore))} delay={800} />}
          </div>
        </div>
      </div>

      {/* AI Summary */}
      <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
        <div style={{
          flex: 1, backgroundColor: C.card, borderRadius: '6px',
          border: `1px solid ${C.border}`, padding: '18px',
          borderLeft: `3px solid ${scoreColor}`,
        }}>
          <h3 style={{ fontSize: '13px', fontWeight: 700, color: C.text, margin: '0 0 10px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            AI Summary
          </h3>
          <p style={{ fontSize: '15px', color: C.text, margin: 0, lineHeight: 1.7 }}>
            {report.summary}
          </p>
        </div>
        {lat && lng && (
          <div style={{ width: '300px', flexShrink: 0 }}>
            <SatelliteMap latitude={lat} longitude={lng} zoom={11} height={150} label="Verified Location" />
          </div>
        )}
      </div>

      {/* Stat Cards with Icons */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
        <StatCard
          icon={registry_result?.is_registered ? '\u2611' : '\u2612'}
          label="Registry Status"
          value={registry_result?.is_registered ? 'Registered' : 'Not Found'}
          status={registry_result?.is_registered ? 'good' : 'bad'}
        />
        <StatCard
          icon={document_result?.greenwashing_score < 0.2 ? '\u2610' : '\u26a0'}
          label="Greenwash Score"
          value={document_result ? `${(document_result.greenwashing_score * 100).toFixed(0)}%` : 'N/A'}
          status={document_result ? (document_result.greenwashing_score < 0.2 ? 'good' : document_result.greenwashing_score < 0.5 ? 'warn' : 'bad') : 'neutral'}
        />
        <StatCard
          icon={news_result?.controversies.length === 0 ? '\u2605' : '\u2691'}
          label="Controversies"
          value={news_result ? news_result.controversies.length : 'N/A'}
          status={news_result ? (news_result.controversies.length === 0 ? 'good' : news_result.controversies.length < 3 ? 'warn' : 'bad') : 'neutral'}
        />
        <StatCard
          icon={geospatial_result?.land_use_match ? '\u2316' : '\u2716'}
          label="Land Use Match"
          value={geospatial_result ? (geospatial_result.land_use_match ? 'Match' : 'Mismatch') : 'N/A'}
          status={geospatial_result ? (geospatial_result.land_use_match ? 'good' : 'bad') : 'neutral'}
        />
        <StatCard
          icon={report.red_flags.length === 0 ? '\u2714' : '\u2691'}
          label="Red Flags"
          value={report.red_flags.length}
          status={report.red_flags.length === 0 ? 'good' : report.red_flags.length < 3 ? 'warn' : 'bad'}
        />
      </div>

      {/* Red Flags */}
      {report.red_flags.length > 0 && (
        <div style={{
          marginBottom: '16px', backgroundColor: C.card,
          borderRadius: '6px', border: `1px solid ${C.border}`, padding: '18px',
        }}>
          <h3 style={{ fontSize: '12px', fontWeight: 600, color: C.textTer, margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Red Flags ({report.red_flags.length})
          </h3>
          <RedFlags flags={report.red_flags} />
        </div>
      )}

      {/* Detailed Layer Analysis */}
      <h3 style={{ fontSize: '12px', fontWeight: 600, color: C.textTer, margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        Detailed Layer Analysis
      </h3>

      {registry_result && (
        <LayerCard title="Registry Check" tag="L1" defaultOpen score={Math.max(0, regScore)} preview={regPreview}>
          <DetailRow label="Registry" value={registry_result.registry_name} />
          <DetailRow label="Registered" value={registry_result.is_registered ? 'Yes' : 'No'} status={registry_result.is_registered ? 'good' : 'bad'} />
          {registry_result.registered_credits != null && (
            <DetailRow label="Registered Credits" value={`${registry_result.registered_credits.toLocaleString('en-IN')} tCO2e`} />
          )}
          {registry_result.status && <DetailRow label="Status" value={registry_result.status} />}
          <DetailRow label="Retired" value={registry_result.is_retired ? 'YES' : 'No'} status={registry_result.is_retired ? 'bad' : 'good'} />
          <DetailRow label="Double-Counting Risk" value={registry_result.double_counting_risk ? 'YES' : 'No'} status={registry_result.double_counting_risk ? 'bad' : 'good'} />
          {registry_result.details && (
            <p style={{ fontSize: '12px', color: C.textTer, marginTop: '10px', fontFamily: 'monospace' }}>{registry_result.details}</p>
          )}
        </LayerCard>
      )}

      {document_result && (
        <LayerCard title="Document Intelligence" tag="L2" score={Math.max(0, docScore)} preview={docPreview}>
          <DetailRow label="Greenwashing Score" value={`${(document_result.greenwashing_score * 100).toFixed(0)}%`}
            status={document_result.greenwashing_score < 0.2 ? 'good' : document_result.greenwashing_score < 0.5 ? undefined : 'bad'} />
          <DetailRow label="Calculations Consistent" value={document_result.calculation_consistent ? 'Yes' : 'No'}
            status={document_result.calculation_consistent ? 'good' : 'bad'} />
          <DetailRow label="Vague Language Count" value={document_result.vague_language_count} />
          <DetailRow label="Contradictions Found" value={document_result.contradictions.length}
            status={document_result.contradictions.length === 0 ? 'good' : 'bad'} />
          {document_result.contradictions.length > 0 && (
            <div style={{ marginTop: '12px' }}>
              {document_result.contradictions.map((c, i) => (
                <div key={i} style={{
                  padding: '8px 12px', marginBottom: '4px', borderRadius: '4px',
                  backgroundColor: C.dangerBg, fontSize: '12px', color: C.danger,
                  borderLeft: `2px solid ${C.danger}`,
                }}>{c}</div>
              ))}
            </div>
          )}
          {document_result.flagged_phrases.length > 0 && (
            <div style={{ marginTop: '12px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {document_result.flagged_phrases.slice(0, 15).map((phrase, i) => (
                <span key={i} style={{
                  fontSize: '11px', padding: '2px 8px', borderRadius: '3px',
                  backgroundColor: C.warnBg, color: C.warn, fontWeight: 500,
                  border: `1px solid #fde68a`,
                }}>{phrase}</span>
              ))}
            </div>
          )}
          {document_result.details && (
            <p style={{ fontSize: '12px', color: C.textTer, marginTop: '10px', fontFamily: 'monospace' }}>{document_result.details}</p>
          )}
        </LayerCard>
      )}

      {news_result && (
        <LayerCard title="News & Controversy Scan" tag="L3" score={Math.max(0, newsScore)} preview={newsPreview}>
          <DetailRow label="Articles Found" value={news_result.articles_found} />
          <DetailRow label="Controversies" value={news_result.controversies.length}
            status={news_result.controversies.length === 0 ? 'good' : 'bad'} />
          <DetailRow label="Fraud Allegations" value={news_result.fraud_allegations ? 'YES' : 'No'}
            status={news_result.fraud_allegations ? 'bad' : 'good'} />
          <DetailRow label="Legal Disputes" value={news_result.legal_disputes ? 'YES' : 'No'}
            status={news_result.legal_disputes ? 'bad' : 'good'} />
          <DetailRow label="Regulatory Actions" value={news_result.regulatory_actions ? 'YES' : 'No'}
            status={news_result.regulatory_actions ? 'bad' : 'good'} />
          {news_result.controversies.length > 0 && (
            <div style={{ marginTop: '12px' }}>
              {news_result.controversies.slice(0, 5).map((c, i) => (
                <div key={i} style={{
                  marginBottom: '6px', padding: '10px 12px', borderRadius: '4px',
                  backgroundColor: c.severity === 'HIGH' ? C.dangerBg : C.warnBg,
                  borderLeft: `2px solid ${c.severity === 'HIGH' ? C.danger : C.warn}`,
                  fontSize: '12px',
                }}>
                  <div style={{ fontWeight: 600, color: C.text }}>
                    <span style={{
                      fontSize: '10px', fontWeight: 700, padding: '1px 5px', borderRadius: '2px',
                      backgroundColor: c.severity === 'HIGH' ? C.danger : C.warn,
                      color: '#fff', marginRight: '6px', fontFamily: 'monospace',
                    }}>{c.severity}</span>
                    {c.title}
                  </div>
                  {c.snippet && <div style={{ color: C.textSec, marginTop: '4px', lineHeight: 1.4 }}>{c.snippet}</div>}
                </div>
              ))}
            </div>
          )}
          {news_result.details && (
            <p style={{ fontSize: '12px', color: C.textTer, marginTop: '10px', fontFamily: 'monospace' }}>{news_result.details}</p>
          )}
        </LayerCard>
      )}

      {geospatial_result && (
        <LayerCard title="Geospatial Consistency" tag="L4" score={Math.max(0, Math.min(100, geoScore))} preview={geoPreview}>
          <DetailRow label="Land Use Match" value={geospatial_result.land_use_match ? 'Yes' : 'No'}
            status={geospatial_result.land_use_match ? 'good' : 'bad'} />
          <DetailRow label="Detected Land Use" value={geospatial_result.detected_land_use || 'N/A'} />
          <DetailRow label="Claimed Land Use" value={geospatial_result.claimed_land_use || 'N/A'} />
          {lat && lng && (
            <div style={{ marginTop: '12px' }}>
              <SatelliteMap latitude={lat} longitude={lng} zoom={13} height={170} label="Detailed View" />
            </div>
          )}
          {geospatial_result.nearby_features?.length > 0 && (
            <div style={{ marginTop: '12px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {geospatial_result.nearby_features.slice(0, 10).map((f, i) => (
                <span key={i} style={{
                  fontSize: '11px', padding: '2px 8px', borderRadius: '3px',
                  backgroundColor: C.bg, color: C.textSec, fontFamily: 'monospace',
                  border: `1px solid ${C.border}`,
                }}>{f}</span>
              ))}
            </div>
          )}
          {geospatial_result.details && (
            <p style={{ fontSize: '12px', color: C.textTer, marginTop: '10px', fontFamily: 'monospace' }}>{geospatial_result.details}</p>
          )}
        </LayerCard>
      )}

      {ndvi_result?.available ? (() => {
        const healthColor = ndvi_result.mean_ndvi > 0.6 ? '#059669' : ndvi_result.mean_ndvi > 0.4 ? '#d97706' : ndvi_result.mean_ndvi > 0.2 ? '#ea580c' : '#dc2626';
        const healthLabel = ndvi_result.vegetation_health || (ndvi_result.mean_ndvi > 0.6 ? 'Dense Vegetation' : ndvi_result.mean_ndvi > 0.4 ? 'Moderate' : ndvi_result.mean_ndvi > 0.2 ? 'Sparse' : 'Bare/Water');
        const trendIcon = ndvi_result.ndvi_trend === 'increasing' ? '\u2197' : ndvi_result.ndvi_trend === 'decreasing' ? '\u2198' : '\u2192';
        const trendColor = ndvi_result.ndvi_trend === 'increasing' ? '#059669' : ndvi_result.ndvi_trend === 'decreasing' ? '#dc2626' : '#6b7280';
        const trendLabel = ndvi_result.ndvi_trend === 'increasing' ? 'Improving' : ndvi_result.ndvi_trend === 'decreasing' ? 'Declining' : 'Stable';
        const confPct = ((ndvi_result.confidence || 0) * 100).toFixed(0);

        return (
        <LayerCard title="NDVI Satellite Analysis" tag="L5" defaultOpen score={ndviScore !== null ? Math.max(0, Math.min(100, ndviScore)) : undefined} preview={ndviPreview}>
          {/* Hero metrics - 3 visual cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '16px' }}>
            {/* Vegetation Health Card */}
            <div style={{
              padding: '16px', borderRadius: '8px', textAlign: 'center',
              backgroundColor: `${healthColor}0d`, border: `1px solid ${healthColor}30`,
            }}>
              <div style={{ fontSize: '28px', fontWeight: 800, color: healthColor, fontFamily: 'monospace', lineHeight: 1 }}>
                {ndvi_result.mean_ndvi?.toFixed(2)}
              </div>
              <div style={{ fontSize: '11px', fontWeight: 600, color: healthColor, marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {healthLabel}
              </div>
              <div style={{ fontSize: '10px', color: C.textTer, marginTop: '6px' }}>
                Mean NDVI (range: {ndvi_result.min_ndvi?.toFixed(2)}\u2013{ndvi_result.max_ndvi?.toFixed(2)})
              </div>
            </div>

            {/* Trend Card */}
            <div style={{
              padding: '16px', borderRadius: '8px', textAlign: 'center',
              backgroundColor: `${trendColor}0d`, border: `1px solid ${trendColor}30`,
            }}>
              <div style={{ fontSize: '28px', lineHeight: 1, color: trendColor }}>
                {trendIcon}
              </div>
              <div style={{ fontSize: '11px', fontWeight: 600, color: trendColor, marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {trendLabel}
              </div>
              <div style={{ fontSize: '10px', color: C.textTer, marginTop: '6px' }}>
                2-Year Vegetation Trend
              </div>
            </div>

            {/* Data Quality Card */}
            <div style={{
              padding: '16px', borderRadius: '8px', textAlign: 'center',
              backgroundColor: '#f0f9ff', border: '1px solid #bae6fd',
            }}>
              <div style={{ fontSize: '28px', fontWeight: 800, color: '#0369a1', fontFamily: 'monospace', lineHeight: 1 }}>
                {ndvi_result.data_points || 0}
              </div>
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#0369a1', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Observations
              </div>
              <div style={{ fontSize: '10px', color: C.textTer, marginTop: '6px' }}>
                Sentinel-2 &middot; {confPct}% confidence
              </div>
            </div>
          </div>

          {/* Status checks - compact inline badges */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
            <span style={{
              fontSize: '12px', fontWeight: 600, padding: '5px 12px', borderRadius: '20px',
              backgroundColor: ndvi_result.matches_project_type ? '#f0fdf4' : '#fef2f2',
              color: ndvi_result.matches_project_type ? '#166534' : '#991b1b',
              border: `1px solid ${ndvi_result.matches_project_type ? '#bbf7d0' : '#fecaca'}`,
            }}>
              {ndvi_result.matches_project_type ? '\u2713' : '\u2717'} Project Type Match
            </span>
            <span style={{
              fontSize: '12px', fontWeight: 600, padding: '5px 12px', borderRadius: '20px',
              backgroundColor: !ndvi_result.anomaly_detected ? '#f0fdf4' : '#fef2f2',
              color: !ndvi_result.anomaly_detected ? '#166534' : '#991b1b',
              border: `1px solid ${!ndvi_result.anomaly_detected ? '#bbf7d0' : '#fecaca'}`,
            }}>
              {!ndvi_result.anomaly_detected ? '\u2713' : '\u26a0'} {ndvi_result.anomaly_detected ? 'Anomaly Detected' : 'No Anomalies'}
            </span>
          </div>

          {/* Anomaly alert */}
          {ndvi_result.anomaly_details && (
            <div style={{
              marginBottom: '16px', padding: '12px 16px', borderRadius: '6px',
              backgroundColor: '#fef2f2', border: '1px solid #fecaca',
              display: 'flex', gap: '10px', alignItems: 'flex-start',
            }}>
              <span style={{ fontSize: '16px', lineHeight: 1, flexShrink: 0 }}>{'\u26a0'}</span>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#991b1b', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                  Anomaly Alert
                </div>
                <div style={{ fontSize: '13px', color: '#7f1d1d', lineHeight: 1.5 }}>
                  {ndvi_result.anomaly_details}
                </div>
              </div>
            </div>
          )}

          {/* Vegetation mismatch warning */}
          {ndvi_result.vegetation_mismatch && (
            <div style={{
              marginBottom: '16px', padding: '12px 16px', borderRadius: '6px',
              backgroundColor: '#fffbeb', border: '1px solid #fde68a',
              display: 'flex', gap: '10px', alignItems: 'flex-start',
            }}>
              <span style={{ fontSize: '16px', lineHeight: 1, flexShrink: 0 }}>{'\u26a0'}</span>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#92400e', marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                  Type Mismatch
                </div>
                <div style={{ fontSize: '13px', color: '#78350f', lineHeight: 1.5 }}>
                  {ndvi_result.vegetation_mismatch}
                </div>
              </div>
            </div>
          )}

          {/* NDVI Time Series Chart */}
          {ndvi_result.monthly_series?.length > 0 && (
            <div>
              <div style={{ fontSize: '12px', fontWeight: 700, color: C.text, marginBottom: '12px' }}>
                Vegetation Health Over Time
              </div>
              <div style={{
                height: '180px', backgroundColor: '#fafbfc', borderRadius: '8px',
                border: `1px solid ${C.border}`, padding: '16px 16px 28px 36px',
                position: 'relative',
              }}>
                {/* Y-axis labels */}
                <div style={{ position: 'absolute', left: '8px', top: '14px', fontSize: '10px', color: C.textTer, fontFamily: 'monospace' }}>1.0</div>
                <div style={{ position: 'absolute', left: '8px', top: '42%', fontSize: '10px', color: C.textTer, fontFamily: 'monospace' }}>0.5</div>
                <div style={{ position: 'absolute', left: '8px', bottom: '26px', fontSize: '10px', color: C.textTer, fontFamily: 'monospace' }}>0.0</div>

                {/* Threshold line at 0.4 with label */}
                <div style={{
                  position: 'absolute', left: '36px', right: '16px',
                  top: `${(1 - 0.4) * 70 + 8}%`,
                  borderTop: '1.5px dashed #059669', opacity: 0.4,
                }} />
                <div style={{
                  position: 'absolute', right: '18px',
                  top: `${(1 - 0.4) * 70 + 4}%`,
                  fontSize: '9px', color: '#059669', fontFamily: 'monospace', opacity: 0.6,
                }}>healthy threshold</div>

                {/* Horizontal grid lines */}
                {[0.2, 0.6, 0.8].map(v => (
                  <div key={v} style={{
                    position: 'absolute', left: '36px', right: '16px',
                    top: `${(1 - v) * 70 + 8}%`,
                    borderTop: '1px solid #e5e7eb',
                  }} />
                ))}

                {/* Bars */}
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: '100%' }}>
                  {ndvi_result.monthly_series.map((point, i) => {
                    const pct = Math.max(0, Math.min(1, point.ndvi)) * 100;
                    const barColor = point.ndvi > 0.6 ? '#059669' : point.ndvi > 0.4 ? '#6ee7b7' : point.ndvi > 0.2 ? '#fbbf24' : '#f87171';
                    const isAnomaly = point.ndvi < (ndvi_result.mean_ndvi - 0.2);
                    return (
                      <div key={i} style={{
                        flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
                        height: '100%', justifyContent: 'flex-end', position: 'relative',
                      }}>
                        <div style={{
                          width: '100%', maxWidth: '16px',
                          height: `${pct}%`, minHeight: '2px',
                          backgroundColor: barColor,
                          borderRadius: '2px 2px 0 0',
                          opacity: isAnomaly ? 1 : 0.8,
                          border: isAnomaly ? '1.5px solid #dc2626' : 'none',
                          cursor: 'default',
                        }}
                        title={`${point.month}: NDVI ${point.ndvi.toFixed(3)}`}
                        />
                        {i % 3 === 0 && (
                          <div style={{
                            fontSize: '9px', color: C.textTer, marginTop: '4px', fontFamily: 'monospace',
                            transform: 'rotate(-40deg)', whiteSpace: 'nowrap',
                            transformOrigin: 'top center',
                          }}>{point.month}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chart legend */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                <div style={{ display: 'flex', gap: '12px', fontSize: '10px', color: C.textTer }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#059669', display: 'inline-block' }} /> Dense (&gt;0.6)
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#6ee7b7', display: 'inline-block' }} /> Moderate
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#fbbf24', display: 'inline-block' }} /> Sparse
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#f87171', display: 'inline-block' }} /> Bare
                  </span>
                </div>
                <div style={{ fontSize: '10px', color: C.textTer, fontFamily: 'monospace' }}>
                  ESA Sentinel-2 via Google Earth Engine &middot; {ndvi_result.data_points} obs.
                </div>
              </div>
            </div>
          )}
        </LayerCard>
        );
      })() : (
        <div style={{
          marginTop: '8px', padding: '12px 16px', borderRadius: '4px',
          backgroundColor: C.bg, border: `1px solid ${C.border}`,
          fontSize: '12px', color: C.textTer, fontFamily: 'monospace',
        }}>
          NDVI: {ndvi_result?.error || 'Satellite analysis not available for this verification.'}
        </div>
      )}
    </div>
  );
}
