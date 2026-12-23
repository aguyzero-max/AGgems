import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, Gamepad2 } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { GemMark } from '../components/GemMark';
import { fadeUp } from '../lib/motion';

/** Friendly 404. The gem still gets a bow. */
export default function NotFound() {
  return (
    <PageShell className="notfound-page" size="narrow">
      <motion.section className="notfound glass glass--refract" data-glass variants={fadeUp}>
        <span className="notfound__glow" aria-hidden="true" />
        <div className="notfound__gem">
          <GemMark size={104} sparkle />
        </div>
        <p className="eyebrow">
          <span className="eyebrow__dot" />
          404 · Empty cartridge
        </p>
        <h1 className="page-title">Nothing is plugged in here.</h1>
        <p className="lead">
          That page does not exist. It may have moved during the 11.0.0 rebuild, or the link may
          have a typo.
        </p>
        <div className="cta-row cta-row--center">
          <Link to="/" className="btn btn--primary">
            <ArrowLeft size={15} aria-hidden="true" />
            Back home
          </Link>
          <Link to="/emulator" className="btn btn--ghost">
            <Gamepad2 size={15} aria-hidden="true" />
            Open Emulator
          </Link>
        </div>
      </motion.section>
    </PageShell>
  );
}
