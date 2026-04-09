import { useState, useEffect } from 'react';

export default function ScoreGauge({ score, verdict, size = 'large', animate = false }) {
  const [displayScore, setDisplayScore] = useState(animate ? 0 : score);
  const [showVerdict, setShowVerdict] = useState(!animate);

  useEffect(() => {
    if (!animate) { setDisplayScore(score); setShowVerdict(true); return; }
    setDisplayScore(0);
    setShowVerdict(false);
    const duration = 1600;
    const start = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    let raf;
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      setDisplayScore(Math.round(ease(t) * score));
      if (t < 1) raf = requestAnimationFrame(tick);
      else setTimeout(() => setShowVerdict(true), 200);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [score, animate]);

  const getColor = (s) => {
    if (s >= 70) return '#059669';
    if (s >= 40) return '#d97706';
    return '#dc2626';
  };

  const color = getColor(score);
  const displayColor = getColor(displayScore);
  const isLarge = size === 'large';
  const dim = isLarge ? 160 : 90;
  const r = isLarge ? 64 : 36;
  const sw = isLarge ? 8 : 5;
  const cx = dim / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (displayScore / 100) * circumference;

  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ position: 'relative', width: `${dim}px`, height: `${dim}px`, margin: '0 auto' }}>
        <svg width={dim} height={dim} viewBox={`0 0 ${dim} ${dim}`}>
          <circle cx={cx} cy={cx} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={sw} />
          <circle
            cx={cx} cy={cx} r={r} fill="none"
            stroke={displayColor} strokeWidth={sw}
            strokeLinecap="round"
            strokeDasharray={circumference} strokeDashoffset={offset}
            transform={`rotate(-90 ${cx} ${cx})`}
          />
        </svg>
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)', textAlign: 'center',
        }}>
          <div style={{
            fontSize: isLarge ? '44px' : '24px', fontWeight: 700, color: '#fff',
            lineHeight: 1, fontFamily: 'monospace',
          }}>
            {displayScore}
          </div>
          <div style={{ fontSize: isLarge ? '13px' : '10px', color: 'rgba(255,255,255,0.4)', marginTop: '4px' }}>
            / 100
          </div>
        </div>
      </div>

      {isLarge && verdict && (
        <div style={{
          display: 'inline-block', marginTop: '12px',
          padding: '6px 20px', borderRadius: '4px',
          backgroundColor: verdict === 'Verified' ? 'rgba(5,150,105,0.15)' : verdict === 'Suspicious' ? 'rgba(217,119,6,0.15)' : 'rgba(220,38,38,0.15)',
          color: color,
          border: `1px solid ${color}30`,
          fontSize: '13px', fontWeight: 600, fontFamily: 'monospace',
          opacity: showVerdict ? 1 : 0,
          transform: showVerdict ? 'translateY(0)' : 'translateY(8px)',
          transition: 'opacity 0.4s, transform 0.4s',
        }}>
          {verdict}
        </div>
      )}
    </div>
  );
}
