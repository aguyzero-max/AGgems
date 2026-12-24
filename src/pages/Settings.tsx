import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { motion } from 'motion/react';
import { Check, Play, RotateCcw } from 'lucide-react';
import { PageHeader, PageShell } from '../components/PageShell';
import { InlineFooter } from '../components/InlineFooter';
import { GemMark } from '../components/GemMark';
import { StartupIntro } from '../components/StartupIntro';
import { ControlCustomizer, ToggleSwitch } from '../components/ControlCustomizer';
import { BiosManager } from '../components/BiosManager';
import { fadeUp } from '../lib/motion';
import { padLayoutFor } from '../data/gamepadLayouts';
import {
  GEM_SHAPES,
  QUALITY_LABELS,
  QUALITY_OPTIONS,
  SITE_COLORS,
  resetSettings,
  resolveQuality,
  setSettings,
  useSettings,
} from '../lib/settings';

const ignoreReveal = () => {};

/**
 * Central Settings page.
 *
 * Everything here writes to the shared external store, so changes apply on
 * the spot (gem shape and site color even before you leave the page) and are
 * saved in this browser. The same control customizer is used inside the
 * emulator drawer, and both views read the same settings.
 */
export default function Settings() {
  const settings = useSettings();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const previewBtnRef = useRef<HTMLButtonElement>(null);

  const colorOption = SITE_COLORS.find((item) => item.id === settings.siteColor) ?? SITE_COLORS[0];
  const shapeOption = GEM_SHAPES.find((item) => item.id === settings.gemShape) ?? GEM_SHAPES[0];
  const qualityOption =
    QUALITY_OPTIONS.find((item) => item.id === settings.perfMode) ?? QUALITY_OPTIONS[0];
  const activeQuality = resolveQuality(settings.perfMode);

  const closePreview = useCallback(() => {
    setPreviewOpen(false);
    window.requestAnimationFrame(() => previewBtnRef.current?.focus({ preventScroll: true }));
  }, []);

  // Hide the skip link (and any other intro-aware chrome) while the preview is
  // playing. Unlike the real opening, preview mode never marks itself as seen.
  useEffect(() => {
    if (!previewOpen) return;
    const root = document.documentElement;
    const previous = root.dataset.intro;
    root.dataset.intro = 'preview';
    return () => {
      if (previous === undefined) delete root.dataset.intro;
      else root.dataset.intro = previous;
    };
  }, [previewOpen]);

  return (
    <>
      <PageShell className="settings-page" size="wide">
        <PageHeader
          eyebrow="AGgems X settings"
          title={
            <>
              Make it <span className="text-glow">yours.</span>
            </>
          }
          lead="Pick a site color, reshape the gem, tune performance for your device, choose how the opening behaves, tune the touch controls, and keep BIOS files for the systems that need them. Everything saves in this browser."
        />

        <motion.nav className="settings-jumps" aria-label="Settings sections" variants={fadeUp}>
          <a href="#appearance">Appearance</a>
          <a href="#performance">Performance</a>
          <a href="#startup">Opening</a>
          <a href="#controls">Touch controls</a>
          <a href="#bios">BIOS library</a>
        </motion.nav>

        <motion.section
          className="settings-preview glass glass--refract"
          data-glass
          aria-label="Current look"
          variants={fadeUp}
          style={
            {
              '--preview-accent': colorOption.swatch,
              '--preview-accent-light': colorOption.swatchLight,
            } as CSSProperties
          }
        >
          <div className="settings-preview__stage" aria-hidden="true">
            <span className="settings-preview__halo" />
            <span className="settings-preview__ring" />
            <span className="settings-preview__gem">
              <GemMark size={126} sparkle />
            </span>
          </div>
          <div className="settings-preview__copy">
            <p className="eyebrow">
              <span className="eyebrow__dot" />
              Current look
            </p>
            <h2>
              {colorOption.name} <span>·</span> {shapeOption.name}
            </h2>
            <p>{shapeOption.blurb}</p>
            <span className="pill pill--live">
              <Check size={12} aria-hidden="true" />
              Saved automatically on this device
            </span>
          </div>
        </motion.section>

        {/* ── Appearance ─────────────────────────────────────────────────── */}
        <motion.section
          id="appearance"
          className="settings-section glass glass--refract"
          data-glass
          variants={fadeUp}
          aria-labelledby="settings-appearance-title"
        >
          <header className="settings-section__head">
            <p className="eyebrow">
              <span className="eyebrow__dot" />
              Appearance
            </p>
            <h2 id="settings-appearance-title" className="section-title section-title--sm">
              Color and gem
            </h2>
            <p className="section-lead">
              The site color changes the ambient light, the glass accents, the gem, the X mark, and
              the startup opening. The gem shape changes every gem across AGgems.
            </p>
          </header>

          <div className="settings-block">
            <div className="settings-block__head">
              <h3>Site color</h3>
              <p>Choose the light that runs through the Liquid Glass.</p>
            </div>
            <div className="color-grid" role="group" aria-label="Site color">
              {SITE_COLORS.map((option) => {
                const active = option.id === settings.siteColor;
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`color-card${active ? ' is-active' : ''}`}
                    aria-pressed={active}
                    onClick={() => {
                      setSettings({ siteColor: option.id });
                      setResetDone(false);
                    }}
                  >
                    <span
                      className="color-card__swatch"
                      aria-hidden="true"
                      style={
                        {
                          '--sw': option.swatch,
                          '--sw2': option.swatchLight,
                        } as CSSProperties
                      }
                    >
                      <span className="color-card__orb" />
                    </span>
                    <span className="color-card__copy">
                      <strong>{option.name}</strong>
                      <span>{option.blurb}</span>
                    </span>
                    {active && (
                      <span className="color-card__check" aria-hidden="true">
                        <Check size={13} strokeWidth={2.6} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="settings-block">
            <div className="settings-block__head">
              <h3>Gem shape</h3>
              <p>Four cuts of the same glass. The shape updates in the preview above as you pick.</p>
            </div>
            <div className="shape-grid" role="group" aria-label="Gem shape">
              {GEM_SHAPES.map((option) => {
                const active = option.id === settings.gemShape;
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`shape-card${active ? ' is-active' : ''}`}
                    aria-pressed={active}
                    onClick={() => {
                      setSettings({ gemShape: option.id });
                      setResetDone(false);
                    }}
                  >
                    <span className="shape-card__gem" aria-hidden="true">
                      <GemMark size={62} shape={option.id} />
                    </span>
                    <strong>{option.name}</strong>
                    <span>{option.blurb}</span>
                    {active && (
                      <span className="shape-card__check" aria-hidden="true">
                        <Check size={12} strokeWidth={2.6} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </motion.section>

        {/* ── Performance ────────────────────────────────────────────────── */}
        <motion.section
          id="performance"
          className="settings-section glass glass--refract"
          data-glass
          variants={fadeUp}
          aria-labelledby="settings-performance-title"
        >
          <header className="settings-section__head">
            <p className="eyebrow">
              <span className="eyebrow__dot" />
              Performance
            </p>
            <h2 id="settings-performance-title" className="section-title section-title--sm">
              Effect level
            </h2>
            <p className="section-lead">
              Choose how much visual effect AGgems draws. The glass look, gem, and colors stay the
              same at every level; only the cost of drawing them changes. Lower levels use less
              battery and keep phones smooth.
            </p>
          </header>

          <div className="settings-panel">
            <div className="setting-row">
              <div className="set-field__text">
                <span className="set-field__label" id="settings-quality-label">
                  Effect level
                </span>
                <p className="set-field__help">
                  {qualityOption.blurb} Active level now: <strong>{QUALITY_LABELS[activeQuality]}</strong>
                  {settings.perfMode === 'auto' ? ' (picked for this device).' : '.'}
                </p>
              </div>
              <div className="settings-quality" role="group" aria-labelledby="settings-quality-label">
                <div className="seg">
                  {QUALITY_OPTIONS.map((option) => {
                    const active = option.id === settings.perfMode;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        className={`seg__btn${active ? ' is-active' : ''}`}
                        aria-pressed={active}
                        onClick={() => {
                          setSettings({ perfMode: option.id });
                          setResetDone(false);
                        }}
                      >
                        {option.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="setting-row">
              <p className="set-field__help settings-quality__note">
                High uses full background particles and glass blur. Balanced uses fewer particles
                and lighter blur. Low removes blur and stops looping motion, and suits older phones
                and low-power modes. Your device's reduced-motion setting still turns off motion at
                every level.
              </p>
            </div>
          </div>
        </motion.section>

        {/* ── Opening ────────────────────────────────────────────────────── */}
        <motion.section
          id="startup"
          className="settings-section glass glass--refract"
          data-glass
          variants={fadeUp}
          aria-labelledby="settings-startup-title"
        >
          <header className="settings-section__head">
            <p className="eyebrow">
              <span className="eyebrow__dot" />
              Opening
            </p>
            <h2 id="settings-startup-title" className="section-title section-title--sm">
              The startup intro
            </h2>
            <p className="section-lead">
              The fast console-style opening with its own full score. On a first visit, the
              opening flows straight into a short automatic tour before Home. Preview the opening
              here any time, or choose how often it plays on its own.
            </p>
          </header>

          <div className="settings-panel">
            <div className="setting-row">
              <div className="set-field__text">
                <span className="set-field__label">Play the opening every time Home loads</span>
                <p className="set-field__help">
                  Off: the opening plays once per browser session, like before. On: it plays every
                  time Home loads in a new tab or after a reload. The automatic opening is still
                  skipped when your device asks for reduced motion.
                </p>
              </div>
              <ToggleSwitch
                checked={settings.introEveryStartup}
                onChange={(introEveryStartup) => {
                  setSettings({ introEveryStartup });
                  setResetDone(false);
                }}
                label="Play the opening every time Home loads"
              />
            </div>

            <div className="setting-row">
              <div className="set-field__text">
                <span className="set-field__label">Preview the opening</span>
                <p className="set-field__help">
                  Plays the full intro with sound over the page, then closes and returns you here.
                  You can skip at any time. Previewing never changes the once-per-session flag.
                </p>
              </div>
              <button
                ref={previewBtnRef}
                type="button"
                className="btn btn--primary btn--compact"
                onClick={() => setPreviewOpen(true)}
              >
                <Play size={14} strokeWidth={2.6} fill="currentColor" aria-hidden="true" />
                Preview intro
              </button>
            </div>
          </div>
        </motion.section>

        {/* ── Touch controls ─────────────────────────────────────────────── */}
        <motion.section
          id="controls"
          className="settings-section glass glass--refract"
          data-glass
          variants={fadeUp}
          aria-labelledby="settings-controls-title"
        >
          <header className="settings-section__head">
            <p className="eyebrow">
              <span className="eyebrow__dot" />
              Touch controls
            </p>
            <h2 id="settings-controls-title" className="section-title section-title--sm">
              AGgems gamepad
            </h2>
            <p className="section-lead">
              AGgems replaces the built-in EmulatorJS touch pad with glass buttons, sticks, and
              D-pads. Each console shows only the controls it uses. These options are shared with
              the Controls drawer inside the emulator, so a change in either place is already
              active in the other.
            </p>
          </header>
          <ControlCustomizer previewLayout={padLayoutFor('snes')} previewName="SNES" />
        </motion.section>

        {/* ── BIOS library ───────────────────────────────────────────────── */}
        <motion.section
          id="bios"
          className="settings-section glass glass--refract"
          data-glass
          variants={fadeUp}
          aria-labelledby="settings-bios-title"
        >
          <header className="settings-section__head">
            <p className="eyebrow">
              <span className="eyebrow__dot" />
              BIOS library
            </p>
            <h2 id="settings-bios-title" className="section-title section-title--sm">
              BIOS files by region
            </h2>
            <p className="section-lead">
              Sega CD, PlayStation, Saturn, and 3DO need BIOS files. Store one file per region
              below, then choose which region is active. Inside the emulator you can switch the
              active BIOS from the Controls drawer without leaving the game.
            </p>
          </header>
          <BiosManager />
        </motion.section>

        <motion.section
          className="settings-reset glass glass--refract"
          data-glass
          variants={fadeUp}
          aria-label="Reset settings"
        >
          <div>
            <h2>Reset all settings</h2>
            <p>
              Puts color, gem shape, performance, opening, and touch controls back to their
              defaults. Stored BIOS files are not removed. Sound and privacy choices are kept.
            </p>
          </div>
          <div className="settings-reset__action">
            <button
              type="button"
              className="btn btn--ghost btn--compact"
              onClick={() => {
                resetSettings();
                setResetDone(true);
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset all settings
            </button>
            <span className="settings-reset__status" role="status" aria-live="polite">
              {resetDone ? 'Settings reset to defaults.' : ''}
            </span>
          </div>
        </motion.section>

        <InlineFooter note="Settings, BIOS files, and preferences stay in this browser." />
      </PageShell>

      {previewOpen && (
        <StartupIntro preview onReveal={ignoreReveal} onFinish={closePreview} />
      )}
    </>
  );
}
