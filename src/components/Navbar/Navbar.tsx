import { motion } from 'framer-motion';
import { LINKEDIN_URL, PORTFOLIO_URL } from '../../config/site';
import { Link } from '../../lib/router';
import Logo from '../Logo/Logo';
import './Navbar.css';

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452z" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      <ellipse cx="12" cy="12" rx="4.2" ry="9.5" />
      <path d="M2.5 12h19" />
    </svg>
  );
}

export default function Navbar() {
  return (
    <motion.header
      className="nav"
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link to="/" className="nav__brand" aria-label="Dot Safari">
        <Logo />
      </Link>
      <div className="nav__actions">
        <a href={LINKEDIN_URL} target="_blank" rel="noreferrer" className="nav__icon" aria-label="LinkedIn">
          <LinkedInIcon />
          <span className="nav__label">LinkedIn</span>
        </a>
        <a href={PORTFOLIO_URL} target="_blank" rel="noreferrer" className="nav__icon" aria-label="Portfolio">
          <GlobeIcon />
          <span className="nav__label">Portfolio</span>
        </a>
      </div>
    </motion.header>
  );
}
