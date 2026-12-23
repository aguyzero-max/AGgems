import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BarChart3, Check, LockKeyhole, ShieldCheck, X } from 'lucide-react';
import { useModalFocus } from '../hooks/useModalFocus';
import { exitTween, springSoft } from '../lib/motion';

type Consent = 'accepted' | 'essential';

interface PrivacyContextValue {
  /** "accepted" or "essential". Null means the visitor has not chosen yet. */
  consent: Consent | null;
  allowAnalytics: boolean;
  privacySignal: boolean;
  openPreferences: () => void;
}

const STORAGE_KEY = 'aggems.privacy.v1';
const ANALYTICS_FLAG = 'aggems.analytics.loaded.v1';

const PrivacyContext = createContext<PrivacyContextValue | null>(null);

export function usePrivacy(): PrivacyContextValue {
  const value = useContext(PrivacyContext);
  if (!value) throw new Error('usePrivacy must be used inside <PrivacyProvider>.');
  return value;
}

function readStoredConsent(): Consent | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === 'accepted' || value === 'essential' ? value : null;
  } catch {
    // Private mode or storage disabled: behave as if there is no stored choice.
    return null;
  }
}

/** Global Privacy Control and Do Not Track are treated as "essential only". */
function detectPrivacySignal(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
  const win = window as Window & { doNotTrack?: string | null };
  return (
    nav.globalPrivacyControl === true ||
    nav.doNotTrack === '1' ||
    win.doNotTrack === '1' ||
    nav.msDoNotTrack === '1'
  );
}

/**
 * Consent + privacy UI.
 *
 * Design choices:
 *  • The banner is a quiet bottom sheet, not a full-screen roadblock. It waits
 *    1.4s after load so the page can settle first, and closing it counts as
 *    "essential only" — never as implied consent.
 *  • GPC / DNT visitors see no banner. Their effective choice is already
 *    essential, and the "Allow analytics" option is disabled.
 *  • Vercel Web Analytics is only injected after explicit opt-in, and only in
 *    a production build (or when VITE_ENABLE_ANALYTICS=true). If a visitor
 *    later withdraws consent, the page reloads once to remove the tracker.
 */
