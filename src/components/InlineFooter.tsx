import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { usePrivacy } from './Privacy';
import { GemMark } from './GemMark';

interface InlineFooterProps {
  /** Hide the "Back to top" style paragraph on very short pages. */
  note?: string;
}

/**
 * Small in-flow footer for content pages. The fixed version rail lives in
 * App.tsx; this footer only carries navigation and the privacy shortcut.
 */
export function InlineFooter({ note }: InlineFooterProps) {
  const { openPreferences } = usePrivacy();
  return (
    <footer className="page-footer">
      <div className="page-footer__brand">
        <GemMark size={22} />
        <span>AGgems X</span>
      </div>
      {note && <p className="page-footer__note">{note}</p>}
      <nav className="page-footer__links" aria-label="Footer">
        <Link to="/">Home</Link>
        <Link to="/emulator">Emulator</Link>
        <Link to="/settings">Settings</Link>
        <Link to="/more-info">More Info</Link>
        <Link to="/status">Status</Link>
        <button type="button" onClick={openPreferences} className="page-footer__privacy">
          <ShieldCheck size={13} aria-hidden="true" />
          Privacy choices
        </button>
      </nav>
    </footer>
  );
}
