import { useRef, useEffect } from 'react';

const DEG = Math.PI / 180;

// Real locations of the data source APIs
const DATA_SOURCES = [
  { lat: 38.9, lon: -77.0, label: 'Verra VCS' },
  { lat: 46.2, lon: 6.1, label: 'Gold Standard' },
  { lat: 37.8, lon: -122.4, label: 'Earth Engine' },
  { lat: 53.3, lon: -6.3, label: 'DuckDuckGo' },
  { lat: 49.9, lon: 8.7, label: 'ESA Sentinel-2' },
];

export default function Globe({ latitude, longitude, size = 280 }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const R = size / 2 - 16;

    const tgtLat = (latitude || 20) * DEG;
    const tgtLon = (longitude || 78) * DEG;

    const startTime = performance.now();
    const spinDuration = 2500;
    const settleDuration = 1500;
    const totalSettle = spinDuration + settleDuration;

    function project(lat, lon, rotY, radiusMul = 1) {
      const r = R * radiusMul;
      const x = r * Math.cos(lat) * Math.sin(lon - rotY);
      const y = -r * Math.sin(lat);
      const z = Math.cos(lat) * Math.cos(lon - rotY);
      return { x: cx + x, y: cy + y, z, visible: z > 0 };
    }

    function greatCirclePoint(lat1, lon1, lat2, lon2, t) {
      const ax = Math.cos(lat1) * Math.cos(lon1);
      const ay = Math.sin(lat1);
      const az = Math.cos(lat1) * Math.sin(lon1);
      const bx = Math.cos(lat2) * Math.cos(lon2);
      const by = Math.sin(lat2);
      const bz = Math.cos(lat2) * Math.sin(lon2);
      const dot = ax * bx + ay * by + az * bz;
      const omega = Math.acos(Math.max(-1, Math.min(1, dot)));
      if (omega < 0.001) return { lat: lat1, lon: lon1 };
      const sinO = Math.sin(omega);
      const a = Math.sin((1 - t) * omega) / sinO;
      const b = Math.sin(t * omega) / sinO;
      const x = a * ax + b * bx;
      const y = a * ay + b * by;
      const z = a * az + b * bz;
      return { lat: Math.asin(y), lon: Math.atan2(z, x) };
    }

    function draw(now) {
      const elapsed = now - startTime;

      // Rotation: spin fast, then ease into target longitude
      let rotY;
      if (elapsed < spinDuration) {
        rotY = (elapsed / 1000) * 1.8;
      } else {
        const t = Math.min((elapsed - spinDuration) / settleDuration, 1);
        const ease = 1 - Math.pow(1 - t, 3);
        const spinEnd = (spinDuration / 1000) * 1.8;
        let target = tgtLon;
        while (target - spinEnd > Math.PI) target -= Math.PI * 2;
        while (target - spinEnd < -Math.PI) target += Math.PI * 2;
        rotY = spinEnd + (target - spinEnd) * ease;
      }

      ctx.clearRect(0, 0, size, size);

      // Ambient glow
      const glowGrad = ctx.createRadialGradient(cx, cy, R * 0.7, cx, cy, R * 1.5);
      glowGrad.addColorStop(0, 'rgba(5, 150, 105, 0.07)');
      glowGrad.addColorStop(1, 'rgba(5, 150, 105, 0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(0, 0, size, size);

      // Globe sphere
      const sphereGrad = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.05, cx, cy, R);
      sphereGrad.addColorStop(0, '#1a2332');
      sphereGrad.addColorStop(1, '#0c1220');
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = sphereGrad;
      ctx.fill();

      // Edge ring
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(5, 150, 105, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Grid dots
      for (let lat = -80; lat <= 80; lat += 8) {
        for (let lon = -180; lon <= 170; lon += 8) {
          const p = project(lat * DEG, lon * DEG, rotY);
          if (p.visible) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 0.8, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(5, 150, 105, ${0.07 + p.z * 0.13})`;
            ctx.fill();
          }
        }
      }

      // Meridians
      for (let lon = -180; lon < 180; lon += 30) {
        ctx.beginPath();
        let started = false;
        for (let lat = -90; lat <= 90; lat += 3) {
          const p = project(lat * DEG, lon * DEG, rotY);
          if (p.visible) {
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          } else started = false;
        }
        ctx.strokeStyle = 'rgba(5, 150, 105, 0.06)';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }

      // Parallels
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let started = false;
        for (let lon = -180; lon <= 180; lon += 3) {
          const p = project(lat * DEG, lon * DEG, rotY);
          if (p.visible) {
            if (!started) { ctx.moveTo(p.x, p.y); started = true; }
            else ctx.lineTo(p.x, p.y);
          } else started = false;
        }
        ctx.strokeStyle = 'rgba(5, 150, 105, 0.06)';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }

      // Data stream arcs
      if (elapsed > spinDuration * 0.7) {
        DATA_SOURCES.forEach((src, i) => {
          const arcDelay = spinDuration * 0.7 + i * 500;
          if (elapsed < arcDelay) return;

          const arcElapsed = elapsed - arcDelay;
          const arcDuration = 2200;
          const progress = Math.min(arcElapsed / arcDuration, 1);
          const fadeOut = progress > 0.8 ? 1 - (progress - 0.8) / 0.2 : 1;

          // Draw arc
          const steps = 30;
          const drawSteps = Math.floor(progress * steps);
          ctx.beginPath();
          let started = false;
          for (let s = 0; s <= drawSteps; s++) {
            const t = s / steps;
            const gc = greatCirclePoint(src.lat * DEG, src.lon * DEG, tgtLat, tgtLon, t);
            const lift = 1 + 0.12 * Math.sin(Math.PI * t);
            const p = project(gc.lat, gc.lon, rotY, lift);
            if (p.visible) {
              if (!started) { ctx.moveTo(p.x, p.y); started = true; }
              else ctx.lineTo(p.x, p.y);
            } else started = false;
          }
          ctx.strokeStyle = `rgba(52, 211, 153, ${0.35 * fadeOut})`;
          ctx.lineWidth = 1;
          ctx.stroke();

          // Traveling dot
          if (progress < 0.95) {
            const gc = greatCirclePoint(src.lat * DEG, src.lon * DEG, tgtLat, tgtLon, progress);
            const lift = 1 + 0.12 * Math.sin(Math.PI * progress);
            const dp = project(gc.lat, gc.lon, rotY, lift);
            if (dp.visible) {
              ctx.beginPath();
              ctx.arc(dp.x, dp.y, 2, 0, Math.PI * 2);
              ctx.fillStyle = '#34d399';
              ctx.fill();
              // dot glow
              ctx.beginPath();
              ctx.arc(dp.x, dp.y, 5, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(52, 211, 153, 0.15)';
              ctx.fill();
            }
          }

          // Source dot
          const sp = project(src.lat * DEG, src.lon * DEG, rotY);
          if (sp.visible && progress < 0.9) {
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, 2, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(52, 211, 153, ${0.5 * fadeOut})`;
            ctx.fill();
          }
        });
      }

      // Target marker
      const tp = project(tgtLat, tgtLon, rotY);
      if (tp.visible) {
        const pulse = Math.sin(elapsed / 400) * 0.5 + 0.5;

        // Scanning rings (after settled)
        if (elapsed > totalSettle) {
          const ringElapsed = elapsed - totalSettle;
          for (let r = 0; r < 3; r++) {
            const ringProgress = ((ringElapsed / 1800 + r * 0.33) % 1);
            const ringR = 4 + ringProgress * 22;
            ctx.beginPath();
            ctx.arc(tp.x, tp.y, ringR, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(239, 68, 68, ${0.35 * (1 - ringProgress)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        // Outer glow
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 8 + pulse * 4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
        ctx.fill();

        // Inner ring
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
        ctx.fill();

        // Core dot
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#ef4444';
        ctx.fill();

        // White center
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 1.2, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
      }

      animRef.current = requestAnimationFrame(draw);
    }

    animRef.current = requestAnimationFrame(draw);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [latitude, longitude, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ display: 'block', margin: '0 auto' }}
    />
  );
}
