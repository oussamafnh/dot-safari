import { useEffect, useRef } from 'react';
import './Stars.css';

type Star = { x: number; y: number; r: number; base: number; speed: number; phase: number };

const COUNT = 420;

type Props = {
  active: boolean;
};

export default function Stars({ active }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext('2d')!;
    let stars: Star[] = [];
    let w = 0;
    let h = 0;
    let raf = 0;
    let timer = 0;

    const build = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = w * dpr;
      el.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: COUNT }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() < 0.12 ? 1.5 + Math.random() * 0.8 : 0.4 + Math.random() * 0.9,
        base: 0.35 + Math.random() * 0.65,
        speed: 0.6 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const a = s.base * (0.55 + 0.45 * Math.sin(t * 0.001 * s.speed + s.phase));
        ctx.globalAlpha = a;
        ctx.fillStyle = s.r > 1.4 ? '#cfe0ff' : '#ffffff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };

    build();
    window.addEventListener('resize', build);

    if (active) {
      window.clearTimeout(timer);
      raf = requestAnimationFrame(draw);
    } else {
      timer = window.setTimeout(() => ctx.clearRect(0, 0, w, h), 1200);
    }

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', build);
    };
  }, [active]);

  return (
    <div className={active ? 'stars is-on' : 'stars'} aria-hidden="true">
      <div className="stars__glow" />
      <canvas ref={canvas} className="stars__canvas" />
    </div>
  );
}
