import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Place } from '../../types/place';
import './PlacePanel.css';

const EASE = [0.22, 1, 0.36, 1] as const;

const panel = {
  hidden: { opacity: 0, x: 70 },
  show: { opacity: 1, x: 0, transition: { duration: 0.9, ease: EASE, delayChildren: 0.25, staggerChildren: 0.1 } },
  exit: { opacity: 0, x: 40, transition: { duration: 0.45, ease: EASE } },
};

const rise = {
  hidden: { opacity: 0, y: 26 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
};

const reveal = {
  hidden: { y: '115%' },
  show: { y: 0, transition: { duration: 0.9, ease: EASE } },
};

type Props = {
  place: Place | null;
  onClose: () => void;
};

export default function PlacePanel({ place, onClose }: Props) {
  useEffect(() => {
    if (!place) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [place, onClose]);

  return (
    <div className="place-panel">
      <AnimatePresence mode="wait">
        {place && (
          <motion.aside
            key={place.id}
            className="place-panel__card"
            variants={panel}
            initial="hidden"
            animate="show"
            exit="exit"
            aria-label={place.name}
          >
            <button className="place-panel__close" onClick={onClose} aria-label="Close">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M5 5l14 14M19 5L5 19" />
              </svg>
            </button>

            {place.kind !== 'city' && (
              <motion.span className="place-panel__kind" variants={rise}>
                {place.kind}
              </motion.span>
            )}

            <h2 className="place-panel__name">
              <span className="place-panel__mask">
                <motion.span variants={reveal}>{place.name}</motion.span>
              </span>
            </h2>

            <motion.p className="place-panel__country" variants={rise}>
              {place.country}
            </motion.p>

              {place.description && (
              <motion.div
                className="place-panel__text"
                variants={rise}
                onScroll={(e) => e.currentTarget.classList.toggle('is-scrolled', e.currentTarget.scrollTop > 4)}
              >
                {place.description
                  .split('\n')
                  .filter(Boolean)
                  .map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
              </motion.div>
            )}
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
