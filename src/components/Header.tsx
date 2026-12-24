import { useEffect, useRef, useState, type ComponentType } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  Download,
  Gamepad2,
  House,
  Info,
  ListTree,
  Menu,
  Play,
  Radio,
  Settings as SettingsIcon,
  ShieldCheck,
  UserRound,
  X,
  type LucideProps,
} from 'lucide-react';
import { GemMark } from './GemMark';
import { XMark } from './XMark';
import { usePrivacy } from './Privacy';
import { SoundToggle } from './Sound';
import { exitTween, springSnappy, springSoft } from '../lib/motion';

interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<LucideProps>;
}

const PRIMARY: NavItem[] = [
  { to: '/', label: 'Home', icon: House },
  { to: '/emulator', label: 'Emulator', icon: Gamepad2 },
  { to: '/more-info', label: 'More Info', icon: Info },
  { to: '/status', label: 'Status', icon: Activity },
];

const MENU: NavItem[] = [
  { to: '/', label: 'Home', icon: House },
  { to: '/emulator', label: 'Open Emulator', icon: Gamepad2 },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
  { to: '/more-info', label: 'More Info', icon: Info },
  { to: '/downloads', label: 'Download ROMs', icon: Download },
  { to: '/netplay', label: 'Netplay Demo', icon: Radio },
  { to: '/status', label: 'Status', icon: Activity },
  { to: '/about', label: 'About', icon: UserRound },
  { to: '/changelog', label: 'Changelog', icon: ListTree },
];

function isActive(pathname: string, to: string) {
  return to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`);
}

/**
 * Floating Liquid Glass navigation. It is mounted once by App.tsx and stays
 * put between routes, so only the active-pill indicator moves. On the
 * emulator route the whole bar morphs upward and out of the way to give the
 * game full immersion.
 */
export function Header() {
  const { pathname } = useLocation();
  const { openPreferences } = usePrivacy();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);
  const isEmulator = pathname === '/emulator';

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Escape closes; a press outside the header stack also closes.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen]);

  const handlePrivacy = () => {
    setMenuOpen(false);
    openPreferences();
  };

  return (
    <AnimatePresence>
      {!isEmulator && (
        <motion.div
          className="site-header-wrap"
          initial={{ y: -22, opacity: 0 }}
          animate={{ y: 0, opacity: 1, transition: springSoft }}
          exit={{ y: -26, opacity: 0, transition: exitTween }}
        >
          <div className="site-header-stack" ref={headerRef}>
            <header className="site-header glass glass--refract" data-glass>
              <Link
                to="/"
                className="brand brand--header"
                aria-label="AGgems X — home"
                onMouseEnter={() => {
                  // Tiny detail: hovering the mini gem wakes its highlight.
                  headerRef.current?.querySelector('.gem')?.classList.add('is-lit');
                }}
                onMouseLeave={() => headerRef.current?.querySelector('.gem')?.classList.remove('is-lit')}
              >
                <GemMark size={30} />
                <span className="brand__word">AGgems</span>
                <XMark size={14} className="brand__x" />
              </Link>

              <nav className="site-nav" aria-label="Primary">
                {PRIMARY.map((item) => {
                  const active = isActive(pathname, item.to);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={`site-nav__link${active ? ' is-active' : ''}`}
                      aria-current={active ? 'page' : undefined}
                    >
                      {active && (
                        <motion.span
                          layoutId="nav-active"
                          className="site-nav__active"
                          transition={springSnappy}
                        />
                      )}
                      <span className="site-nav__label">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="site-header__actions">
                <Link
                  to="/settings"
                  className={`icon-btn header-settings${pathname === '/settings' ? ' is-active' : ''}`}
                  aria-label="Settings"
                  title="Settings"
                  aria-current={pathname === '/settings' ? 'page' : undefined}
                >
                  <SettingsIcon size={17} aria-hidden="true" />
                </Link>
                <SoundToggle />
                <Link to="/emulator" className="btn btn--primary btn--compact header-cta">
                  <Play size={13} strokeWidth={2.6} fill="currentColor" aria-hidden="true" />
                  <span>Play</span>
                </Link>
                <button
                  type="button"
                  className="icon-btn menu-btn"
                  aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                  aria-expanded={menuOpen}
                  aria-controls="mobile-menu"
                  onClick={() => setMenuOpen((open) => !open)}
                >
                  {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
                </button>
              </div>
            </header>

            <AnimatePresence>
              {menuOpen && (
                <motion.nav
                  id="mobile-menu"
                  className="mobile-menu glass glass--strong glass--refract"
                  data-glass
                  aria-label="All pages"
                  initial={{ opacity: 0, y: -10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1, transition: springSoft }}
                  exit={{ opacity: 0, y: -8, scale: 0.98, transition: exitTween }}
                >
                  <div className="mobile-menu__grid">
                    {MENU.map((item) => {
                      const Icon = item.icon;
                      const active = isActive(pathname, item.to);
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          className={`mobile-menu__link${active ? ' is-active' : ''}`}
                          aria-current={active ? 'page' : undefined}
                        >
                          <span className="mobile-menu__icon">
                            <Icon size={17} aria-hidden="true" />
                          </span>
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                  <div className="mobile-menu__utils">
                    <SoundToggle variant="menu" />
                    <button type="button" className="mobile-menu__utility" onClick={handlePrivacy}>
                      <ShieldCheck size={15} aria-hidden="true" />
                      <span>Privacy choices</span>
                    </button>
                  </div>
                </motion.nav>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
