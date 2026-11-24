import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, type Variants } from 'framer-motion';
import type { Place } from '../../types/place';
import './PlaceModal.css';

type Props = {
  place: Place | null;
  onClose: () => void;
};

const OUT = [0.22, 1, 0.36, 1] as const;
const WIPE = [0.76, 0, 0.24, 1] as const;

const info: Variants = {
  hidden: {},
  show: { transition: { delayChildren: 0.2, staggerChildren: 0.08 } },
};

const rise: Variants = {
  hidden: { y: 22, opacity: 0 },
  show: { y: 0, opacity: 1, transition: { duration: 0.7, ease: OUT } },
};

const slide: Variants = {
  enter: (d: number) => ({ clipPath: d >= 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)', scale: 1.15 }),
  center: { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, transition: { duration: 0.85, ease: WIPE } },
  exit: { opacity: 0.99, transition: { duration: 0.85 } },
};

function cleanSource(raw: string) {
  return raw.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
}

function Media({ place, index, dir, onGo }: { place: Place; index: number; dir: number; onGo: (d: number) => void }) {
  const n = place.images.length;

  if (!n) {
    return (
      <div className="media media--empty">
        <span>{place.name.charAt(0)}</span>
      </div>
    );
  }

  const current = place.images[index];

  return (
    <div className="media">
      <AnimatePresence initial={false} custom={dir}>
        <motion.img
          key={current.url}
          style={{ willChange: 'clip-path, transform' }}
          className="media__img"
          src={current.url}
          alt={place.name}
          custom={dir}
          variants={slide}
          initial="enter"
          animate="center"
          exit="exit"
          draggable={false}
        />
      </AnimatePresence>

      <div className="media__shade" />

      <div className="media__meta">
        {n > 1 && (
          <span className="media__count">
            {String(index + 1).padStart(2, '0')}
            <em> / {String(n).padStart(2, '0')}</em>
          </span>
        )}
        {current.source && (
          <a className="media__source" href={current.url} target="_blank" rel="noreferrer">
            Source: {cleanSource(current.source)}
          </a>
        )}
      </div>

      {n > 1 && (
        <div className="media__arrows">
          <button onClick={() => onGo(-1)} aria-label="Previous image">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <button onClick={() => onGo(1)} aria-label="Next image">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}

function FitTitle({ place }: { place: Place }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      let size = Math.min(72, window.innerHeight * 0.09);
      el.style.fontSize = `${size}px`;
      while (el.scrollWidth > el.clientWidth && size > 18) {
        size -= 2;
        el.style.fontSize = `${size}px`;
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [place]);

  return (
    <motion.h2 ref={ref} className="modal__title" variants={rise}>
      <span className="modal__name">{place.name}</span>
      <i className="modal__dot" />
      <span className="modal__country">{place.country}</span>
    </motion.h2>
  );
}

export default function PlaceModal({ place, onClose }: Props) {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const count = place?.images.length ?? 0;

  useEffect(() => {
    setIndex(0);
    setDir(1);
  }, [place]);

  const go = (d: number) => {
    if (count < 2) return;
    const next = (index + d + count) % count;
    const img = new Image();
    img.src = place!.images[next].url;
    const apply = () => {
      setDir(d);
      setIndex(next);
    };
    img.decode().then(apply, apply);
  };

  useEffect(() => {
    if (!place) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  });

  return (
    <AnimatePresence>
      {place && (
        <motion.div
          className="modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          onClick={onClose}
        >
          <motion.article
            className="modal__card"
            role="dialog"
            aria-modal="true"
            aria-label={place.name}
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.55, ease: OUT }}
            onClick={(e) => e.stopPropagation()}
          >
            <Media place={place} index={index} dir={dir} onGo={go} />

            <motion.div className="modal__info" variants={info} initial="hidden" animate="show">
              <button className="modal__close" onClick={onClose} aria-label="Close">
                <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d="M5 5l14 14M19 5L5 19" />
                </svg>
              </button>

              {place.kind !== 'city' && (
                <motion.span className="modal__kind" variants={rise}>
                  {place.kind}
                </motion.span>
              )}

              <FitTitle place={place} />

              {place.description && (
                <motion.div className="modal__description" variants={rise}>
                  {place.description
                    .split('\n')
                    .filter(Boolean)
                    .map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                </motion.div>
              )}
            </motion.div>
          </motion.article>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
