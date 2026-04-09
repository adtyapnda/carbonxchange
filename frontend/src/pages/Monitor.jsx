import { useState, useEffect } from 'react';
import { getMonitoredProjects, rescanProject, rescanAll, getAlerts, acknowledgeAlert, removeFromMonitoring, getMonitoredProject } from '../api/client';
import Report from '../components/Report';

const C = {
  navy: '#111827', text: '#111827', textSec: '#4b5563', textTer: '#6b7280',
  border: '#d1d5db', bg: '#f3f4f6', card: '#fff',
  accent: '#166534', accentBg: '#f0fdf4',
  warn: '#92400e', warnBg: '#fffbeb',
  danger: '#991b1b', dangerBg: '#fef2f2',
};

function timeAgo(iso) {
  if (!iso) return 'Never';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function StatBox({ label, value, color }) {
  return (
    <div style={{ padding: '16px 20px', backgroundColor: C.card, borderRadius: '6px', border: `1px solid ${C.border}`, flex: 1, minWidth: '140px' }}>
      <div style={{ fontSize: '12px', color: C.textTer, marginBottom: '6px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
      <div style={{ fontSize: '24px', fontWeight: 700, color: color || C.text }}>{value}</div>
    </div>
  );
}

function AlertBanner({ alerts, onAcknowledge }) {
  const critical = alerts.filter(a => a.severity === 'critical' && !a.acknowledged);
  if (critical.length === 0) return null;
  return (
    <div style={{
      padding: '14px 20px', backgroundColor: C.dangerBg, border: `1px solid #fca5a5`,
      borderRadius: '6px', marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    }}>
      <div>
        <div style={{ fontSize: '14px', fontWeight: 600, color: C.danger }}>{critical.length} Critical Alert{critical.length > 1 ? 's' : ''}</div>
        <div style={{ fontSize: '13px', color: C.danger, marginTop: '2px' }}>{critical[0].message}</div>
      </div>
      <button onClick={() => onAcknowledge(critical[0].id)} style={{
        padding: '6px 14px', borderRadius: '4px', border: `1px solid ${C.danger}`,
        backgroundColor: 'transparent', color: C.danger, fontSize: '12px', fontWeight: 600, cursor: 'pointer',
      }}>Dismiss</button>
    </div>
  );
}

function ProjectCard({ project, onRescan, onView, onRemove, scanning }) {
  const scoreColor = (project.latest_score || 0) >= 70 ? C.accent : (project.latest_score || 0) >= 40 ? C.warn : C.danger;
  return (
    <div style={{
      backgroundColor: C.card, borderRadius: '6px', border: `1px solid ${C.border}`,
      padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: '15px', fontWeight: 600, color: C.text }}>{project.project_name}</div>
          <div style={{ fontSize: '12px', color: C.textTer, marginTop: '2px' }}>{project.registry_id} · {project.project_type || 'Unknown'}</div>
        </div>
        {project.latest_score != null && (
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '24px', fontWeight: 700, color: scoreColor }}>{project.latest_score}</div>
            <div style={{ fontSize: '10px', color: C.textTer }}>/100</div>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '12px', fontSize: '12px', color: C.textSec }}>
        <span>Last scan: {timeAgo(project.last_scan_at)}</span>
        {project.alert_count > 0 && (
          <span style={{ color: C.danger, fontWeight: 600 }}>{project.alert_count} alert{project.alert_count > 1 ? 's' : ''}</span>
        )}
      </div>

      {project.latest_verdict && (
        <div style={{
          display: 'inline-block', alignSelf: 'flex-start',
          padding: '3px 10px', borderRadius: '4px', fontSize: '11px', fontWeight: 600,
          backgroundColor: project.latest_verdict === 'Verified' ? C.accentBg : project.latest_verdict === 'Suspicious' ? C.warnBg : C.dangerBg,
          color: project.latest_verdict === 'Verified' ? C.accent : project.latest_verdict === 'Suspicious' ? C.warn : C.danger,
        }}>{project.latest_verdict}</div>
      )}

      <div style={{ display: 'flex', gap: '8px', borderTop: `1px solid ${C.border}`, paddingTop: '12px' }}>
        <button onClick={() => onView(project.id)} style={{
          flex: 1, padding: '8px', borderRadius: '4px', border: `1px solid ${C.border}`,
          backgroundColor: C.card, color: C.text, fontSize: '12px', fontWeight: 600, cursor: 'pointer',
        }}>View History</button>
        <button onClick={() => onRescan(project.id)} disabled={scanning} style={{
          flex: 1, padding: '8px', borderRadius: '4px', border: 'none',
          backgroundColor: C.navy, color: '#fff', fontSize: '12px', fontWeight: 600,
          cursor: scanning ? 'wait' : 'pointer', opacity: scanning ? 0.6 : 1,
        }}>{scanning ? 'Scanning...' : 'Re-scan'}</button>
        <button onClick={() => onRemove(project.id)} style={{
          padding: '8px 12px', borderRadius: '4px', border: `1px solid ${C.border}`,
          backgroundColor: C.card, color: C.textTer, fontSize: '12px', cursor: 'pointer',
        }}>x</button>
      </div>
    </div>
  );
}

export default function Monitor() {
  const [projects, setProjects] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [scanningId, setScanningId] = useState(null);
  const [scanningAll, setScanningAll] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectDetail, setProjectDetail] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [pRes, aRes] = await Promise.all([getMonitoredProjects(), getAlerts(true)]);
      setProjects(pRes.projects || []);
      setAlerts(aRes.alerts || []);
    } catch (e) {
      console.error('Failed to fetch monitoring data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleRescan = async (id) => {
    setScanningId(id);
    try {
      await rescanProject(id);
      await fetchData();
    } catch (e) {
      console.error('Rescan failed:', e);
    } finally {
      setScanningId(null);
    }
  };

  const handleRescanAll = async () => {
    setScanningAll(true);
    try {
      await rescanAll();
      await fetchData();
    } catch (e) {
      console.error('Rescan all failed:', e);
    } finally {
      setScanningAll(false);
    }
  };

  const handleView = async (id) => {
    setSelectedProject(id);
    setSelectedReport(null);
    try {
      const data = await getMonitoredProject(id);
      setProjectDetail(data);
    } catch (e) {
      console.error('Failed to load project:', e);
    }
  };

  const handleAcknowledge = async (alertId) => {
    await acknowledgeAlert(alertId);
    await fetchData();
  };

  const handleRemove = async (id) => {
    await removeFromMonitoring(id);
    if (selectedProject === id) {
      setSelectedProject(null);
      setProjectDetail(null);
    }
    await fetchData();
  };

  const criticalCount = alerts.filter(a => a.severity === 'critical').length;
  const avgScore = projects.length ? Math.round(projects.reduce((s, p) => s + (p.latest_score || 0), 0) / projects.length) : 0;

  if (loading) {
    return (
      <div style={{ backgroundColor: C.bg, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontSize: '14px', color: C.textTer }}>Loading monitoring dashboard...</div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: C.bg, minHeight: '100vh' }}>
      <div style={{ backgroundColor: C.card, borderBottom: `1px solid ${C.border}`, padding: '10px 0' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '0 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: '12px', color: C.textTer }}>Real-Time Project Monitoring</div>
          <button onClick={handleRescanAll} disabled={scanningAll || projects.length === 0} style={{
            padding: '6px 16px', borderRadius: '4px', border: 'none',
            backgroundColor: C.navy, color: '#fff', fontSize: '12px', fontWeight: 600,
            cursor: scanningAll ? 'wait' : 'pointer', opacity: scanningAll ? 0.6 : 1,
          }}>{scanningAll ? 'Scanning all...' : 'Re-scan All'}</button>
        </div>
      </div>

      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '24px 32px' }}>
        <AlertBanner alerts={alerts} onAcknowledge={handleAcknowledge} />

        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
          <StatBox label="Monitored Projects" value={projects.length} />
          <StatBox label="Average Score" value={avgScore} color={avgScore >= 70 ? C.accent : avgScore >= 40 ? C.warn : C.danger} />
          <StatBox label="Active Alerts" value={criticalCount} color={criticalCount > 0 ? C.danger : C.accent} />
          <StatBox label="Last Scan" value={projects.length ? timeAgo(projects[0]?.last_scan_at) : 'N/A'} />
        </div>

        {projects.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '60px 0', backgroundColor: C.card,
            borderRadius: '6px', border: `1px solid ${C.border}`,
          }}>
            <div style={{ fontSize: '16px', fontWeight: 600, color: C.textSec, marginBottom: '8px' }}>No projects being monitored</div>
            <div style={{ fontSize: '13px', color: C.textTer }}>Verify a project first, then click "Add to Monitoring" from the report.</div>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '24px' }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '12px' }}>
                {projects.map(p => (
                  <ProjectCard
                    key={p.id} project={p}
                    onRescan={handleRescan} onView={handleView} onRemove={handleRemove}
                    scanning={scanningId === p.id}
                  />
                ))}
              </div>
            </div>

            {selectedProject && projectDetail && (
              <div style={{ width: '480px', flexShrink: 0 }}>
                <div style={{
                  backgroundColor: C.card, borderRadius: '6px', border: `1px solid ${C.border}`,
                  padding: '20px', position: 'sticky', top: '72px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '15px', fontWeight: 600, color: C.text, margin: 0 }}>
                      {projectDetail.project?.project_name}
                    </h3>
                    <button onClick={() => { setSelectedProject(null); setProjectDetail(null); setSelectedReport(null); }}
                      style={{ border: 'none', background: 'none', fontSize: '18px', color: C.textTer, cursor: 'pointer' }}>x</button>
                  </div>

                  {projectDetail.alerts?.length > 0 && (
                    <div style={{ marginBottom: '16px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: C.textTer, marginBottom: '8px', textTransform: 'uppercase' }}>Active Alerts</div>
                      {projectDetail.alerts.map(a => (
                        <div key={a.id} style={{
                          padding: '8px 12px', marginBottom: '4px', borderRadius: '4px', fontSize: '12px',
                          backgroundColor: a.severity === 'critical' ? C.dangerBg : a.severity === 'warning' ? C.warnBg : C.bg,
                          borderLeft: `2px solid ${a.severity === 'critical' ? C.danger : a.severity === 'warning' ? C.warn : C.accent}`,
                          color: a.severity === 'critical' ? C.danger : a.severity === 'warning' ? C.warn : C.textSec,
                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        }}>
                          <span>{a.message}</span>
                          <button onClick={() => handleAcknowledge(a.id)} style={{
                            border: 'none', background: 'none', fontSize: '10px', color: C.textTer, cursor: 'pointer', fontWeight: 600,
                          }}>ACK</button>
                        </div>
                      ))}
                    </div>
                  )}

                  {projectDetail.history?.length > 0 && (
                    <div style={{ marginBottom: '16px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: C.textTer, marginBottom: '8px', textTransform: 'uppercase' }}>Score History</div>
                      <div style={{
                        height: '80px', display: 'flex', alignItems: 'flex-end', gap: '3px',
                        padding: '8px', backgroundColor: C.bg, borderRadius: '4px', border: `1px solid ${C.border}`,
                      }}>
                        {[...projectDetail.history].reverse().map((scan, i) => {
                          const pct = (scan.credibility_score / 100) * 100;
                          const color = scan.credibility_score >= 70 ? C.accent : scan.credibility_score >= 40 ? C.warn : C.danger;
                          return (
                            <div key={scan.id} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', cursor: 'pointer' }}
                              onClick={() => setSelectedReport(scan)}
                            >
                              <div style={{
                                width: '100%', maxWidth: '24px', height: `${pct}%`, minHeight: '4px',
                                backgroundColor: color, borderRadius: '2px 2px 0 0', opacity: 0.8,
                              }} title={`${scan.scanned_at}: ${scan.credibility_score}/100`} />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div style={{ fontSize: '11px', fontWeight: 600, color: C.textTer, marginBottom: '8px', textTransform: 'uppercase' }}>Scan History</div>
                  {projectDetail.history?.map(scan => (
                    <div key={scan.id} onClick={() => setSelectedReport(scan)} style={{
                      padding: '10px 12px', marginBottom: '4px', borderRadius: '4px', cursor: 'pointer',
                      backgroundColor: selectedReport?.id === scan.id ? C.accentBg : C.bg,
                      border: `1px solid ${selectedReport?.id === scan.id ? '#a7f3d0' : C.border}`,
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    }}>
                      <div>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: C.text }}>{timeAgo(scan.scanned_at)}</div>
                        <div style={{ fontSize: '10px', color: C.textTer }}>Layers: {scan.layers_run?.join(', ')}</div>
                      </div>
                      <div style={{
                        fontSize: '14px', fontWeight: 700,
                        color: scan.credibility_score >= 70 ? C.accent : scan.credibility_score >= 40 ? C.warn : C.danger,
                      }}>{scan.credibility_score}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {selectedReport?.full_report && (
          <div style={{ marginTop: '24px' }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: C.textTer, marginBottom: '12px', textTransform: 'uppercase' }}>
              Scan Report — {timeAgo(selectedReport.scanned_at)}
            </div>
            <Report report={selectedReport.full_report} projectData={projectDetail?.project} />
          </div>
        )}
      </div>
    </div>
  );
}
