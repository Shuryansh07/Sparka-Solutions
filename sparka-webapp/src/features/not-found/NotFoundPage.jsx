'use client';

import { ArrowLeft, ArrowRight, Compass, Headset, Home, LayoutGrid, PenLine } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useCanGoBack, useLocation, useNavigate } from '@/shared/router';
import { Button } from '@/components/ui/button';
import { DISCOVERY_PATHS } from '@/shared/data/site';
import ErrorShell from './ErrorShell';

const ICONS = { '/discovery/guide': Compass, '/discovery/describe': PenLine, '/discovery/talk': Headset };

// Where a lost visitor most likely wanted to go: the three Discovery routes, then the catalog.
const NEXT_STEPS = [
  ...DISCOVERY_PATHS.map((p) => ({ ...p, icon: ICONS[p.to] })),
  { to: '/solutions', label: 'Browse Solutions', text: 'See the product categories we source', icon: LayoutGrid },
];

// Long or odd URLs are shortened so they never break the layout on a phone.
const shortPath = (path) => (path.length > 48 ? `${path.slice(0, 45)}…` : path);

export default function NotFoundPage() {
  const { pathname } = useLocation();
  // The 404 page is pre-rendered once for every missing URL, so the path is filled in after mount.
  const [shownPath, setShownPath] = useState('');
  useEffect(() => setShownPath(pathname), [pathname]);
  const navigate = useNavigate();
  // Only offer "Go back" when there is a page in this tab to go back to.
  const canGoBack = useCanGoBack();

  return (
    <ErrorShell
      documentTitle="Page not found"
      kicker="Error 404"
      title="We couldn’t find that page."
      intro={
        <>
          <p>
            <code className="rounded-md bg-white/[0.08] px-2 py-0.5 font-mono text-[0.85em] break-all text-white/85">
              {shortPath(shownPath)}
            </code>{' '}
            may have moved, or the link may be mistyped.
          </p>
          <p className="mt-2">Pick one of the options below and we’ll get you where you need to be.</p>
        </>
      }
      actions={
        <>
          <Button asChild variant="spark" size="lg">
            <Link to="/">
              <Home /> Go to homepage
            </Link>
          </Button>
          {canGoBack && (
            <Button type="button" variant="outline-light" size="lg" onClick={() => navigate(-1)}>
              <ArrowLeft /> Go back
            </Button>
          )}
        </>
      }
      mark={
        <span className="font-display text-[150px] leading-none font-extrabold tracking-tight text-transparent [-webkit-text-stroke:2px_var(--spark)] [text-shadow:0_0_60px_rgb(200_167_106/0.25)]">
          404
        </span>
      }
    >
      <h2 className="font-display text-lg font-semibold text-white">Looking for a fleet solution?</h2>
      <p className="mt-1 text-sm text-white/60">Start here. Every route reaches a real person at Sparka.</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {NEXT_STEPS.map(({ to, label, text, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="group flex h-full items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-white no-underline transition-colors duration-200 hover:border-spark/50 hover:bg-white/[0.06] focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/20 text-spark">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-[15px] font-semibold">
                  {label}
                  <ArrowRight
                    className="size-4 opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </span>
                <span className="mt-0.5 block text-[13.5px] leading-snug text-white/60">{text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </ErrorShell>
  );
}