export function PrivacyProvider({ children }: { children: ReactNode }) {
  const initialChoice = useRef<Consent | null>(readStoredConsent());
  const [consent, setConsent] = useState<Consent | null>(initialChoice.current);
  const [privacySignal] = useState<boolean>(detectPrivacySignal);
  const [bannerVisible, setBannerVisible] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [draft, setDraft] = useState<Consent>('essential');

  const dialogRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const effectiveConsent: Consent | null = consent ?? (privacySignal ? 'essential' : null);
  const allowAnalytics = effectiveConsent === 'accepted' && !privacySignal;

  // Show the banner only to visitors who have not made a choice and do not
  // send a privacy signal. The delay lets the hero finish its entrance.
  useEffect(() => {
    if (consent !== null || privacySignal) return;
    const timer = window.setTimeout(() => setBannerVisible(true), 1400);
    return () => window.clearTimeout(timer);
  }, [consent, privacySignal]);

  // Inject Vercel Web Analytics only after opt-in.
  useEffect(() => {
    if (!allowAnalytics) return;
    const analyticsAvailable =
      import.meta.env.PROD || import.meta.env.VITE_ENABLE_ANALYTICS === 'true';
    if (!analyticsAvailable) return;
    try {
      if (window.sessionStorage.getItem(ANALYTICS_FLAG) === '1') return;
    } catch {
      // Ignore storage errors; analytics can still load.
    }
    let cancelled = false;
    void import('@vercel/analytics').then(({ inject }) => {
      if (cancelled) return;
      inject({ mode: import.meta.env.PROD ? 'production' : 'development' });
      try {
        window.sessionStorage.setItem(ANALYTICS_FLAG, '1');
      } catch {
        // Ignore storage errors.
      }
    });
    return () => {
      cancelled = true;
    };
  }, [allowAnalytics]);

  const choose = useCallback(
    (value: Consent) => {
      const next: Consent = privacySignal ? 'essential' : value;
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // The choice still applies for this visit.
      }
      setConsent(next);
      setBannerVisible(false);

      // Removing analytics mid-session is only fully effective after reload,
      // because the Vercel script cannot unload itself.
      if (next === 'essential') {
        let wasLoaded = false;
        try {
          wasLoaded = window.sessionStorage.getItem(ANALYTICS_FLAG) === '1';
          window.sessionStorage.removeItem(ANALYTICS_FLAG);
        } catch {
          wasLoaded = false;
        }
        if (wasLoaded) window.setTimeout(() => window.location.reload(), 80);
      }
    },
    [privacySignal],
  );

  const openPreferences = useCallback(() => {
    setDraft(effectiveConsent === 'accepted' && !privacySignal ? 'accepted' : 'essential');
    setPreferencesOpen(true);
    setBannerVisible(false);
  }, [effectiveConsent, privacySignal]);

  const closePreferences = useCallback(() => {
    setPreferencesOpen(false);
    if (consent === null && !privacySignal) {
      window.setTimeout(() => setBannerVisible(true), 260);
    }
  }, [consent, privacySignal]);

  useModalFocus(preferencesOpen, closePreferences, dialogRef, headingRef);

  const handleSave = () => {
    closePreferences();
    choose(draft);
  };

  const handleRadioKeys = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const next: Consent = draft === 'accepted' ? 'essential' : 'accepted';
    if (next === 'accepted' && privacySignal) return;
    setDraft(next);
    window.requestAnimationFrame(() => {
      document.getElementById(`privacy-option-${next}`)?.focus();
    });
  };

  const value = useMemo<PrivacyContextValue>(
    () => ({ consent: effectiveConsent, allowAnalytics, privacySignal, openPreferences }),
    [effectiveConsent, allowAnalytics, privacySignal, openPreferences],
  );

  return (
    <PrivacyContext.Provider value={value}>
      {children}

      {/* Quiet consent banner */}
      <AnimatePresence>
        {bannerVisible && !preferencesOpen && (
          <motion.aside
            className="privacy-banner glass glass--strong glass--refract"
            data-glass
            role="region"
            aria-label="Privacy choices"
            initial={{ opacity: 0, y: 26, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: springSoft }}
            exit={{ opacity: 0, y: 18, scale: 0.97, transition: exitTween }}
          >
            <span className="privacy-banner__icon" aria-hidden="true">
              <ShieldCheck size={20} />
            </span>
            <div className="privacy-banner__copy">
              <p className="privacy-banner__title">Your privacy, in plain words.</p>
              <p className="privacy-banner__text">
                Essential storage remembers this choice. Optional analytics counts page views so
                AGuyProductions knows what is worth building. No ads. No profiles.
              </p>
            </div>
            <div className="privacy-banner__actions">
              <motion.button
                type="button"
                className="btn btn--ghost btn--compact"
                whileTap={{ scale: 0.96 }}
                transition={springSoft}
                onClick={() => choose('essential')}
              >
                Essential only
              </motion.button>
              <motion.button
                type="button"
                className="btn btn--primary btn--compact"
                whileTap={{ scale: 0.96 }}
                transition={springSoft}
                onClick={() => choose('accepted')}
              >
                <BarChart3 size={14} aria-hidden="true" />
                Allow analytics
              </motion.button>
            </div>
            <button
              type="button"
              className="icon-btn privacy-banner__close"
              aria-label="Close and use essential storage only"
              onClick={() => choose('essential')}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Detailed preferences dialog */}
      <AnimatePresence>
        {preferencesOpen && (
          <motion.div
            className="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.25 } }}
            exit={{ opacity: 0, transition: exitTween }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closePreferences();
            }}
          >
            <motion.div
              ref={dialogRef}
              className="privacy-modal glass glass--strong glass--refract"
              data-glass
              role="dialog"
              aria-modal="true"
              aria-labelledby="privacy-modal-title"
              aria-describedby="privacy-modal-desc"
              tabIndex={-1}
              initial={{ opacity: 0, y: 22, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1, transition: springSoft }}
              exit={{ opacity: 0, y: 12, scale: 0.97, transition: exitTween }}
            >
              <div className="privacy-modal__top">
                <span className="privacy-modal__icon" aria-hidden="true">
                  <LockKeyhole size={20} />
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Close privacy choices"
                  onClick={closePreferences}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <h2 id="privacy-modal-title" className="privacy-modal__title" ref={headingRef} tabIndex={-1}>
                Privacy choices
              </h2>
              <p id="privacy-modal-desc" className="privacy-modal__lead">
                You decide what AGgems remembers. The site works the same either way.
              </p>

              {privacySignal && (
                <p className="privacy-signal" role="status">
                  <ShieldCheck size={15} aria-hidden="true" />
                  Your browser is sending a privacy signal (Do Not Track or Global Privacy Control),
                  so analytics stays off.
                </p>
              )}

              <div
                className="privacy-options"
                role="radiogroup"
                aria-label="Analytics preference"
                onKeyDown={handleRadioKeys}
              >
                <button
                  type="button"
                  id="privacy-option-essential"
                  role="radio"
                  aria-checked={draft === 'essential'}
                  tabIndex={draft === 'essential' ? 0 : -1}
                  className={`privacy-option${draft === 'essential' ? ' is-selected' : ''}`}
                  onClick={() => setDraft('essential')}
                >
                  <span className="privacy-option__radio" aria-hidden="true">
                    {draft === 'essential' && <Check size={12} strokeWidth={3} />}
                  </span>
                  <span className="privacy-option__body">
                    <span className="privacy-option__title">
                      Essential only
                      <span className="pill pill--quiet">Always on</span>
                    </span>
                    <span className="privacy-option__text">
                      Remembers this choice on this device. No analytics script is loaded.
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  id="privacy-option-accepted"
                  role="radio"
                  aria-checked={draft === 'accepted'}
                  aria-disabled={privacySignal}
                  disabled={privacySignal}
                  tabIndex={!privacySignal && draft === 'accepted' ? 0 : -1}
                  className={`privacy-option${draft === 'accepted' ? ' is-selected' : ''}`}
                  onClick={() => !privacySignal && setDraft('accepted')}
                >
                  <span className="privacy-option__radio" aria-hidden="true">
                    {draft === 'accepted' && <Check size={12} strokeWidth={3} />}
                  </span>
                  <span className="privacy-option__body">
                    <span className="privacy-option__title">
                      Analytics allowed
                      <span className="pill pill--quiet">{privacySignal ? 'Unavailable' : 'Optional'}</span>
                    </span>
                    <span className="privacy-option__text">
                      Also loads Vercel Web Analytics, which counts page views and referrers. No
                      ads, no cross-site profiles.
                    </span>
                  </span>
                </button>
              </div>

              <div className="privacy-modal__footer">
                <p className="privacy-modal__fine">
                  <ShieldCheck size={13} aria-hidden="true" />
                  Stored only in this browser. You can change this at any time.
                </p>
                <motion.button
                  type="button"
                  className="btn btn--primary btn--compact"
                  whileTap={{ scale: 0.96 }}
                  transition={springSoft}
                  onClick={handleSave}
                >
                  Save choices
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PrivacyContext.Provider>
  );
}
