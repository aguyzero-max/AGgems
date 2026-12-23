import { useEffect, useState, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import { BarChart3, Gamepad2, RefreshCw, Server } from 'lucide-react';
import { PageHeader, PageShell } from '../components/PageShell';
import { InlineFooter } from '../components/InlineFooter';
import { ResponseChart } from '../components/ResponseChart';
import {
  PROBE_INTERVAL_MS,
  useStatusMonitor,
  type ServiceId,
  type ServiceState,
} from '../hooks/useStatusMonitor';
import { fadeUp, springSoft } from '../lib/motion';

const SERVICE_ICONS: Record<ServiceId, typeof Gamepad2> = {
  emulator: Gamepad2,
  analytics: BarChart3,
  server: Server,
};

const OVERALL_COPY: Record<
  'checking' | 'operational' | 'degraded',
  { title: string; description: string }
> = {
  checking: {
    title: 'Checking systems…',
    description: 'Running live probes from your browser. First results arrive in a moment.',
  },
  operational: {
    title: 'All Systems Operational',
    description: 'Every live probe answered normally. Checks repeat every 15 seconds.',
  },
  degraded: {
    title: 'Degraded performance',
    description: 'At least one live probe did not answer. Probes retry automatically every 15 seconds.',
  },
};

function statusLabel(service: ServiceState): string {
  if (service.status === 'checking') return 'Checking';
  if (service.probing) return 'Probing';
  return service.status === 'operational' ? 'Operational' : 'Degraded';
}

function formatClock(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function secondsAgo(timestamp: number | null, now: number): string {
  if (!timestamp) return 'just now';
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (seconds < 2) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  return `${Math.floor(seconds / 60)}m ago`;
}

/**
 * Status dashboard. All numbers on this page come from real probes made by
 * the visitor's browser (see useStatusMonitor). The layout stays elegant:
 * one hero state, three service cards with live charts, and a short note on
 * how the checks work.
 */
export default function Status() {
  const { services, overall, probeAll } = useStatusMonitor();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const overallCopy = OVERALL_COPY[overall];
  const anyProbing = services.some((service) => service.probing);
  const totalChecks = services.reduce((sum, service) => sum + service.probeCount, 0);
  const latestCheck = services.reduce<number | null>(
    (latest, service) =>
      service.lastChecked && (!latest || service.lastChecked > latest) ? service.lastChecked : latest,
    null,
  );

  return (
    <PageShell className="status-page">
      <PageHeader
        eyebrow="Status"
        title={
          <>
            Lights on. <span className="text-glow">Checked live.</span>
          </>
        }
        lead="Every service below is probed from this browser, not from a dashboard on a server. You see the route you actually use."
      />

      <motion.section
        className={`status-hero glass glass--refract status-hero--${overall}`}
        data-glass
        aria-labelledby="overall-status-title"
        variants={fadeUp}
      >
        <span className="status-hero__aurora" aria-hidden="true" />

        <div className="status-orbit" aria-hidden="true">
          <span className="status-orbit__ring status-orbit__ring--1" />
          <span className="status-orbit__ring status-orbit__ring--2" />
          <span className="status-orbit__ring status-orbit__ring--3" />
          <span className="status-orbit__core" />
        </div>

        <div className="status-hero__copy">
          <p className="eyebrow">
            <span className="eyebrow__dot" />
            Overall status
          </p>
          <h2 id="overall-status-title" aria-live="polite">
            {overallCopy.title}
          </h2>
          <p>{overallCopy.description}</p>
        </div>

        <div className="status-hero__meta">
          <div className="status-hero__meta-row">
            <div>
              <span>Updated</span>
              <strong>{secondsAgo(latestCheck, now)}</strong>
            </div>
            <div>
              <span>Interval</span>
              <strong>{PROBE_INTERVAL_MS / 1000} seconds</strong>
            </div>
            <div>
              <span>Live checks</span>
              <strong>{totalChecks}</strong>
            </div>
          </div>
          <motion.button
            type="button"
            className="btn btn--ghost btn--compact status-hero__probe"
            whileTap={{ scale: 0.96 }}
            transition={springSoft}
            onClick={probeAll}
          >
            <RefreshCw size={14} className={anyProbing ? 'is-spinning' : undefined} aria-hidden="true" />
            {anyProbing ? 'Probing…' : 'Probe all now'}
          </motion.button>
        </div>
      </motion.section>

      <motion.div className="status-section-head" variants={fadeUp}>
        <p className="eyebrow">
          <span className="eyebrow__dot" />
          Service checks
        </p>
        <h2 className="section-title section-title--sm">Three probes. One honest picture.</h2>
      </motion.div>

      <div className="status-grid">
        {services.map((service) => {
          const Icon = SERVICE_ICONS[service.id];
          const uptime =
            service.probeCount > 0 ? `${Math.round((service.okCount / service.probeCount) * 100)}%` : '—';
          return (
            <motion.article
              key={service.id}
              className={`status-card glass glass--refract status-card--${service.status}`}
              data-glass
              style={{ '--accent': service.accent } as CSSProperties}
              variants={fadeUp}
            >
              <div className="status-card__head">
                <span className="status-card__icon" aria-hidden="true">
                  <Icon size={19} />
                </span>
                <div className="status-card__title">
                  <h3>{service.name}</h3>
                  <p>{service.kicker}</p>
                </div>
                <span className={`status-pill status-pill--${service.status}`}>
                  <span className="status-pill__dot" aria-hidden="true" />
                  {statusLabel(service)}
                </span>
              </div>

              <p className="status-card__desc">{service.description}</p>

              <div className="status-card__metric">
                <div>
                  <span className="status-card__metric-label">Response time</span>
                  <strong className="status-card__latency">
                    {service.latency !== null ? (
                      <>
                        {service.latency}
                        <small>ms</small>
                      </>
                    ) : (
                      <span className="status-card__latency-empty">—</span>
                    )}
                  </strong>
                </div>
                <div className="status-card__mini">
                  <span>Session success</span>
                  <strong>{uptime}</strong>
                </div>
              </div>

              <ResponseChart
                samples={service.samples}
                accent={service.accent}
                label={`${service.name} response time history`}
              />

              <dl className="status-card__meta">
                <div>
                  <dt>Endpoint</dt>
                  <dd>{service.endpoint}</dd>
                </div>
                <div>
                  <dt>Last probe</dt>
                  <dd>{service.lastChecked ? formatClock(service.lastChecked) : 'Waiting…'}</dd>
                </div>
                <div>
                  <dt>Check</dt>
                  <dd>{service.check}</dd>
                </div>
              </dl>
            </motion.article>
          );
        })}
      </div>

      <motion.section className="status-foot glass glass--refract" data-glass variants={fadeUp}>
        <div>
          <strong>How these checks work</strong>
          <p>
            Each probe requests a small asset and times the round trip. Latency includes your own
            network, so absolute numbers differ from place to place. A probe that does not answer
            within 8 seconds is marked degraded. No status is stored on a server, and nothing here
            is simulated.
          </p>
        </div>
        <span className="status-foot__badge">
          <span className="pulse-dot" aria-hidden="true" />
          Probing from your browser
        </span>
      </motion.section>

      <InlineFooter note="Live checks cover EmulatorJS delivery, analytics script delivery, and this site." />
    </PageShell>
  );
}
