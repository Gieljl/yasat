// This optional code is used to register a service worker.
// register() is not called by default.

// This lets the app load faster on subsequent visits in production, and gives
// it offline capabilities. However, it also means that developers (and users)
// will only see deployed updates on subsequent visits to a page, after all the
// existing tabs open on the page have been closed, since previously cached
// resources are updated in the background.

// To learn more about the benefits of this model and instructions on how to
// opt-in, read https://cra.link/PWA

const isLocalhost = Boolean(
  window.location.hostname === 'localhost' ||
    // [::1] is the IPv6 localhost address.
    window.location.hostname === '[::1]' ||
    // 127.0.0.0/8 are considered localhost for IPv4.
    window.location.hostname.match(/^127(?:\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)){3}$/)
);

type Config = {
  /** A new version is ready. May be called again for the same version. */
  onUpdate?: (registration: ServiceWorkerRegistration) => void;
};

/** How often an open, visible app asks the server for a new version. */
export const UPDATE_CHECK_INTERVAL = 5 * 60 * 1000;

/** Reload anyway if the new service worker has not taken over by then. */
export const ACTIVATE_TIMEOUT = 4000;

/** Registers the service worker; returns a function that stops the update checks. */
export function register(config: Config = {}): () => void {
  let stopped = false;
  let stopWatching: (() => void) | undefined;

  if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
    const publicUrl = new URL(process.env.PUBLIC_URL, window.location.href);
    if (publicUrl.origin !== window.location.origin) {
      // Our service worker won't work if PUBLIC_URL is on a different origin
      // from what our page is served on. This might happen if a CDN is used to
      // serve assets; see https://github.com/facebook/create-react-app/issues/2374
      return () => {};
    }

    const registerValidSW = (swUrl: string) =>
      navigator.serviceWorker
        .register(swUrl)
        .then((registration) => {
          if (!stopped) stopWatching = watchForUpdates(registration, config);
        })
        .catch((error) => {
          console.error('Error during service worker registration:', error);
        });

    const start = () => {
      if (stopped) return;
      const swUrl = `${process.env.PUBLIC_URL}/service-worker.js`;
      if (isLocalhost) {
        // Check that the service worker on localhost is really this app's.
        checkValidServiceWorker(swUrl, registerValidSW);
      } else {
        registerValidSW(swUrl);
      }
    };

    // register() runs from a React effect, which can be after the page's
    // load event (the app is loaded as a module script), so don't wait for
    // an event that has already fired.
    if (document.readyState === 'complete') {
      start();
    } else {
      window.addEventListener('load', start, { once: true });
    }
  }

  return () => {
    stopped = true;
    stopWatching?.();
  };
}

/**
 * Reports every new version, however it arrives: already waiting since an
 * earlier visit, still installing, found by a later check, or activated from
 * another tab. Browsers only look for a new service worker on navigation, and
 * an installed app that is resumed from the background does not navigate, so
 * this also checks whenever the app comes back into view and on a timer.
 */
export function watchForUpdates(
  registration: ServiceWorkerRegistration,
  { onUpdate }: Config
): () => void {
  const reportWaiting = () => {
    // Without an active worker this is the first install, not an update.
    if (registration.waiting && registration.active) onUpdate?.(registration);
  };

  const followInstalling = () => {
    const worker = registration.installing;
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed') reportWaiting();
    });
  };

  const check = () => {
    if (document.visibilityState !== 'visible') return;
    reportWaiting();
    // Fails when offline; the next check tries again.
    registration.update().catch(() => {});
  };

  // Another tab activated the new version: this page still runs the old one.
  let hadController = Boolean(navigator.serviceWorker.controller);
  const onControllerChange = () => {
    if (hadController) onUpdate?.(registration);
    hadController = true;
  };

  registration.addEventListener('updatefound', followInstalling);
  navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
  document.addEventListener('visibilitychange', check);
  window.addEventListener('pageshow', check);
  window.addEventListener('online', check);
  const timer = window.setInterval(check, UPDATE_CHECK_INTERVAL);

  followInstalling();
  check();

  return () => {
    registration.removeEventListener('updatefound', followInstalling);
    navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    document.removeEventListener('visibilitychange', check);
    window.removeEventListener('pageshow', check);
    window.removeEventListener('online', check);
    window.clearInterval(timer);
  };
}

/**
 * Switches to the new version. The reload waits until the new service worker
 * is in control: reloading earlier would load the old version again.
 */
export function applyUpdate(
  registration: ServiceWorkerRegistration,
  reload: () => void = () => window.location.reload()
) {
  const waiting = registration.waiting;
  if (!waiting) {
    // Already activated, from another tab.
    reload();
    return;
  }
  let reloaded = false;
  const reloadOnce = () => {
    if (reloaded) return;
    reloaded = true;
    reload();
  };
  navigator.serviceWorker.addEventListener('controllerchange', reloadOnce, { once: true });
  window.setTimeout(reloadOnce, ACTIVATE_TIMEOUT);
  waiting.postMessage({ type: 'SKIP_WAITING' });
}

function checkValidServiceWorker(swUrl: string, onValid: (swUrl: string) => void) {
  // Check if the service worker can be found. If it can't reload the page.
  fetch(swUrl, {
    headers: { 'Service-Worker': 'script' },
  })
    .then((response) => {
      // Ensure service worker exists, and that we really are getting a JS file.
      const contentType = response.headers.get('content-type');
      if (
        response.status === 404 ||
        (contentType != null && contentType.indexOf('javascript') === -1)
      ) {
        // No service worker found. Probably a different app. Reload the page.
        navigator.serviceWorker.ready.then((registration) => {
          registration.unregister().then(() => {
            window.location.reload();
          });
        });
      } else {
        // Service worker found. Proceed as normal.
        onValid(swUrl);
      }
    })
    .catch(() => {
      console.log('No internet connection found. App is running in offline mode.');
    });
}

export function unregister() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then((registration) => {
        registration.unregister();
      })
      .catch((error) => {
        console.error(error.message);
      });
  }
}
