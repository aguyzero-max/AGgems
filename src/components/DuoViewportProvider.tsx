import type { ReactNode } from 'react';
import { DuoViewportContext, useDuoViewportEngine } from '../hooks/useDuoViewport';

/**
 * Provides the shared foldable viewport / posture state for the whole app.
 * Mounted once in App.tsx above the router pages; pages read it with
 * useDuoViewport() and CSS reacts to the data attributes it writes on <html>.
 */
export function DuoViewportProvider({ children }: { children: ReactNode }) {
  const viewport = useDuoViewportEngine();
  return <DuoViewportContext.Provider value={viewport}>{children}</DuoViewportContext.Provider>;
}
