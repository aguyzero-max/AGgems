import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowUpRight, Check, Gamepad2, Radio } from 'lucide-react';
import { PageHeader, PageShell } from '../components/PageShell';
import { InlineFooter } from '../components/InlineFooter';
import { fadeUp } from '../lib/motion';

/**
 * Netplay demo. The old site popped an "under construction" alert. This page
 * keeps that honesty but shows the planned room card, so visitors can see what
 * is coming and why it needs a relay server.
 */
export default function Netplay() {
  return (
    <PageShell className="netplay-page">
      <PageHeader
        eyebrow="Netplay demo"
        title={
          <>
            Play together, <span className="text-glow">from anywhere.</span>
          </>
        }
        lead="Two players, one game, synced through the same EmulatorJS core. The room service is still being built."
      />

      <div className="netplay-layout">
        <motion.section
          className="netplay-room glass glass--refract"
          data-glass
          aria-label="Netplay room preview"
          variants={fadeUp}
        >
          <span className="netplay-room__aurora" aria-hidden="true" />

          <div className="netplay-room__top">
            <span className="pill pill--live">
              <span className="pulse-dot pulse-dot--idle" aria-hidden="true" />
              Demo only
            </span>
            <span className="netplay-room__status">Preview · not connected</span>
          </div>

          <div className="netplay-room__code">
            <span className="netplay-room__label">Room code</span>
            <strong aria-label="Sample room code: A G, seven, K, two, M">AG–7K2M</strong>
          </div>

          <div className="netplay-room__players">
            <div className="netplay-player is-ready">
              <span className="netplay-player__avatar" aria-hidden="true">
                1
              </span>
              <div className="netplay-player__copy">
                <strong>Player one</strong>
                <span>You · ready</span>
              </div>
              <span className="netplay-player__check" aria-hidden="true">
                <Check size={15} strokeWidth={3} />
              </span>
            </div>

            <div className="netplay-player is-waiting">
              <span className="netplay-player__avatar" aria-hidden="true">
                2
              </span>
              <div className="netplay-player__copy">
                <strong>Player two</strong>
                <span>Waiting for a friend…</span>
              </div>
              <span className="waiting-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            </div>
          </div>

          <div className="netplay-room__buttons">
            <span className="btn btn--primary btn--disabled" aria-disabled="true">
              <Radio size={15} aria-hidden="true" />
              Create room · Soon
            </span>
            <Link to="/emulator" className="btn btn--ghost">
              <Gamepad2 size={15} aria-hidden="true" />
              Open Emulator
            </Link>
          </div>

          <p className="netplay-room__fine">
            This card shows the planned room layout. It does not create a room or send any data.
          </p>
        </motion.section>

        <div className="netplay-side">
          <motion.section className="netplay-steps glass glass--refract" data-glass variants={fadeUp}>
            <p className="eyebrow">
              <span className="eyebrow__dot" />
              How it will work
            </p>
            <ol className="netplay-steps__list">
              <li>
                <span className="netplay-steps__number">01</span>
                <div>
                  <strong>Load the same ROM</strong>
                  <p>Both players bring their own copy of the game.</p>
                </div>
              </li>
              <li>
                <span className="netplay-steps__number">02</span>
                <div>
                  <strong>Share a short code</strong>
                  <p>One player creates a room. The other joins with the code.</p>
                </div>
              </li>
              <li>
                <span className="netplay-steps__number">03</span>
                <div>
                  <strong>Play in sync</strong>
                  <p>Inputs travel through an EmulatorJS netplay server, so both screens stay together.</p>
                </div>
              </li>
            </ol>
          </motion.section>

          <motion.section className="netplay-note glass glass--refract" data-glass variants={fadeUp}>
            <p>
              <strong>Why is it only a demo?</strong> Netplay needs a relay server that stays
              online during a match. AGgems does not have one yet. When it does, this page becomes
              the lobby.
            </p>
            <a
              className="text-link"
              href="https://emulatorjs.org/docs4devs/netplay"
              target="_blank"
              rel="noopener noreferrer"
            >
              Read the EmulatorJS netplay guide <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </motion.section>
        </div>
      </div>

      <InlineFooter note="Netplay is a preview. No room is created and no data is sent yet." />
    </PageShell>
  );
}
