import { useCallback, useEffect, useRef, useState } from 'react';

export type ServiceId = 'emulator' | 'analytics' | 'server';
export type ServiceStatus = 'checking' | 'operational' | 'degraded';

export interface ServiceSample {
  /** Round-trip time in milliseconds, or null when the probe failed. */
  ms: number | null;
  ok: boolean;
  at: number;
}

export interface ServiceState {
  id: ServiceId;
  name: string;
  kicker: string;
  description: string;
  endpoint: string;
  check: string;
  accent: string;
  status: ServiceStatus;
  latency: number | null;
  samples: ServiceSample[];
  lastChecked: number | null;
  probeCount: number;
  okCount: number;
  probing: boolean;
  error?: string;
}

interface ServiceDef {
  id: ServiceId;
  name: string;
  kicker: string;
  description: string;
  endpoint: string;
  check: string;
  accent: string;
  probe: () => Promise<number>;
}

export const PROBE_INTERVAL_MS = 15_000;
export const HISTORY_SIZE = 28;
const INITIAL_BURST = 8;

/**
 * Each function performs one real network request and resolves with its
 * round-trip time. A non-2xx response or an 8-second timeout rejects.
 *
 * The URLs are small public assets:
 *  • EmulatorJS loader.js (the exact file the player loads)
 *  • Vercel's analytics delivery script
 *  • This site's own favicon, with a cache-busting query so it reaches edge
 */
async function timedFetch(
  url: string,
  credentials: RequestCredentials = 'omit',
): Promise<number> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8_000);
  const started = performance.now();
  try {
    const response = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      cache: 'no-store',
      credentials,
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    // Let the body finish so the timing covers the whole small asset.
    await response.arrayBuffer();
    return Math.max(1, Math.round(performance.now() - started));
  } finally {
    window.clearTimeout(timeout);
  }
}

const SERVICE_DEFS: ServiceDef[] = [
  {
    id: 'emulator',
    name: 'Emulator Service',
    kicker: 'Core delivery',
    description: 'The EmulatorJS loader and cores, fetched from the public EmulatorJS CDN when you start a game.',
    endpoint: 'cdn.emulatorjs.org',
    check: 'Loader asset (loader.js)',
    accent: '#5ff1bd',
    probe: () => timedFetch(`https://cdn.emulatorjs.org/stable/data/loader.js?probe=${Date.now()}`),
  },
  {
    id: 'analytics',
    name: 'Vercel Analytics',
    kicker: 'Measurement script',
    description: 'Delivery of the optional Vercel Web Analytics script. It only loads on this site after a visitor opts in.',
    endpoint: 'va.vercel-scripts.com',
    check: 'Script asset (script.js)',
    accent: '#8fb7ff',
    probe: () => timedFetch(`https://va.vercel-scripts.com/v1/script.js?probe=${Date.now()}`),
  },
  {
    id: 'server',
    name: 'Server Response',
    kicker: 'Edge delivery',
    description: 'A fresh request to the edge that serves AGgems and its static assets, measured from your browser.',
    endpoint: 'this site',
    check: 'Static asset (favicon.svg)',
    accent: '#f1c879',
    // Same-origin probes keep cookies, so this measures the same route a
    // visitor actually uses (including authenticated preview deployments).
    // BASE_URL matters on GitHub Pages, where the site lives under /AGgems/.
    probe: () =>
      timedFetch(
        `${import.meta.env.BASE_URL}favicon.svg?probe=${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        'same-origin',
      ),
  },
];

function createInitialState(): ServiceState[] {
  return SERVICE_DEFS.map((def) => ({
    id: def.id,
    name: def.name,
    kicker: def.kicker,
    description: def.description,
    endpoint: def.endpoint,
    check: def.check,
    accent: def.accent,
    status: 'checking',
    latency: null,
    samples: [],
    lastChecked: null,
    probeCount: 0,
    okCount: 0,
    probing: false,
  }));
}

/**
 * Live status monitor.
 *
 * Nothing here is simulated or back-filled: the graph only contains real
 * timings from the browser that is looking at the page. To make the graph feel
 * alive immediately, each service is probed eight times over the first second
 * (a short "warm-up burst"), then once every 15 seconds. "Probe all now" adds a
 * fresh sample for each service on demand.
 */
export function useStatusMonitor() {
  const [services, setServices] = useState<ServiceState[]>(createInitialState);
  const probeTimeouts = useRef<number[]>([]);

  const runProbe = useCallback(async (id: ServiceId) => {
    const def = SERVICE_DEFS.find((item) => item.id === id);
    if (!def) return;

    setServices((previous) =>
      previous.map((service) => (service.id === id ? { ...service, probing: true } : service)),
    );

    try {
      const ms = await def.probe();
      const at = Date.now();
      setServices((previous) =>
        previous.map((service) => {
          if (service.id !== id) return service;
          const sample: ServiceSample = { ms, ok: true, at };
          return {
            ...service,
            probing: false,
            status: 'operational',
            latency: ms,
            samples: [...service.samples, sample].slice(-HISTORY_SIZE),
            lastChecked: at,
            probeCount: service.probeCount + 1,
            okCount: service.okCount + 1,
            error: undefined,
          };
        }),
      );
    } catch (error) {
      const at = Date.now();
      const message = error instanceof Error ? error.message : 'Probe failed';
      setServices((previous) =>
        previous.map((service) => {
          if (service.id !== id) return service;
          const sample: ServiceSample = { ms: null, ok: false, at };
          return {
            ...service,
            probing: false,
            status: 'degraded',
            latency: null,
            samples: [...service.samples, sample].slice(-HISTORY_SIZE),
            lastChecked: at,
            probeCount: service.probeCount + 1,
            error: message,
          };
        }),
      );
    }
  }, []);

  // Warm-up burst + steady 15-second interval for each service.
  useEffect(() => {
    const timeouts: number[] = [];
    const intervals: number[] = [];

    SERVICE_DEFS.forEach((def, serviceIndex) => {
      for (let sampleIndex = 0; sampleIndex < INITIAL_BURST; sampleIndex += 1) {
        timeouts.push(
          window.setTimeout(
            () => void runProbe(def.id),
            180 + serviceIndex * 110 + sampleIndex * 120,
          ),
        );
      }
      intervals.push(window.setInterval(() => void runProbe(def.id), PROBE_INTERVAL_MS));
    });

    return () => {
      timeouts.forEach((id) => window.clearTimeout(id));
      intervals.forEach((id) => window.clearInterval(id));
    };
  }, [runProbe]);

  // Clear on-demand probe timers on unmount.
  useEffect(
    () => () => {
      probeTimeouts.current.forEach((id) => window.clearTimeout(id));
      probeTimeouts.current = [];
    },
    [],
  );

  const probeAll = useCallback(() => {
    SERVICE_DEFS.forEach((def, index) => {
      const timer = window.setTimeout(() => void runProbe(def.id), index * 130);
      probeTimeouts.current.push(timer);
      window.setTimeout(() => {
        probeTimeouts.current = probeTimeouts.current.filter((id) => id !== timer);
      }, 1000);
    });
  }, [runProbe]);

  const overall: ServiceStatus = services.some((service) => service.status === 'degraded')
    ? 'degraded'
    : services.every((service) => service.status === 'operational')
      ? 'operational'
      : 'checking';

  return { services, overall, probeAll };
}
