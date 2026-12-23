import { VERSION } from '../data/version';

/**
 * Quiet, always-visible version line pinned to the bottom of the viewport.
 * It is intentionally not a footer: the original site kept the version at the
 * bottom of every screen, and a fixed rail keeps that promise while pages
 * grow and shrink. Active emulator sessions hide it from the chrome.
 */
export function VersionRail() {
  return (
    <div className="version-rail" role="contentinfo" aria-label={`Version ${VERSION} — Made by AGuyProductions`}>
      <span className="version-rail__gem" aria-hidden="true" />
      <span>Version {VERSION}</span>
      <span className="version-rail__dash" aria-hidden="true">
        —
      </span>
      <span>Made by AGuyProductions</span>
    </div>
  );
}
