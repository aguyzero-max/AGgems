import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/manrope';
import '@fontsource-variable/outfit';
import './index.css';
import App from './App';

// Vite's BASE_URL is "/" on Vercel and "/AGgems/" on GitHub Pages project
// sites. React Router needs the prefix without its trailing slash ("/" stays
// "/" so root deployments keep working unchanged).
const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={routerBasename}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

// PWA + cross-origin isolation on static hosts.
//
// The service worker (public/sw.js) caches the shell and adds COOP/COEP
// headers to responses. Vercel and local preview already send those headers,
// so nothing else is needed there. GitHub Pages cannot send custom headers:
// the first visit is therefore not isolated until the worker claims the page.
// At that point we reload once (guarded by sessionStorage so no loop is
// possible) and every later response comes from the worker with the headers,
// which enables SharedArrayBuffer for the PSP core inside the player iframe.
// Registration and this reload happen only in production builds.
const ISOLATION_RELOAD_FLAG = 'aggems.isolation.reload.v1';

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    const reloadForIsolation = () => {
      if (window.crossOriginIsolated) {
        try {
          window.sessionStorage.removeItem(ISOLATION_RELOAD_FLAG);
        } catch {
          // Storage is optional here.
        }
        return;
      }
      let alreadyReloaded = false;
      try {
        alreadyReloaded = window.sessionStorage.getItem(ISOLATION_RELOAD_FLAG) === '1';
        if (!alreadyReloaded) window.sessionStorage.setItem(ISOLATION_RELOAD_FLAG, '1');
      } catch {
        // If sessionStorage is blocked, do not risk a reload loop.
        alreadyReloaded = true;
      }
      if (!alreadyReloaded) window.location.reload();
    };

    void navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .then(() => {
        // clients.claim() in the worker usually fires controllerchange after
        // this point; checking controller too covers the case where it has
        // already claimed the page before this callback runs.
        navigator.serviceWorker.addEventListener('controllerchange', reloadForIsolation, { once: true });
        if (navigator.serviceWorker.controller) reloadForIsolation();
      })
      .catch(() => {
        // A failed registration is non-fatal; the site still works online
        // (without PSP threads on hosts that cannot send the headers).
      });
  });
}
