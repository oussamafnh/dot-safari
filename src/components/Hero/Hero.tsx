import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform } from 'framer-motion';
import places from '../../data/places.json';
import Globe from '../Globe/Globe';
import PlacePanel from '../PlacePanel/PlacePanel';
import Stars from '../Stars/Stars';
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

const PANEL_SHIFT = -23;
const PANEL_SHARE = 0.368;
const EXPLORE_MS = 10000;

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const [auto, setAuto] = useState(true);
  const [space, setSpace] = useState(true);
  const [explore, setExplore] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const [atEnd, setAtEnd] = useState(false);

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const progress = useSpring(scrollYProgress, { stiffness: 260, damping: 36, mass: 0.3 });

  useMotionValueEvent(progress, 'change', (v) => {
    setAtEnd(v > 0.97);
  });

  const fit = useMotionValue(0);
  const globeX = useTransform(fit, (f) => `calc(-50% + ${PANEL_SHIFT * f}vw)`);
  const screen = useRef({ w: window.innerWidth, h: window.innerHeight });

  useEffect(() => {
    const onResize = () => {
      screen.current = { w: window.innerWidth, h: window.innerHeight };
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const controls = animate(fit, place ? 1 : 0, { duration: 1.1, ease: EASE });
    return () => controls.stop();
  }, [place, fit]);

  const close = () => {
    setPlace(null);
    setExplore(false);
  };

  useEffect(() => {
    if (!explore) return;
    const timer = window.setTimeout(
      () => {
        const pool = (places as Place[]).filter((p) => p.id !== place?.id);
        select(pool[Math.floor(Math.random() * pool.length)]);
      },
      place ? EXPLORE_MS : 400,
    );
    return () => window.clearTimeout(timer);
  }, [explore, place]);

  const select = (next: Place) => {
    setPlace(next);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (window.scrollY < max - 6) window.scrollTo({ top: max, behavior: 'smooth' });
  };

  const scale = useTransform([progress, fit], ([p, f]: number[]) => {
    const { w, h } = screen.current;
    const target = Math.min(PANEL_SHARE * w, 0.9 * h) / (1.5 * h);
    return (1 - 0.4 * p) * (1 - f) + target * f;
  });
  const dotOpacity = useTransform(progress, [0, 1], [0.4, 1]);
  const shift = useTransform([progress, fit], ([p, f]: number[]) => {
    const { w, h } = screen.current;
    const diameter = Math.min(PANEL_SHARE * w, 0.9 * h);
    const centered = 0.5 * h - diameter / 2 - 0.19 * h;
    return -0.14 * h * p * (1 - f) + centered * f;
  });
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
      if (e.ctrlKey || (e.target as HTMLElement).closest('.place-panel')) return;
      e.preventDefault();
      if (busy) return;
      const max = root.scrollHeight - window.innerHeight;
      const y = window.scrollY;
      if (e.deltaY > 0 && y < max - 6) glide(max);
      else if (e.deltaY < 0 && y > 6) {
        setPlace(null);
        setExplore(false);
        glide(0);
      }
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
        <Stars active={space} />
        <motion.div className="hero__globe" style={{ x: globeX, y: shift, scale, transformOrigin: '50% 0%' }}>
          <motion.div
            className="hero__intro"
            initial={{ opacity: 0, scale: 0.55 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 2.2, ease: EASE }}
          >
            <Globe autoRotate={auto && !place} space={space} dotOpacity={dotOpacity} focus={place} onSelect={select} onBlank={close} />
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

        <PlacePanel place={place} onClose={close} />

        <AnimatePresence>
          {explore && place && (
            <motion.div
              className="explore-bar"
              key="bar"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              aria-hidden="true"
            >
              <motion.i
                key={place.id}
                className="explore-bar__fill"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: EXPLORE_MS / 1000, ease: 'linear' }}
              />
            </motion.div>
          )}
        </AnimatePresence>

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
                className={explore ? 'ctl is-on' : 'ctl'}
                role="switch"
                aria-checked={explore}
                onClick={() => setExplore((v) => !v)}
              >
                <span>Auto explore</span>
                <i className="ctl__track">
                  <b />
                </i>
              </button>
              <button
                className={space ? 'ctl is-on' : 'ctl'}
                role="switch"
                aria-checked={space}
                onClick={() => setSpace((v) => !v)}
              >
                <span>Space view</span>
                <i className="ctl__track">
                  <b />
                </i>
              </button>
              <AnimatePresence initial={false}>
                {!place && (
                  <motion.div
                    key="rotate"
                    className="ctl__wrap"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.4, ease: EASE }}
                  >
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
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
