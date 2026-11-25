import { motion } from 'framer-motion';
import Logo from '../Logo/Logo';
import './MobileNotice.css';

export default function MobileNotice() {
  return (
    <main className="mobile-block">
      <motion.div
        className="mobile-block__logo"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        <Logo />
      </motion.div>
      <motion.p
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      >
        For a better experience, open Dot Safari on a desktop.
      </motion.p>
    </main>
  );
}
