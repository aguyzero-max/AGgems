import type { Transition, Variants } from 'motion/react';

/**
 * Motion language
 * ───────────────
 * Interactive things (press, hover, layout, modals) use springs so they feel
 * physical. Only exits use a short tween: when something leaves, it should not
 * bounce around or make the next screen wait.
 */
export const springSnappy: Transition = { type: 'spring', stiffness: 420, damping: 30, mass: 0.7 };
export const springSoft: Transition = { type: 'spring', stiffness: 220, damping: 26, mass: 0.9 };
export const springGentle: Transition = { type: 'spring', stiffness: 130, damping: 22, mass: 1 };

export const exitTween: Transition = { duration: 0.2, ease: [0.4, 0, 1, 1] };

/** Page enter/exit is applied by App.tsx to the single <motion.main> route wrapper. */
export const routeEnter: Transition = {
  type: 'spring',
  stiffness: 180,
  damping: 28,
  mass: 0.95,
  staggerChildren: 0.055,
  delayChildren: 0.04,
};

/** Stagger container inside a page. Children opt in with fadeUp. */
export const staggerContainer: Variants = {
  initial: {},
  animate: {
    transition: { staggerChildren: 0.055, delayChildren: 0.06 },
  },
};

export const fadeUp: Variants = {
  initial: { opacity: 0, y: 18 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 190, damping: 25, mass: 0.9 },
  },
};

export const fadeIn: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.5, ease: 'easeOut' } },
};

export const scaleIn: Variants = {
  initial: { opacity: 0, scale: 0.96, y: 14 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 260, damping: 24, mass: 0.85 },
  },
};
