'use client';

// React Router's API (only the parts this site uses), built on Next's App Router, so feature
// components kept their code when the site moved to Next.js.
import NextLink from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { forwardRef, useEffect, useState, useSyncExternalStore } from 'react';
import { isActivePath } from './paths';

export { isActivePath, splitTo } from './paths';

// Next doesn't expose the URL hash, and its pushState doesn't fire `hashchange`, so links
// announce navigations themselves.
const NAV_EVENT = 'sparka:navigate';
// In-app navigations this tab has made: React Router kept this as history.state.idx.
let inAppNavigations = 0;
// Next applies the URL change a little after the click (inside a transition), so keep checking
// for a few frames until the address bar shows the target, then tell subscribers.
const announce = (to) => {
  inAppNavigations += 1;
  const before = window.location.href;
  const target = typeof to === 'string' ? new URL(to, window.location.href).href : null;
  let frames = 0;
  const check = () => {
    const now = window.location.href;
    if ((target ? now === target : now !== before) || ++frames > 30) window.dispatchEvent(new Event(NAV_EVENT));
    else requestAnimationFrame(check);
  };
  requestAnimationFrame(check);
};

function subscribeHash(onChange) {
  window.addEventListener('hashchange', onChange);
  window.addEventListener('popstate', onChange);
  window.addEventListener(NAV_EVENT, onChange);
  return () => {
    window.removeEventListener('hashchange', onChange);
    window.removeEventListener('popstate', onChange);
    window.removeEventListener(NAV_EVENT, onChange);
  };
}

export function useLocation() {
  const pathname = usePathname();
  // Read from window (not useSearchParams) so pages can still be pre-rendered as static HTML.
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => '');
  const search = useSyncExternalStore(subscribeHash, () => window.location.search, () => '');
  return { pathname, hash, search };
}

export function useNavigate() {
  const router = useRouter();
  return (to, { replace = false } = {}) => {
    if (typeof to === 'number') return router.back();
    replace ? router.replace(to) : router.push(to);
    announce(to);
  };
}

export const Link = forwardRef(function Link({ to, reloadDocument, onClick, ...props }, ref) {
  if (reloadDocument) return <a ref={ref} href={to} onClick={onClick} {...props} />;
  return (
    <NextLink
      ref={ref}
      href={to}
      onClick={(e) => {
        onClick?.(e);
        announce(to);
      }}
      {...props}
    />
  );
});

export const NavLink = forwardRef(function NavLink({ to, end, className, children, ...props }, ref) {
  const pathname = usePathname();
  const isActive = isActivePath(pathname, to, end);
  const cls = typeof className === 'function' ? className({ isActive }) : className;
  return (
    <Link ref={ref} to={to} className={cls} aria-current={isActive ? 'page' : undefined} {...props}>
      {typeof children === 'function' ? children({ isActive }) : children}
    </Link>
  );
});

export function Navigate({ to, replace = false }) {
  const navigate = useNavigate();
  useEffect(() => {
    navigate(to, { replace });
  }, [to]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

// True when there is a page of this site to go back to (read after mount, so SSR matches).
export function useCanGoBack() {
  const [can, setCan] = useState(false);
  useEffect(() => setCan(inAppNavigations > 0), []);
  return can;
}
