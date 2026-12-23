import { motion } from 'motion/react';
import { ArrowUpRight, Clapperboard, Music2, UserRound } from 'lucide-react';
import { PageHeader, PageShell } from '../components/PageShell';
import { InlineFooter } from '../components/InlineFooter';
import { GemMark } from '../components/GemMark';
import { fadeUp } from '../lib/motion';

const BELIEFS = [
  {
    number: '01',
    title: 'Fast by default.',
    text: 'No loading screen for the sake of it. Pages are split into small pieces, fonts live on this site, and EmulatorJS only downloads when you start a game.',
  },
  {
    number: '02',
    title: 'Feel comes first.',
    text: 'Springs for touch. One gem for the big moments. No effect is allowed to slow down the thing you came here to do: play.',
  },
  {
    number: '03',
    title: 'Respect the player.',
    text: 'No account. No ads. No ROM uploads. Analytics stays off until you say yes, and one click turns it back off.',
  },
];

const STACK = ['React 19', 'Motion', 'Vite', 'Tailwind CSS', 'EmulatorJS', 'Vercel'];

/**
 * About page. The original was three lines; this keeps the same person and
 * facts, then adds a short design statement that explains the rebuild.
 */
export default function About() {
  return (
    <PageShell className="about-page">
      <PageHeader
        eyebrow="About"
        title={
          <>
            One person. <span className="text-glow">A whole shelf of consoles.</span>
          </>
        }
        lead="AGgems is designed, built, and maintained by AGuyProductions."
      />

      <motion.section className="about-profile glass glass--refract" data-glass variants={fadeUp}>
        <div className="about-avatar" aria-hidden="true">
          <span className="about-avatar__halo" />
          <span className="about-avatar__ring" />
          <span className="about-avatar__mono">AG</span>
          <GemMark size={58} className="about-avatar__gem" />
        </div>

        <div className="about-profile__copy">
          <p className="eyebrow">
            <span className="eyebrow__dot" />
            AGuyProductions
          </p>
          <h2>Animator, beatmaker, builder.</h2>
          <p>
            I animate, produce beats, and make tools like this one. AGgems started as a single page
            and a simple idea: a console should fit in a browser tab.
          </p>
          <p>
            Version 11 is the biggest rebuild so far. The glass is new, but the goal is the same:
            pick a system, drop in a game, and be playing a few seconds later &mdash; on any device,
            without giving up your files or your attention.
          </p>

          <div className="about-facts" aria-label="Quick facts">
            <span className="pill">
              <UserRound size={13} aria-hidden="true" />
              16 years old
            </span>
            <span className="pill">he / him</span>
            <span className="pill">
              <Clapperboard size={13} aria-hidden="true" />
              Animating
            </span>
            <span className="pill">
              <Music2 size={13} aria-hidden="true" />
              Producing beats
            </span>
          </div>

          <div className="about-links">
            <a
              className="btn btn--ghost btn--compact"
              href="https://youtube.com/@aguyproductions"
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="2.5" y="5" width="19" height="14" rx="4.2" fill="currentColor" />
                <path d="M10 9.1v5.8l5.2-2.9z" fill="#07130e" />
              </svg>
              YouTube
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
            <a
              className="btn btn--ghost btn--compact"
              href="https://pronouns.cc/@AGuyProductions"
              target="_blank"
              rel="noopener noreferrer"
            >
              <UserRound size={15} aria-hidden="true" />
              pronouns.cc
              <ArrowUpRight size={13} aria-hidden="true" />
            </a>
          </div>
        </div>
      </motion.section>

      <div className="about-beliefs">
        {BELIEFS.map((belief) => (
          <motion.article
            key={belief.number}
            className="about-belief glass glass--refract"
            data-glass
            variants={fadeUp}
          >
            <span className="about-belief__number" aria-hidden="true">
              {belief.number}
            </span>
            <h2>{belief.title}</h2>
            <p>{belief.text}</p>
          </motion.article>
        ))}
      </div>

      <motion.section className="about-strip glass glass--refract" data-glass variants={fadeUp}>
        <span className="about-strip__label">Under the glass</span>
        <div className="about-strip__chips">
          {STACK.map((item) => (
            <span key={item} className="pill pill--quiet">
              {item}
            </span>
          ))}
        </div>
      </motion.section>

      <InlineFooter note="Built with care, one version at a time." />
    </PageShell>
  );
}
