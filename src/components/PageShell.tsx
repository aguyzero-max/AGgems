import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { useDuoViewport } from '../hooks/useDuoViewport';
import { fadeUp, staggerContainer } from '../lib/motion';

interface PageShellProps {
  children: ReactNode;
  className?: string;
  /** `wide` is used by the emulator catalogue, `narrow` by text-first pages. */
  size?: 'default' | 'wide' | 'narrow';
}

/**
 * The layout box shared by every page. It is a stagger container: direct or
 * nested motion children with `variants={fadeUp}` animate in one after another
 * while App.tsx handles the page-level fade/slide/blur.
 */
export function PageShell({ children, className = '', size = 'default' }: PageShellProps) {
  // Every page gets the shared foldable viewport state as data attributes, so
  // CSS can adapt Home, More Info, Status, Downloads, Settings and the emulator
  // library to the closed, open or Split View size without extra JS.
  const viewport = useDuoViewport();
  const widthClass = viewport.isNarrow ? 'narrow' : viewport.isWide ? 'wide' : 'mid';
  return (
    <motion.div
      className={`page page--${size} ${className}`}
      data-duo={widthClass}
      data-posture={viewport.postureHint}
      data-near-square={viewport.isNearSquare ? 'true' : 'false'}
      variants={staggerContainer}
      initial="initial"
      animate="animate"
    >
      {children}
    </motion.div>
  );
}

interface PageHeaderProps {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  /** Optional right-hand slot for a small decorative or factual element. */
  aside?: ReactNode;
  align?: 'left' | 'center';
  titleId?: string;
}

export function PageHeader({ eyebrow, title, lead, aside, align = 'left', titleId }: PageHeaderProps) {
  return (
    <header className={`page-header page-header--${align}`}>
      <div className="page-header__copy">
        <motion.p className="eyebrow" variants={fadeUp}>
          <span className="eyebrow__dot" aria-hidden="true" />
          {eyebrow}
        </motion.p>
        <motion.h1 id={titleId} className="page-title" variants={fadeUp}>
          {title}
        </motion.h1>
        {lead && (
          <motion.p className="lead" variants={fadeUp}>
            {lead}
          </motion.p>
        )}
      </div>
      {aside && (
        <motion.div className="page-header__aside" variants={fadeUp}>
          {aside}
        </motion.div>
      )}
    </header>
  );
}
