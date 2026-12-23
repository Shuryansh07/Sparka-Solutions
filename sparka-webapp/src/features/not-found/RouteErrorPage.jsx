'use client';

import { useEffect } from 'react';
import { Headset, Home, RefreshCw, TriangleAlert } from 'lucide-react';
import { Link, useLocation } from '@/shared/router';
import { Button } from '@/components/ui/button';
import ErrorShell from './ErrorShell';
import NotFoundPage from './NotFoundPage';
import { classifyRouteError, shouldAutoReload } from './route-error';

// Shown by Next (app/error.js, app/global-error.js) instead of its developer screen when a page fails.
// Imported statically (never lazy-loaded) so it still works when page code can't be downloaded.
export default function RouteErrorPage({ error }) {
  const { pathname } = useLocation();
  const kind = classifyRouteError(error);

  useEffect(() => {
    if (kind !== 'unknown') return;
    console.error(error); // Keep the real error visible in the console and error tracking.
  }, [kind, error]);

  useEffect(() => {
    // A new version of the site is out: a fresh load picks up the new files.
    if (kind === 'stale-build' && shouldAutoReload(window.sessionStorage, pathname)) window.location.reload();
  }, [kind, pathname]);

  if (kind === 'not-found') return <NotFoundPage />;

  const stale = kind === 'stale-build';
  const MarkIcon = stale ? RefreshCw : TriangleAlert;
  return (
    <ErrorShell
      documentTitle={stale ? 'Update available' : 'Something went wrong'}
      kicker={stale ? 'Update available' : 'Something went wrong'}
      title={stale ? 'This page needs a quick refresh.' : 'We couldn’t load this page.'}
      intro={
        <p>
          {stale
            ? 'The site was updated while you had it open. Reload to get the latest version.'
            : 'Please try again. If it keeps happening, talk to us and we’ll help you directly.'}
        </p>
      }
      actions={
        <>
          <Button type="button" variant="spark" size="lg" onClick={() => window.location.reload()}>
            <RefreshCw /> Reload page
          </Button>
          {!stale && (
            <Button asChild variant="outline-light" size="lg">
              <Link to="/discovery/talk" reloadDocument>
                <Headset /> Talk to a person
              </Link>
            </Button>
          )}
          <Button asChild variant="outline-light" size="lg">
            <Link to="/" reloadDocument>
              <Home /> Go to homepage
            </Link>
          </Button>
        </>
      }
      mark={<MarkIcon className="size-28 text-spark/80" strokeWidth={1.25} />}
    >
      {process.env.NODE_ENV !== 'production' && error && (
        <pre className="max-h-72 overflow-auto rounded-lg bg-black/40 p-4 text-xs leading-relaxed text-white/70">
          {error instanceof Error ? error.stack || error.message : JSON.stringify(error, null, 2)}
        </pre>
      )}
    </ErrorShell>
  );
}
