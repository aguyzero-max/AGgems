import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, ChevronDown, Database, FileText, Scale } from 'lucide-react';
import { PageHeader, PageShell } from '../components/PageShell';
import { InlineFooter } from '../components/InlineFooter';
import { GemMark } from '../components/GemMark';
import { ConsoleGlyph } from '../components/ConsoleGlyph';
import { CategoryArt } from '../components/CategoryArt';
import {
  CONSOLES,
  INFO_GROUPS,
  consolesForInfoGroup,
  type InfoGroupId,
} from '../data/consoles';
import { fadeUp, springSnappy } from '../lib/motion';

const ROM_SIZES = [
  { era: 'NES', size: '24 KB – 1 MB', width: 12 },
  { era: 'SNES · Genesis', size: '256 KB – 4 MB', width: 26 },
  { era: 'PlayStation · N64', size: '4 MB – 650 MB', width: 52 },
  { era: 'PS2 · GameCube', size: '700 MB – 4.7 GB', width: 78 },
  { era: 'Wii · PS3', size: '4.7 GB – 50 GB', width: 100 },
];

/**
 * More Info: the educational page. It keeps the balanced, non-preachy tone of
 * the original site, then replaces the plain bullet lists with an accordion of
 * holographic glass cards: one per console family.
 */
