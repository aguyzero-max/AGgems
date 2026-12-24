import {
  forwardRef,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  LockKeyhole,
  RotateCcw,
  Search,
  Settings as SettingsIcon,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { InlineFooter } from '../components/InlineFooter';
import { GemMark } from '../components/GemMark';
import { XMark } from '../components/XMark';
import { ConsoleGlyph } from '../components/ConsoleGlyph';
import { RomDropDialog } from '../components/RomDropDialog';
import { EmulatorSession } from '../components/EmulatorSession';
import {
  CONSOLES,
  FAMILIES,
  FAMILY_MAP,
  searchConsoles,
  type FamilyId,
  type GameConsole,
} from '../data/consoles';
import type { EmulatorSessionPayload } from '../lib/emulator';
import { fadeUp, springSnappy, springSoft } from '../lib/motion';

type FamilyFilter = 'all' | FamilyId;

const FAMILY_FILTERS: Array<{ id: FamilyFilter; name: string; count: number }> = [
  { id: 'all', name: 'All', count: CONSOLES.length },
  ...FAMILIES.map((family) => ({
    id: family.id as FamilyFilter,
    name: family.shortName,
    count: CONSOLES.filter((item) => item.family === family.id).length,
  })),
];

interface ConsoleCardProps {
  gameConsole: GameConsole;
  onSelect: (gameConsole: GameConsole) => void;
}

/**
 * A console tile. forwardRef is required so AnimatePresence's popLayout mode
 * can measure the tile while it animates out during filtering.
 */
const ConsoleCard = forwardRef<HTMLButtonElement, ConsoleCardProps>(function ConsoleCard(
  { gameConsole, onSelect },
  ref,
) {
  const accent = FAMILY_MAP[gameConsole.family];
  const visibleExtensions = gameConsole.extensions.slice(0, 3);
  const extraCount = gameConsole.extensions.length - visibleExtensions.length;

  return (
    <motion.button
      ref={ref}
      type="button"
      layout="position"
      className="console-card glass glass--refract"
      data-glass
      style={
        {
          '--accent': accent.accent,
          '--accent-soft': accent.accentSoft,
        } as CSSProperties
      }
      onClick={() => onSelect(gameConsole)}
      aria-label={`Play ${gameConsole.fullName}`}
      initial={{ opacity: 0, scale: 0.94, y: 10 }}
      animate={{
        opacity: 1,
        scale: 1,
        y: 0,
        transition: { type: 'spring', stiffness: 260, damping: 24, mass: 0.85 },
      }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.16, ease: 'easeIn' } }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.985 }}
      transition={springSnappy}
    >
      <span className="console-card__sheen" aria-hidden="true" />
      <span className="console-card__top">
        <span className="console-card__tile" aria-hidden="true">
          <ConsoleGlyph kind={gameConsole.glyph} size={34} />
        </span>
        <span className="console-card__badges">
          {gameConsole.experimental && <span className="mini-badge">Beta</span>}
          {gameConsole.bios && (
            <span className="mini-badge mini-badge--quiet" title="A BIOS file may be needed">
              BIOS
            </span>
          )}
        </span>
      </span>

      <span className="console-card__name">{gameConsole.name}</span>
      <span className="console-card__full">{gameConsole.fullName}</span>

      <span className="console-card__bottom">
        <span className="console-card__exts">
          {visibleExtensions.map((ext) => (
            <span key={ext} className="ext-chip ext-chip--tiny">
              .{ext}
            </span>
          ))}
          {extraCount > 0 && <span className="ext-chip ext-chip--tiny ext-chip--more">+{extraCount}</span>}
        </span>
        <span className="console-card__go" aria-hidden="true">
          <ArrowUpRight size={16} />
        </span>
      </span>
    </motion.button>
  );
});

/**
 * Emulator library + immersive player.
 *
 * The library stays mounted underneath the player overlay. That means ending a
 * session simply fades the glass player away and returns to the exact search
 * and scroll position — no reload, no lost place.
 */
