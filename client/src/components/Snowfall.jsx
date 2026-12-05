import { useEffect, useRef } from 'react';

const FLAKE_COUNT = 70;

export default function Snowfall({ enabled }) {
  const canvasRef = useRef(null);
  const rafRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;

    const ctx = canvas.getContext('2d');
    let flakes = [];
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const makeFlake = (top) => ({
      x: Math.random() * width,
      y: top ? -10 : Math.random() * height,
      r: 0.8 + Math.random() * 2.4,
      speed: 0.35 + Math.random() * 0.75,
      drift: (Math.random() - 0.5) * 0.6,
      phase: Math.random() * Math.PI * 2
    });

    const init = () => {
      resize();
      flakes = Array.from({ length: FLAKE_COUNT }, () => makeFlake(false));
    };

    let t = 0;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      t += 0.012;
      for (const f of flakes) {
        f.y += f.speed;
        f.x += f.drift + Math.sin(t + f.phase) * 0.35;
        if (f.y > height + 8 || f.x < -10 || f.x > width + 10) Object.assign(f, makeFlake(true));
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + (f.r / 3.2) * 0.45})`;
        ctx.fill();
      }
      rafRef.current = requestAnimationFrame(draw);
    };

    init();
    rafRef.current = requestAnimationFrame(draw);
    window.addEventListener('resize', init);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', init);
    };
  }, [enabled]);

  if (!enabled) return null;
  return <canvas className="snow-canvas" ref={canvasRef} aria-hidden="true" />;
}