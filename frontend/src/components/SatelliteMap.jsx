export default function SatelliteMap({ latitude, longitude, zoom = 12, height = 260, label }) {
  if (!latitude || !longitude) return null;

  const n = Math.pow(2, zoom);
  const xtile = Math.floor(((longitude + 180) / 360) * n);
  const ytile = Math.floor(
    ((1 - Math.log(Math.tan((latitude * Math.PI) / 180) + 1 / Math.cos((latitude * Math.PI) / 180)) / Math.PI) / 2) * n
  );

  const tiles = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      tiles.push({
        x: xtile + dx,
        y: ytile + dy,
        dx,
        dy,
      });
    }
  }

  return (
    <div style={{
      borderRadius: '8px', overflow: 'hidden', position: 'relative',
      height: `${height}px`, backgroundColor: '#1a2332',
    }}>
      <div style={{
        position: 'absolute',
        width: '768px', height: '768px',
        top: '50%', left: '50%',
        transform: 'translate(-50%, -50%)',
      }}>
        {tiles.map((tile) => (
          <img
            key={`${tile.x}-${tile.y}`}
            src={`https://tile.openstreetmap.org/${zoom}/${tile.x}/${tile.y}.png`}
            alt=""
            style={{
              position: 'absolute',
              width: '256px', height: '256px',
              left: `${(tile.dx + 1) * 256}px`,
              top: `${(tile.dy + 1) * 256}px`,
              imageRendering: 'auto',
            }}
            loading="eager"
          />
        ))}
      </div>

      <div style={{
        position: 'absolute', top: '50%', left: '50%',
        transform: 'translate(-50%, -100%)',
        zIndex: 10, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))',
      }}>
        <svg width="32" height="42" viewBox="0 0 32 42">
          <path d="M16 0C7.16 0 0 7.16 0 16c0 12 16 26 16 26s16-14 16-26C32 7.16 24.84 0 16 0z" fill="#d63031"/>
          <circle cx="16" cy="16" r="7" fill="#fff"/>
        </svg>
      </div>

      <div style={{
        position: 'absolute', bottom: '10px', left: '10px',
        backgroundColor: 'rgba(0,0,0,0.7)', color: '#fff',
        padding: '4px 10px', borderRadius: '4px',
        fontSize: '11px', fontFamily: 'monospace', zIndex: 10,
        backdropFilter: 'blur(4px)',
      }}>
        {latitude.toFixed(4)}°N, {longitude.toFixed(4)}°E
      </div>

      {label && (
        <div style={{
          position: 'absolute', top: '10px', left: '10px',
          backgroundColor: 'rgba(0,0,0,0.7)', color: '#fff',
          padding: '4px 10px', borderRadius: '4px',
          fontSize: '11px', fontWeight: 600, zIndex: 10,
          backdropFilter: 'blur(4px)',
        }}>
          {label}
        </div>
      )}

      <div style={{
        position: 'absolute', top: '10px', right: '10px',
        display: 'flex', flexDirection: 'column', gap: '2px', zIndex: 10,
      }}>
        <div style={{
          width: '28px', height: '28px', backgroundColor: 'rgba(255,255,255,0.9)',
          borderRadius: '4px 4px 0 0', display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontSize: '16px', color: '#333', fontWeight: 700,
        }}>+</div>
        <div style={{
          width: '28px', height: '28px', backgroundColor: 'rgba(255,255,255,0.9)',
          borderRadius: '0 0 4px 4px', display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontSize: '16px', color: '#333', fontWeight: 700,
        }}>−</div>
      </div>

      <div style={{
        position: 'absolute', bottom: '2px', right: '4px',
        fontSize: '9px', color: 'rgba(255,255,255,0.5)', zIndex: 10,
      }}>
        © OpenStreetMap
      </div>
    </div>
  );
}
