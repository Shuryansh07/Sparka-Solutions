// Sorts an error caught by the router into what the visitor should see.
//   'not-found'   – the URL matches no page (or a loader threw a 404).
//   'stale-build' – a page's code could not be downloaded. This happens when the site was
//                   redeployed (or the dev server restarted) while the tab was open: the old
//                   file names no longer exist. A fresh page load fixes it.
//   'unknown'     – anything else.
const STALE_BUILD_PATTERNS = [
  /failed to fetch dynamically imported module/i, // Chrome, Edge
  /error loading dynamically imported module/i, // Firefox
  /importing a module script failed/i, // Safari
  /unable to preload css/i, // Vite CSS preload
  /chunkloaderror|loading chunk [\w-]+ failed/i, // older bundlers
];

export function classifyRouteError(error) {
  if (error && typeof error === 'object' && error.status === 404) return 'not-found';
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? '');
  if (STALE_BUILD_PATTERNS.some((p) => p.test(message))) return 'stale-build';
  return 'unknown';
}

// Reload at most once per page within this window, so a page that really is broken
// shows the error screen instead of reloading forever.
export const RELOAD_WINDOW_MS = 10_000;
const KEY = 'sparka:stale-build-reload';

export function shouldAutoReload(storage, path, now = Date.now()) {
  try {
    const last = JSON.parse(storage.getItem(KEY) || 'null');
    if (last && last.path === path && now - last.at < RELOAD_WINDOW_MS) return false;
    storage.setItem(KEY, JSON.stringify({ path, at: now }));
    return true;
  } catch {
    return false; // Storage blocked (private mode etc.): let the visitor reload by hand.
  }
}
