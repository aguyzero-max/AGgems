import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowUpRight,
  Download,
  Gamepad2,
  Info,
  ListTree,
  Radio,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { GemMark } from '../components/GemMark';
import { XMark } from '../components/XMark';
import { useDuoViewport } from '../hooks/useDuoViewport';
import { fadeUp, scaleIn, springSnappy, staggerContainer } from '../lib/motion';
import { CONSOLES } from '../data/consoles';

interface Action {
  to: string;
  title: string;
  sub: string;
  icon: LucideIcon;
  className: string;
  primary?: boolean;
  badge?: string;
}

const ACTIONS: Action[] = [
  {
    to: '/emulator',
    title: 'Open Emulator',
    sub: 'Pick a console. Drop a ROM. Play.',
    icon: Gamepad2,
    className: 'action-wrap--open',
    primary: true,
    badge: `${CONSOLES.length} systems`,
  },
  {
    to: '/more-info',
    title: 'More Info',
    sub: 'ROMs, formats, and the legal line.',
    icon: Info,
    className: 'action-wrap--info',
  },
  {
    to: '/downloads',
    title: 'Download ROMs',
    sub: 'Find games the legal way.',
    icon: Download,
    className: 'action-wrap--downloads',
  },
  {
    to: '/netplay',
    title: 'Netplay Demo',
    sub: 'Play together. A preview.',
    icon: Radio,
    className: 'action-wrap--netplay',
  },
  {
    to: '/status',
    title: 'Status',
    sub: 'Live checks, all systems.',
    icon: Activity,
    className: 'action-wrap--status',
  },
  {
    to: '/about',
    title: 'About',
    sub: 'The person behind the glass.',
    icon: UserRound,
    className: 'action-wrap--about',
  },
  {
    to: '/changelog',
    title: 'Changelog',
    sub: 'What changed in every version.',
    icon: ListTree,
    className: 'action-wrap--changelog',
  },
];

/**
 * Landing page. Structure is deliberately simple: one centered composition
 * (gem → wordmark → promise) and a bento grid of glass actions. The gem is the
 * only object with a moving highlight; everything else stays quiet so it can
 * be the thing people remember.
 */
export default function Home() {
  const viewport = useDuoViewport();
  // Open inner display in landscape (wide and near-square): lay the page out
  // as two panes, the gem on the left and the action grid on the right.
  // Phones, desktops and portrait tablets keep the centered single composition.
  const duoOpen =
    viewport.isNearSquare && viewport.isWide && viewport.isLandscape && viewport.width >= 740;
  return (
    <PageShell className={`home-page${duoOpen ? ' home-page--duo-open' : ''}`} size="wide">
      <section className="hero" aria-labelledby="hero-title">
        <motion.p className="hero__kicker glass glass--refract" data-glass variants={fadeUp}>
          <span className="pulse-dot" aria-hidden="true" />
          {CONSOLES.length} classic systems. One tab. Zero installs.
        </motion.p>

        <motion.div className="hero__stage" variants={scaleIn}>
          <span className="hero__halo" aria-hidden="true" />
          <span className="hero__ring hero__ring--a" aria-hidden="true">
            <span className="hero__ring-dot" />
          </span>
          <span className="hero__ring hero__ring--b" aria-hidden="true" />
          <motion.div
            className="hero__gem"
            whileHover={{ scale: 1.035, rotate: -1.5 }}
            transition={springSnappy}
          >
            <div className="hero__gem-float">
              <GemMark size={186} sparkle title="AGgems emerald gem" />
            </div>
          </motion.div>
          <span className="hero__plinth" aria-hidden="true" />
        </motion.div>

        <motion.h1 id="hero-title" className="hero__title" variants={fadeUp} aria-label="AGgems X">
          <span className="hero__word" aria-hidden="true">
            AGgems
          </span>
          <XMark size={74} className="hero__x" />
        </motion.h1>

        <motion.p className="hero__tagline" variants={fadeUp}>
          The ultimate console emulator in a website.
        </motion.p>
        <motion.p className="hero__lead" variants={fadeUp}>
          Play Nintendo, Sega, PlayStation, PSP, MS-DOS, and more — right in your browser.
        </motion.p>
      </section>

      <motion.nav className="action-grid" aria-label="Explore AGgems" variants={staggerContainer}>
        {ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <motion.div
              key={action.to}
              className={`action-wrap ${action.className}`}
              variants={fadeUp}
              whileHover={{ y: -4, scale: 1.006 }}
              whileTap={{ scale: 0.986 }}
              transition={springSnappy}
            >
              <Link
                to={action.to}
                className={`action-card glass glass--refract${action.primary ? ' action-card--primary' : ''}`}
                data-glass
              >
                <span className="action-card__top">
                  <span className="action-card__icon" aria-hidden="true">
                    <Icon size={action.primary ? 22 : 18} strokeWidth={1.9} />
                  </span>
                  {action.badge && <span className="action-card__badge">{action.badge}</span>}
                  <ArrowUpRight className="action-card__arrow" size={18} aria-hidden="true" />
                </span>

                <span className="action-card__copy">
                  <span className="action-card__title">{action.title}</span>
                  <span className="action-card__sub">{action.sub}</span>
                </span>

                {action.primary && (
                  <>
                    <span className="action-card__aurora" aria-hidden="true" />
                    <GemMark size={176} className="action-card__gem" />
                    <span className="action-card__foot">
                      <span className="pulse-dot" aria-hidden="true" />
                      ROMs stay on your device
                    </span>
                  </>
                )}
              </Link>
            </motion.div>
          );
        })}
      </motion.nav>
    </PageShell>
  );
}
