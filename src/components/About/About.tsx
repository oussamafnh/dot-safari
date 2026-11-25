import { motion } from 'framer-motion';
import { PORTFOLIO_URL } from '../../config/site';
import { Link } from '../../lib/router';
import './About.css';

const EASE = [0.22, 1, 0.36, 1] as const;

const item = {
  hidden: { y: 28, opacity: 0 },
  show: (i: number) => ({ y: 0, opacity: 1, transition: { duration: 0.9, delay: 0.15 + i * 0.1, ease: EASE } }),
};

export default function About() {
  return (
    <main className="about">
      <motion.h1 variants={item} custom={0} initial="hidden" animate="show">
        About <span>Dot Safari</span>
      </motion.h1>

      <div className="about__body">
        <motion.p variants={item} custom={1} initial="hidden" animate="show">
          I love geography. I love exploring. Give me a map and I will lose an hour on it, picking a random spot and
          wondering what is there.
        </motion.p>
        <motion.p variants={item} custom={2} initial="hidden" animate="show">
          I am a software engineer, and Dot Safari is where those two things meet. It is a globe made of dots. Every
          dot is a possible stop, and the ones in orange already have a city, a place or a monument waiting behind
          them.
        </motion.p>
        <motion.p variants={item} custom={3} initial="hidden" animate="show">
          I keep adding new places, one dot at a time.
        </motion.p>
        <motion.p variants={item} custom={4} initial="hidden" animate="show">
          The place details were collected with the help of Claude AI. I’ve read most of the words before they went on the site. I mean most of the words, not every word, XD.
        </motion.p>
        <motion.p variants={item} custom={5} initial="hidden" animate="show">
          If you want to know who is behind it, this is my portfolio:{' '}
          <a href={PORTFOLIO_URL} target="_blank" rel="noreferrer">
            oussamafnh.com
          </a>
        </motion.p>

        <motion.div variants={item} custom={6} initial="hidden" animate="show">
          <Link to="/" className="about__back">
            Back to the globe
          </Link>
        </motion.div>
      </div>
    </main>
  );
}