export default function MoreInfo() {
  const [openGroup, setOpenGroup] = useState<InfoGroupId | null>('nintendo');

  return (
    <PageShell className="info-page">
      <PageHeader
        eyebrow="More Info"
        title={
          <>
            Small files. <span className="text-glow">Big worlds.</span>
          </>
        }
        lead="What ROMs are, which consoles AGgems can run, and which cores are still growing."
      />

      <motion.section className="info-definition glass glass--refract" data-glass variants={fadeUp}>
        <div className="info-definition__mark" aria-hidden="true">
          <GemMark size={72} />
        </div>
        <div className="info-definition__copy">
          <p className="eyebrow">
            <span className="eyebrow__dot" />
            The short version
          </p>
          <h2>A ROM is a game, copied into a file.</h2>
          <p>
            ROM stands for Read-Only Memory. In emulation, a ROM file is a copy of the data stored
            on a game cartridge, disc, or other medium. It holds the game&rsquo;s code, art, and
            sound, which lets an emulator play it on hardware it was never sold for.
          </p>
          <p>
            A NES cartridge ROM can run on a modern laptop or phone because the emulator recreates
            the console&rsquo;s hardware in software. Every console stores data differently, so a
            NES game arrives as a <code>.nes</code> file while a Nintendo DS game arrives as a{' '}
            <code>.nds</code> file. AGgems hands the right file to the right EmulatorJS core.
          </p>
        </div>
      </motion.section>

      <div className="info-grid">
        <motion.article className="info-card glass glass--refract" data-glass variants={fadeUp}>
          <span className="info-card__icon" aria-hidden="true">
            <FileText size={19} />
          </span>
          <h3>Formats follow hardware</h3>
          <p>
            Cartridge games are usually one file. Disc games are often a disc image (
            <code>.iso</code>, <code>.chd</code>) or a cue sheet with tracks. Arcade and DOS games
            often arrive as ZIP archives.
          </p>
          <div className="ext-cloud" aria-label="Example file types">
            {['.nes', '.sfc', '.z64', '.gb', '.gba', '.nds', '.iso', '.chd', '.zip'].map((ext) => (
              <span key={ext} className="ext-chip">
                {ext}
              </span>
            ))}
          </div>
        </motion.article>

        <motion.article
          className="info-card info-card--sizes glass glass--refract"
          data-glass
          variants={fadeUp}
        >
          <span className="info-card__icon" aria-hidden="true">
            <Database size={19} />
          </span>
          <h3>Sizes grew up fast</h3>
          <p>How much data a game needed, by generation.</p>
          <ul className="size-scale">
            {ROM_SIZES.map((item, index) => (
              <li key={item.era}>
                <div className="size-scale__row">
                  <span>{item.era}</span>
                  <span className="size-scale__value">{item.size}</span>
                </div>
                <div className="size-scale__track">
                  <motion.span
                    className="size-scale__bar"
                    style={{ width: `${item.width}%`, transformOrigin: 'left center' }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ type: 'spring', stiffness: 130, damping: 22, delay: 0.3 + index * 0.07 }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <p className="fine-print">
            Shown for scale. Not every system on this chart is playable in AGgems.
          </p>
        </motion.article>

        <motion.article className="info-card glass glass--refract" data-glass variants={fadeUp}>
          <span className="info-card__icon" aria-hidden="true">
            <Scale size={19} />
          </span>
          <h3>The legal line</h3>
          <p>
            Dumping a game you own with a tool such as a Retrode is legal in some places and a gray
            area in others; the U.S. DMCA is one example. Downloading or sharing a ROM you do not
            own is copyright infringement.
          </p>
          <p>
            Official re-releases (for example, Nintendo Classics, PlayStation Plus Classics, or
            GOG&rsquo;s classic PC catalogue) use licensed copies. They are the simplest way to
            play by the rules.
          </p>
          <Link to="/downloads" className="text-link">
            How to find ROMs responsibly <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </motion.article>
      </div>

      <section className="info-consoles" aria-labelledby="supported-consoles-title">
        <motion.header className="section-head" variants={fadeUp}>
          <p className="eyebrow">
            <span className="eyebrow__dot" />
            Supported consoles
          </p>
          <h2 id="supported-consoles-title" className="section-title">
            {CONSOLES.length} systems. <span className="text-quiet">Four families.</span>
          </h2>
          <p className="section-lead">
            Open a family to see every system and its usual file types. Hover or focus a card to
            wake the hardware sketch behind the glass.
          </p>
        </motion.header>

        <div className="info-groups">
          {INFO_GROUPS.map((group) => {
            const isOpen = openGroup === group.id;
            const systems = consolesForInfoGroup(group.id);
            const panelId = `info-group-${group.id}`;
            return (
              <motion.article
                key={group.id}
                layout="position"
                className={`info-group glass glass--refract${isOpen ? ' is-open' : ''}`}
                data-glass
                style={{ '--accent': group.accent } as CSSProperties}
                variants={fadeUp}
              >
                <CategoryArt group={group.id} className="info-group__holo" />

                <h3 className="info-group__heading">
                  <button
                    type="button"
                    className="info-group__toggle"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenGroup(isOpen ? null : group.id)}
                  >
                    <span className="info-group__index" aria-hidden="true">
                      {group.index}
                    </span>
                    <span className="info-group__titles">
                      <span className="info-group__name">{group.name}</span>
                      <span className="info-group__blurb">{group.blurb}</span>
                    </span>
                    <span className="info-group__meta">
                      <span className="info-group__count">{systems.length} systems</span>
                      <motion.span
                        className="info-group__chevron"
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={springSnappy}
                        aria-hidden="true"
                      >
                        <ChevronDown size={18} />
                      </motion.span>
                    </span>
                  </button>
                </h3>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="panel"
                      id={panelId}
                      className="info-group__panel"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{
                        height: 'auto',
                        opacity: 1,
                        transition: {
                          height: { type: 'spring', stiffness: 210, damping: 30, mass: 0.9 },
                          opacity: { duration: 0.3, delay: 0.06 },
                        },
                      }}
                      exit={{
                        height: 0,
                        opacity: 0,
                        transition: {
                          height: { duration: 0.26, ease: [0.4, 0, 1, 1] },
                          opacity: { duration: 0.16 },
                        },
                      }}
                    >
                      <div className="info-group__inner">
                        <ul className="info-console-list">
                          {systems.map((item) => (
                            <li key={item.id} className="info-console">
                              <span className="info-console__glyph" aria-hidden="true">
                                <ConsoleGlyph kind={item.glyph} size={24} />
                              </span>
                              <span className="info-console__copy">
                                <span className="info-console__name">
                                  {item.name}
                                  {item.experimental && <span className="mini-badge">Beta</span>}
                                </span>
                                <span className="info-console__full">{item.fullName}</span>
                              </span>
                              <span className="info-console__exts">
                                {item.extensions.slice(0, 3).map((ext) => (
                                  <span key={ext} className="ext-chip ext-chip--tiny">
                                    .{ext}
                                  </span>
                                ))}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.article>
            );
          })}
        </div>
      </section>

      <motion.section className="info-updates glass glass--refract" data-glass variants={fadeUp}>
        <div className="info-updates__copy">
          <p className="eyebrow">
            <span className="eyebrow__dot" />
            Planned updates
          </p>
          <h2>Still tuning a few cores.</h2>
          <p>
            Some systems &mdash; Sega CD, Atari Jaguar, 3DO, and arcade &mdash; do not run every
            game perfectly yet. Compatibility and speed are being improved step by step. If a core
            misbehaves, the player tells you what happened and takes you straight back to the
            library.
          </p>
        </div>
        <div className="info-updates__side">
          <span className="info-updates__label">Ideas or bug reports?</span>
          <p>
            Find AGuyProductions on Discord:
            <span className="code-chip">aguyprod</span>
          </p>
        </div>
      </motion.section>

      <motion.div className="cta-row" variants={fadeUp}>
        <Link to="/emulator" className="btn btn--primary">
          Open Emulator
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <Link to="/downloads" className="btn btn--ghost">
          Find ROMs responsibly
          <ArrowUpRight size={15} aria-hidden="true" />
        </Link>
      </motion.div>

      <InlineFooter note="Educational information only. AGgems does not host or distribute ROMs." />
    </PageShell>
  );
}
