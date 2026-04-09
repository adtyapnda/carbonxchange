export default function ScoreGauge({ score, verdict, size = 'large' }) {
  const getColor = (s) => {
    if (s >= 70) return '#059669';
    if (s >= 40) return '#d97706';
    return '#dc2626';
  };

  const color = getColor(score);
  const isLarge = size === 'large';
  const dim = isLarge ? 160 : 90;
  const r = isLarge ? 64 : 36;
  const sw = isLarge ? 8 : 5;
  const cx = dim / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ position: 'relative', width: `${dim}px`, height: `${dim}px`, margin: '0 auto' }}>
        <svg width={dim} height={dim} viewBox={`0 0 ${dim} ${dim}`}>
          <circle cx={cx} cy={cx} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={sw} />
          <circle
            cx={cx} cy={cx} r={r} fill="none"
            stroke={color} strokeWidth={sw}
            strokeLinecap="round"
            strokeDasharray={circumference} strokeDashoffset={offset}
            transform={`rotate(-90 ${cx} ${cx})`}
            style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)' }}
          />
        </svg>
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)', textAlign: 'center',
        }}>
          <div style={{
            fontSize: isLarge ? '44px' : '24px', fontWeight: 700, color: '#fff',
            lineHeight: 1,
          }}>
            {score}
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
        }}>
          {verdict}
        </div>
      )}
    </div>
  );
}
