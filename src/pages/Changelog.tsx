import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { PageHeader, PageShell } from '../components/PageShell';
import { InlineFooter } from '../components/InlineFooter';
import { GemMark } from '../components/GemMark';
import { CHANGELOG } from '../data/changelog';
import { fadeUp } from '../lib/motion';

/**
 * Changelog. The newest release gets a full glass feature card; older
 * releases sit on a quiet timeline. Data lives in src/data/changelog.ts and
 * the current version comes from src/data/version.ts.
 */
export default function Changelog() {
  const [latest, ...older] = CHANGELOG;

  return (
    <PageShell className="changelog-page">
      <PageHeader
        eyebrow="Changelog"
        title={
          <>
            Every version, <span className="text-glow">in the open.</span>
          </>
        }
        lead="What changed, and when. Newest first."
      />

      <motion.article className="changelog-feature glass glass--refract" data-glass variants={fadeUp}>
        <span className="changelog-feature__aurora" aria-hidden="true" />
        <div className="changelog-feature__rail">
          <span className="changelog-feature__version">v{latest.version}</span>
          <span className="pill pill--live">
            <span className="pulse-dot" aria-hidden="true" />
            Current
          </span>
          <span className="changelog-feature__date">{latest.date}</span>
        </div>

        <div className="changelog-feature__body">
          <p className="eyebrow">
            <span className="eyebrow__dot" />
            The latest release
          </p>
          <h2>{latest.title}</h2>
          <ul className="changelog-changes">
            {latest.changes.map((change) => (
              <li key={change}>
                <span className="changelog-changes__check" aria-hidden="true">
                  <Check size={12} strokeWidth={3} />
                </span>
                <span>{change}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="changelog-feature__art" aria-hidden="true">
          <span className="changelog-feature__art-glow" />
          <div className="changelog-feature__art-float">
            <GemMark size={156} sparkle />
          </div>
        </div>
      </motion.article>

      <ol className="changelog-timeline" aria-label="Earlier releases">
        {older.map((entry) => (
          <motion.li key={entry.version} className="changelog-item" variants={fadeUp}>
            <span className="changelog-item__dot" aria-hidden="true" />
            <div className="changelog-item__meta">
              <span className="changelog-item__version">v{entry.version}</span>
              <span className="changelog-item__date">{entry.date}</span>
            </div>
            <div className="changelog-item__card glass glass--refract" data-glass>
              <h3>{entry.title}</h3>
              <ul>
                {entry.changes.map((change) => (
                  <li key={change}>{change}</li>
                ))}
              </ul>
            </div>
          </motion.li>
        ))}
      </ol>

      <motion.div className="cta-row" variants={fadeUp}>
        <Link to="/emulator" className="btn btn--primary">
          Try version {latest.version.split('.')[0]}
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <Link to="/" className="btn btn--ghost">
          Back home
        </Link>
      </motion.div>

      <InlineFooter note="Older releases, from the Liquid Emerald Glass revamp back to 5.7.0, stay here for history." />
    </PageShell>
  );
}