export default function Emulator() {
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState<FamilyFilter>('all');
  const [selected, setSelected] = useState<GameConsole | null>(null);
  const [session, setSession] = useState<EmulatorSessionPayload | null>(null);
  const deferredQuery = useDeferredValue(query);
  const searchRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const matches = searchConsoles(deferredQuery);
    return family === 'all' ? matches : matches.filter((item) => item.family === family);
  }, [deferredQuery, family]);

  // Press "/" anywhere on the library to jump into search.
  useEffect(() => {
    if (selected || session) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected, session]);

  const closeDialog = useCallback(() => setSelected(null), []);

  const startSession = useCallback((payload: EmulatorSessionPayload) => {
    setSelected(null);
    setSession(payload);
  }, []);

  const endSession = useCallback(() => {
    setSession(null);
    // Return focus to the library once the player has animated away.
    window.setTimeout(() => {
      document.querySelector<HTMLButtonElement>('.console-card')?.focus({ preventScroll: true });
    }, 340);
  }, []);

  const resetFilters = () => {
    setQuery('');
    setFamily('all');
    window.requestAnimationFrame(() => searchRef.current?.focus());
  };

  const trimmedQuery = deferredQuery.trim();
  const isFiltered = trimmedQuery.length > 0 || family !== 'all';
  const resultText = isFiltered
    ? `${filtered.length} of ${CONSOLES.length} systems${
        family !== 'all' ? ` in ${FAMILY_MAP[family].shortName}` : ''
      }${trimmedQuery ? ` matching “${trimmedQuery}”` : ''}`
    : `All ${CONSOLES.length} systems, ready when you are.`;

  return (
    <PageShell className="emulator-page" size="wide">
      <div className="emu-topbar">
        <Link to="/" className="brand brand--emulator" aria-label="AGgems X — home">
          <GemMark size={28} />
          <span className="brand__word">AGgems</span>
          <XMark size={13} className="brand__x" />
        </Link>
        <div className="emu-topbar__right">
          <span className="status-chip">
            <LockKeyhole size={13} aria-hidden="true" />
            Local only
          </span>
          <Link to="/settings" className="btn btn--ghost btn--compact">
            <SettingsIcon size={15} aria-hidden="true" />
            Settings
          </Link>
          <Link to="/" className="btn btn--ghost btn--compact">
            <ArrowLeft size={15} aria-hidden="true" />
            Home
          </Link>
        </div>
      </div>

      <motion.header className="emu-hero" variants={fadeUp}>
        <div className="emu-hero__copy">
          <p className="eyebrow">
            <span className="eyebrow__dot" />
            Choose your console
          </p>
          <h1 className="page-title">
            What are we <span className="text-glow">playing?</span>
          </h1>
          <p className="lead">
            Pick a system, then drop in a ROM. Files are read on this device and never uploaded.
          </p>
        </div>
        <div className="emu-hero__stats glass glass--refract" data-glass aria-label="Library facts">
          <div className="emu-stat">
            <strong>{CONSOLES.length}</strong>
            <span>systems</span>
          </div>
          <div className="emu-stat">
            <strong>{FAMILIES.length}</strong>
            <span>families</span>
          </div>
          <div className="emu-stat">
            <strong>0</strong>
            <span>uploads</span>
          </div>
        </div>
      </motion.header>

      <motion.div className="emu-toolbar glass glass--refract" data-glass variants={fadeUp}>
        <label className="search-field">
          <Search size={17} aria-hidden="true" />
          <span className="sr-only">Search consoles</span>
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search consoles or file types…"
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              className="search-field__clear"
              aria-label="Clear search"
              onClick={() => {
                setQuery('');
                searchRef.current?.focus();
              }}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
          <kbd className="search-field__key" aria-hidden="true">
            /
          </kbd>
        </label>

        <div className="filter-chips" role="group" aria-label="Filter by console family">
          {FAMILY_FILTERS.map((item) => {
            const active = family === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`filter-chip${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => setFamily(item.id)}
              >
                {active && (
                  <motion.span
                    layoutId="family-chip-active"
                    className="filter-chip__bg"
                    transition={springSnappy}
                    aria-hidden="true"
                  />
                )}
                <span className="filter-chip__label">{item.name}</span>
                <span className="filter-chip__count">{item.count}</span>
              </button>
            );
          })}
        </div>
      </motion.div>

      <motion.p className="emu-results" variants={fadeUp} role="status" aria-live="polite">
        {resultText}
      </motion.p>

      <div className="console-grid">
        <AnimatePresence mode="popLayout" initial={false}>
          {filtered.map((gameConsole) => (
            <ConsoleCard key={gameConsole.id} gameConsole={gameConsole} onSelect={setSelected} />
          ))}
        </AnimatePresence>
      </div>

      {filtered.length === 0 && (
        <motion.div
          className="emu-empty glass glass--refract"
          data-glass
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: springSoft }}
        >
          <span className="emu-empty__icon" aria-hidden="true">
            <Search size={22} />
          </span>
          <h2>No consoles match that.</h2>
          <p>Try a shorter name, a file extension like “.gba”, or clear the filters.</p>
          <motion.button
            type="button"
            className="btn btn--primary btn--compact"
            whileTap={{ scale: 0.96 }}
            transition={springSoft}
            onClick={resetFilters}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Reset search &amp; filters
          </motion.button>
        </motion.div>
      )}

      <motion.div className="emu-local-note" variants={fadeUp}>
        <span className="emu-local-note__icon" aria-hidden="true">
          <ShieldCheck size={17} />
        </span>
        <p>
          <strong>Your ROMs stay yours.</strong> AGgems reads the file straight from your device with an
          in-browser blob URL. Nothing is sent to a server, and no game files are stored.
        </p>
      </motion.div>

      <InlineFooter note="Powered by EmulatorJS cores. Your results stay on this device." />

      {/* Step 2: drop zone dialog */}
      <AnimatePresence>
        {selected && (
          <RomDropDialog
            key={selected.id}
            gameConsole={selected}
            onClose={closeDialog}
            onStart={startSession}
          />
        )}
      </AnimatePresence>

      {/* Step 3: immersive player overlay */}
      <AnimatePresence>
        {session && <EmulatorSession key="emulator-session" session={session} onEnd={endSession} />}
      </AnimatePresence>
    </PageShell>
  );
}
