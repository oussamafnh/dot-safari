import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform } from 'framer-motion';
import Globe from '../Globe/Globe';
import { Link } from '../../lib/router';
import type { Place } from '../../types/place';
import './Hero.css';

const EASE = [0.22, 1, 0.36, 1] as const;

const line = {
  hidden: { y: '110%' },
  show: (i: number) => ({ y: 0, transition: { duration: 1, delay: 0.4 + i * 0.12, ease: EASE } }),
};

const fade = {
  hidden: { opacity: 0, y: 16 },
  show: (d: number) => ({ opacity: 1, y: 0, transition: { duration: 0.8, delay: d, ease: EASE } }),
};

const appear = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 18 },
  transition: { duration: 0.5, ease: EASE },
};

type Props = {
  onSelect: (place: Place) => void;
};

export default function Hero({ onSelect }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [auto, setAuto] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const progress = useSpring(scrollYProgress, { stiffness: 260, damping: 36, mass: 0.3 });

  useMotionValueEvent(progress, 'change', (v) => setAtEnd(v > 0.97));

  const scale = useTransform(progress, [0, 1], [1, 0.6]);
  const globeOpacity = useTransform(progress, [0, 1], [0.4, 1]);
  const shift = useTransform(progress, [0, 1], ['0vh', '-14vh']);
  const textOpacity = useTransform(progress, [0, 0.35], [1, 0]);
  const textY = useTransform(progress, [0, 0.35], [0, -70]);

  useEffect(() => {
    const root = document.documentElement;
    let busy = false;
    let last = window.scrollY;

    const glide = (to: number) => {
      busy = true;
      window.scrollTo({ top: to, behavior: 'smooth' });
      window.setTimeout(() => {
        last = window.scrollY;
        busy = false;
      }, 800);
    };

    const onScroll = () => {
      if (busy) return;
      const y = window.scrollY;
      const max = root.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      if (y > last && y > 6 && y < max - 6) glide(max);
      else if (y < last && y < max - 6 && y > 6) glide(0);
      last = y;
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || (e.target as HTMLElement).closest('.modal')) return;
      e.preventDefault();
      if (busy) return;
      const max = root.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      if (e.deltaY > 0 && y < max - 6) glide(max);
      else if (e.deltaY < 0 && y > 6) glide(0);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onWheel);
    };
  }, []);

  return (
    <section className="hero" ref={ref}>
      <div className="hero__stage">
        <motion.div className="hero__globe" style={{ x: '-50%', y: shift, scale, opacity: globeOpacity, transformOrigin: '50% 0%' }}>
          <motion.div
            className="hero__intro"
            initial={{ opacity: 0, scale: 0.55 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 2.2, ease: EASE }}
          >
            <Globe autoRotate={auto} onSelect={onSelect} />
          </motion.div>
        </motion.div>

        <motion.div className="hero__content" style={{ opacity: textOpacity, y: textY }}>
          <h1>
            <span className="hero__mask">
              <motion.span variants={line} custom={0} initial="hidden" animate="show">
                Pick a dot.
              </motion.span>
            </span>
            <span className="hero__mask hero__mask--accent">
              <motion.span variants={line} custom={1} initial="hidden" animate="show">
                Land somewhere.
              </motion.span>
            </span>
          </h1>

          <motion.p variants={fade} custom={1.1} initial="hidden" animate="show">
            Every dot on this planet hides a city, a place or a monument. Go find out.
          </motion.p>
        </motion.div>

        <motion.div
          className="scroll-cue"
          style={{ opacity: textOpacity }}
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0 }}
          transition={{ duration: 0.9, delay: 1.8, ease: EASE }}
          aria-hidden="true"
        >
          <span className="scroll-cue__text">Scroll down</span>
          <span className="scroll-cue__arrows">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 9l6 6 6-6" />
            </svg>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </span>
        </motion.div>

        <AnimatePresence>
          {atEnd && (
            <motion.div className="hero__about" key="about" {...appear}>
              <Link to="/about">
                About Dot Safari
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M7 17L17 7M8 7h9v9" />
                </svg>
              </Link>
              <p className="hero__copy">© 2026 Dot Safari</p>
            </motion.div>
          )}

          {atEnd && (
            <motion.div className="hero__controls" key="controls" {...appear}>
              <button
                className={auto ? 'ctl is-on' : 'ctl'}
                role="switch"
                aria-checked={auto}
                onClick={() => setAuto((a) => !a)}
              >
                <span>Auto rotate</span>
                <i className="ctl__track">
                  <b />
                </i>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
