import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BadgeCheck,
  ExternalLink,
  HardDrive,
  Info,
  Lightbulb,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PageHeader, PageShell } from '../components/PageShell';
import { InlineFooter } from '../components/InlineFooter';
import { fadeUp } from '../lib/motion';

const SOURCES = [
  {
    number: '01',
    icon: HardDrive,
    title: 'Own it? Dump it.',
    text: 'Tools such as a Retrode can copy a cartridge you already own into a ROM file. Laws differ by country, and the U.S. DMCA treats this as a gray area, so check your local rules first.',
    foot: 'For games already on your shelf.',
  },
  {
    number: '02',
    icon: BadgeCheck,
    title: 'Buy an official re-release.',
    text: 'Nintendo Classics, PlayStation Plus Classics, Sega Genesis Classics, and GOG’s classic PC catalogue all sell licensed versions. Often the simplest and most reliable route.',
    foot: 'Licensed copies, straight from the publisher.',
  },
  {
    number: '03',
    icon: Sparkles,
    title: 'Try homebrew and public domain.',
    text: 'Communities still make new games for old consoles every year. Homebrew is free or pay-what-you-want, legal to download, and a great way to test a core in a few seconds.',
    foot: 'Free, legal, and often brilliant.',
  },
];

/**
 * The original "Download ROMs" page refused to link to ROM files for legal
 * reasons. That stance stays. The page now explains the alternatives clearly
 * instead of leaving visitors at a dead end.
 */
export default function Downloads() {
  return (
    <PageShell className="downloads-page">
      <PageHeader
        eyebrow="Download ROMs"
        title={
          <>
            Find your games. <span className="text-glow">The legal way.</span>
          </>
        }
        lead="AGgems does not host, link to, or distribute ROM files. Here is how to get them responsibly."
      />

      <motion.section className="download-hero glass glass--refract" data-glass variants={fadeUp}>
        <span className="download-hero__icon" aria-hidden="true">
          <ShieldCheck size={28} />
        </span>
        <div className="download-hero__copy">
          <p className="eyebrow">
            <span className="eyebrow__dot" />
            The short answer
          </p>
          <h2>Why there are no download links here.</h2>
          <p>
            Sharing copyrighted ROMs without permission is piracy. To respect that line, AGgems
            does not provide ROM downloads. You bring the file; the emulator does the rest.
          </p>
          <p>
            On a school network? Many game sites are blocked. AGgems still loads. Bring a ROM from
            a device you own, or try again on another network.
          </p>
        </div>
        <a
          className="btn btn--ghost btn--compact download-hero__link"
          href="https://en.wikipedia.org/wiki/Copyright_infringement"
          target="_blank"
          rel="noopener noreferrer"
        >
          Piracy definition
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      </motion.section>

      <div className="download-grid">
        {SOURCES.map((source) => {
          const Icon = source.icon;
          return (
            <motion.article
              key={source.number}
              className="download-card glass glass--refract"
              data-glass
              variants={fadeUp}
            >
              <div className="download-card__top">
                <span className="download-card__icon" aria-hidden="true">
                  <Icon size={21} />
                </span>
                <span className="download-card__number" aria-hidden="true">
                  {source.number}
                </span>
              </div>
              <h2>{source.title}</h2>
              <p>{source.text}</p>
              <span className="download-card__foot">{source.foot}</span>
            </motion.article>
          );
        })}
      </div>

      <motion.section className="download-strip glass glass--refract" data-glass variants={fadeUp}>
        <span className="download-strip__label">
          <Lightbulb size={17} aria-hidden="true" />
          Good to know
        </span>
        <ul className="download-strip__list">
          <li>
            <Info size={14} aria-hidden="true" />
            AGgems never uploads a ROM. The file is read inside your browser.
          </li>
          <li>
            <Info size={14} aria-hidden="true" />
            If a file will not load, check its extension on the{' '}
            <Link to="/more-info" className="text-link text-link--inline">
              More Info
            </Link>{' '}
            page.
          </li>
          <li>
            <Info size={14} aria-hidden="true" />
            BIOS files for some disc systems are your responsibility too. The drop dialog accepts
            one when a core needs it.
          </li>
        </ul>
      </motion.section>

      <motion.div className="cta-row" variants={fadeUp}>
        <Link to="/emulator" className="btn btn--primary">
          Open Emulator
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <Link to="/more-info" className="btn btn--ghost">
          Read about ROM formats
        </Link>
      </motion.div>

      <InlineFooter note="AGgems does not provide ROM downloads. Bring a game you have the right to play." />
    </PageShell>
  );
}
