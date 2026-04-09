import { useState } from 'react';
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

function LayerScore({ label, score }) {
  const barColor = score >= 70 ? C.accent : score >= 40 ? C.warn : C.danger;
  return (
    <div style={{ marginBottom: '10px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
        <span style={{ fontSize: '12px', fontWeight: 500, color: 'rgba(255,255,255,0.7)' }}>{label}</span>
        <span style={{ fontSize: '12px', fontWeight: 600, color: barColor, fontFamily: 'monospace' }}>{score}/100</span>
      </div>
      <div style={{ height: '4px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
        <div style={{
          height: '100%', width: `${score}%`, backgroundColor: barColor,
          borderRadius: '2px', transition: 'width 1s ease-out',
        }} />
      </div>
    </div>
  );
}

function StatCard({ label, value, status }) {
  const borderColor = status === 'good' ? C.accent : status === 'bad' ? C.danger : status === 'warn' ? C.warn : C.border;
  const valueColor = status === 'good' ? C.accent : status === 'bad' ? C.danger : status === 'warn' ? C.warn : C.text;
  return (
    <div style={{
      padding: '16px 18px', borderRadius: '6px', border: `1px solid ${C.border}`,
      borderLeft: `3px solid ${borderColor}`, backgroundColor: C.card, flex: 1, minWidth: '130px',
    }}>
      <div style={{ fontSize: '12px', color: C.textSec, marginBottom: '8px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
      <div style={{ fontSize: '20px', fontWeight: 700, color: valueColor }}>{value}</div>
    </div>
  );
}

function LayerCard({ title, tag, children, defaultOpen = false, score }) {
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
        <span style={{ flex: 1, textAlign: 'left', fontSize: '15px', fontWeight: 600, color: C.text }}>{title}</span>
        {score !== undefined && (
          <span style={{
            fontSize: '14px', fontWeight: 700, color: scoreColor,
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

export default function Report({ report, projectData }) {
  if (!report) return null;

  const { registry_result, document_result, news_result, geospatial_result, ndvi_result } = report;
  const scoreColor = report.credibility_score >= 70 ? C.accent : report.credibility_score >= 40 ? C.warn : C.danger;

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

  return (
    <div>
      <div style={{
        backgroundColor: C.navy, borderRadius: '6px', padding: '28px', marginBottom: '16px',
        display: 'flex', gap: '28px', alignItems: 'center', color: '#fff',
      }}>
        <ScoreGauge score={report.credibility_score} verdict={report.verdict} size="large" />
        <div style={{ flex: 1 }}>
          <h2 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 6px 0', color: '#fff' }}>
            {report.project_name}
          </h2>
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', margin: '0 0 20px 0' }}>
            Analyzed {new Date(report.analyzed_at).toLocaleString()} &middot; {layerCount}-Layer AI Verification
            {report.ndvi_incorporated && <span style={{ color: '#6ee7b7', marginLeft: '6px' }}>+ Sentinel-2 NDVI</span>}
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 24px' }}>
            <LayerScore label="Registry" score={Math.max(0, regScore)} />
            <LayerScore label="Document" score={Math.max(0, docScore)} />
            <LayerScore label="News" score={Math.max(0, newsScore)} />
            <LayerScore label="Geospatial" score={Math.max(0, Math.min(100, geoScore))} />
            {ndviScore !== null && <LayerScore label="NDVI Satellite" score={Math.max(0, Math.min(100, ndviScore))} />}
          </div>
        </div>
      </div>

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

      <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
        <StatCard
          label="Registry Status"
          value={registry_result?.is_registered ? 'Registered' : 'Not Found'}
          status={registry_result?.is_registered ? 'good' : 'bad'}
        />
        <StatCard
          label="Greenwash Score"
          value={document_result ? `${(document_result.greenwashing_score * 100).toFixed(0)}%` : 'N/A'}
          status={document_result ? (document_result.greenwashing_score < 0.2 ? 'good' : document_result.greenwashing_score < 0.5 ? 'warn' : 'bad') : 'neutral'}
        />
        <StatCard
          label="Controversies"
          value={news_result ? news_result.controversies.length : 'N/A'}
          status={news_result ? (news_result.controversies.length === 0 ? 'good' : news_result.controversies.length < 3 ? 'warn' : 'bad') : 'neutral'}
        />
        <StatCard
          label="Land Use Match"
          value={geospatial_result ? (geospatial_result.land_use_match ? 'Match' : 'Mismatch') : 'N/A'}
          status={geospatial_result ? (geospatial_result.land_use_match ? 'good' : 'bad') : 'neutral'}
        />
        <StatCard
          label="Red Flags"
          value={report.red_flags.length}
          status={report.red_flags.length === 0 ? 'good' : report.red_flags.length < 3 ? 'warn' : 'bad'}
        />
      </div>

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

      <h3 style={{ fontSize: '12px', fontWeight: 600, color: C.textTer, margin: '0 0 12px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        Detailed Layer Analysis
      </h3>

      {registry_result && (
        <LayerCard title="Registry Check" tag="L1" defaultOpen score={Math.max(0, regScore)}>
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
        <LayerCard title="Document Intelligence" tag="L2" score={Math.max(0, docScore)}>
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
        <LayerCard title="News & Controversy Scan" tag="L3" score={Math.max(0, newsScore)}>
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
        <LayerCard title="Geospatial Consistency" tag="L4" score={Math.max(0, Math.min(100, geoScore))}>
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

      {ndvi_result?.available ? (
        <LayerCard title="NDVI Satellite Analysis" tag="L5" defaultOpen score={ndviScore !== null ? Math.max(0, Math.min(100, ndviScore)) : undefined}>
          <DetailRow label="Vegetation Health" value={ndvi_result.vegetation_health || 'N/A'}
            status={ndvi_result.mean_ndvi > 0.4 ? 'good' : ndvi_result.mean_ndvi > 0.2 ? undefined : 'bad'} />
          <DetailRow label="Mean NDVI" value={ndvi_result.mean_ndvi?.toFixed(4) || 'N/A'} />
          <DetailRow label="NDVI Range" value={`${ndvi_result.min_ndvi?.toFixed(3) || '?'} — ${ndvi_result.max_ndvi?.toFixed(3) || '?'}`} />
          <DetailRow label="Vegetation Trend" value={
            ndvi_result.ndvi_trend === 'increasing' ? 'Increasing' :
            ndvi_result.ndvi_trend === 'decreasing' ? 'Decreasing' :
            ndvi_result.ndvi_trend === 'stable' ? 'Stable' : ndvi_result.ndvi_trend || 'N/A'
          } status={ndvi_result.ndvi_trend === 'increasing' ? 'good' : ndvi_result.ndvi_trend === 'decreasing' ? 'bad' : undefined} />
          <DetailRow label="Anomaly Detected" value={ndvi_result.anomaly_detected ? 'YES' : 'No'}
            status={ndvi_result.anomaly_detected ? 'bad' : 'good'} />
          <DetailRow label="Matches Project Type" value={ndvi_result.matches_project_type ? 'Yes' : 'No'}
            status={ndvi_result.matches_project_type ? 'good' : 'bad'} />
          <DetailRow label="Data Points (Sentinel-2)" value={ndvi_result.data_points || 0} />
          <DetailRow label="Confidence" value={`${((ndvi_result.confidence || 0) * 100).toFixed(0)}%`} />

          {ndvi_result.anomaly_details && (
            <div style={{
              marginTop: '10px', padding: '10px 14px', borderRadius: '4px',
              backgroundColor: C.dangerBg, borderLeft: `2px solid ${C.danger}`,
              fontSize: '12px', color: C.danger,
            }}>
              {ndvi_result.anomaly_details}
            </div>
          )}

          {ndvi_result.vegetation_mismatch && (
            <div style={{
              marginTop: '8px', padding: '10px 14px', borderRadius: '4px',
              backgroundColor: C.warnBg, borderLeft: `2px solid ${C.warn}`,
              fontSize: '12px', color: C.warn,
            }}>
              {ndvi_result.vegetation_mismatch}
            </div>
          )}

          {ndvi_result.monthly_series?.length > 0 && (
            <div style={{ marginTop: '16px' }}>
              <div style={{ fontSize: '11px', fontWeight: 600, color: C.textTer, marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                NDVI Vegetation Index — 2-Year Time Series
              </div>
              <div style={{
                height: '140px', backgroundColor: C.bg, borderRadius: '4px',
                border: `1px solid ${C.border}`, padding: '10px 16px',
                display: 'flex', alignItems: 'flex-end', gap: '1px',
                position: 'relative',
              }}>
                <div style={{ position: 'absolute', left: '4px', top: '8px', fontSize: '9px', color: C.textTer, fontFamily: 'monospace' }}>1.0</div>
                <div style={{ position: 'absolute', left: '4px', top: '45%', fontSize: '9px', color: C.textTer, fontFamily: 'monospace' }}>0.5</div>
                <div style={{ position: 'absolute', left: '4px', bottom: '8px', fontSize: '9px', color: C.textTer, fontFamily: 'monospace' }}>0.0</div>
                <div style={{
                  position: 'absolute', left: '24px', right: '8px',
                  top: `${(1 - 0.4) * 80 + 10}%`,
                  borderTop: '1px dashed rgba(5,150,105,0.3)',
                }} />

                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1px', flex: 1, height: '100%', paddingLeft: '24px' }}>
                  {ndvi_result.monthly_series.map((point, i) => {
                    const pct = Math.max(0, Math.min(1, point.ndvi)) * 100;
                    const barColor = point.ndvi > 0.6 ? '#059669' : point.ndvi > 0.4 ? '#6ee7b7' : point.ndvi > 0.2 ? '#fbbf24' : '#f87171';
                    return (
                      <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                        <div style={{
                          width: '100%', maxWidth: '14px',
                          height: `${pct}%`, minHeight: '2px',
                          backgroundColor: barColor, borderRadius: '1px 1px 0 0',
                          opacity: 0.85,
                        }}
                        title={`${point.month}: NDVI ${point.ndvi.toFixed(3)}`}
                        />
                        {i % 4 === 0 && (
                          <div style={{
                            fontSize: '7px', color: C.textTer, marginTop: '2px', fontFamily: 'monospace',
                            transform: 'rotate(-45deg)', whiteSpace: 'nowrap',
                          }}>{point.month}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              <div style={{ fontSize: '10px', color: C.textTer, marginTop: '4px', textAlign: 'right', fontFamily: 'monospace' }}>
                Source: ESA Copernicus Sentinel-2 via Google Earth Engine &middot; {ndvi_result.data_points} obs.
              </div>
            </div>
          )}
        </LayerCard>
      ) : (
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
