import React from 'react';

export default function RedFlags({ flags }) {
  if (!flags || flags.length === 0) {
    return (
      <div style={{
        padding: '16px',
        backgroundColor: '#d1fae5',
        borderRadius: '8px',
        color: '#065f46',
        fontSize: '14px',
        fontWeight: 500,
      }}>
        No red flags detected
      </div>
    );
  }

  const getSeverityColor = (flag) => {
    const lower = flag.toLowerCase();
    if (lower.includes('[high]') || lower.includes('fraud') || lower.includes('retired') ||
        lower.includes('incompatible') || lower.includes('double counting') || lower.includes('ocean')) {
      return { bg: '#fee2e2', border: '#fca5a5', dot: '#dc2626' };
    }
    if (lower.includes('[medium]') || lower.includes('mismatch') || lower.includes('inconsisten')) {
      return { bg: '#fef3c7', border: '#fcd34d', dot: '#d97706' };
    }
    return { bg: '#f3f4f6', border: '#d1d5db', dot: '#6b7280' };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {flags.map((flag, index) => {
        const colors = getSeverityColor(flag);
        return (
          <div
            key={index}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              padding: '10px 14px',
              backgroundColor: colors.bg,
              borderRadius: '8px',
              borderLeft: `4px solid ${colors.border}`,
              fontSize: '13px',
              lineHeight: 1.5,
              color: '#374151',
            }}
          >
            <span style={{
              display: 'inline-block',
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: colors.dot,
              marginTop: '5px',
              flexShrink: 0,
            }} />
            <span>{flag}</span>
          </div>
        );
      })}
    </div>
  );
}
