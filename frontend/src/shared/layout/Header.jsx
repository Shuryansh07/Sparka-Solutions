import { ArrowRight, ChevronDown, Menu } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { DISCOVERY_PATHS, NAV_LINKS } from '../data/site';
import { useUiStore } from '../store/ui.store';
import Brand from './Brand';

// True while the homepage masthead (big logo) is on screen, so the header logo can stay hidden.
function useMastheadVisible() {
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = document.getElementById('masthead');
    if (!el) {
      setVisible(false);
      return undefined;
    }
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [pathname]);
  return visible;
}

// V7 navigation: plain links, gold underline on hover and for the current page.
function DesktopNav() {
  const { pathname, hash } = useLocation();
  const isActive = (to) => (to.includes('#') ? pathname === '/' && hash === to.slice(1) : pathname === to);

  return (
    <nav aria-label="Primary" className="hidden items-center gap-9 lg:flex">
      {NAV_LINKS.map((l) => {
        const Comp = l.to.includes('#') ? Link : NavLink;
        const on = isActive(l.to);
        return (
          <Comp
            key={l.to}
            to={l.to}
            {...(Comp === NavLink ? { end: true } : {})}
            aria-current={on ? 'page' : undefined}
            className={cn(
              'relative py-2 text-sm text-[#e3eded] no-underline transition-colors hover:text-white',
              "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-spark after:transition-transform after:duration-200 after:content-[''] hover:after:scale-x-100",
              on && 'text-white after:scale-x-100'
            )}
          >
            {l.label}
          </Comp>
        );
      })}
    </nav>
  );
}

// "Find Your Solution" reveals the three equal Discovery entry routes.
function FindYourSolution() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const menuId = useId();
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className="relative hidden lg:block"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <Button
        ref={buttonRef}
        type="button"
        size="sm"
        className="h-10 rounded-[5px] px-5 font-bold"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
      >
        Find Your Solution
        <ChevronDown className={cn('transition-transform duration-200', open && 'rotate-180')} />
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute top-full right-0 z-50 mt-2.5 w-80 rounded-2xl border border-white/10 bg-night/95 p-2 text-white shadow-[0_24px_60px_-20px_rgb(0_0_0/0.7)] backdrop-blur-2xl"
          >
            <p className="px-3 pt-2 pb-1 text-xs font-medium text-white/50">Three ways to begin, all equally welcome</p>
            <ul className="grid">
              {DISCOVERY_PATHS.map((p) => (
                <li key={p.to}>
                  <Link
                    to={p.to}
                    onClick={() => setOpen(false)}
                    className="group/item flex items-center gap-3 rounded-xl px-3 py-2.5 text-white no-underline outline-none transition-colors hover:bg-white/10 focus-visible:bg-white/10"
                  >
                    <span className="grid flex-1">
                      <strong className="text-[15px] font-semibold">{p.label}</strong>
                      <small className="text-[13px] text-white/55">{p.text}</small>
                    </span>
                    <ArrowRight className="size-4 text-spark transition-transform group-hover/item:translate-x-1 group-focus-visible/item:translate-x-1" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="my-1.5 h-px bg-white/10" />
            <Link
              to="/discovery"
              onClick={() => setOpen(false)}
              className="block rounded-xl px-3 py-2 text-[13px] text-white/65 no-underline outline-none hover:bg-white/10 hover:text-white focus-visible:bg-white/10 focus-visible:text-white"
            >
              Not sure? Compare all three
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// The drawer (Radix dialog) loads on demand; until then an identical button opens it.
const MobileNav = lazy(() => import('./MobileNav'));

function MenuButton() {
  const setMenuOpen = useUiStore((s) => s.setMenuOpen);
  return (
    <Button variant="outline-light" size="icon" className="lg:hidden" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
      <Menu className="size-5" />
    </Button>
  );
}

function LazyMobileNav() {
  const menuOpen = useUiStore((s) => s.menuOpen);
  const [load, setLoad] = useState(false);
  useEffect(() => {
    if (menuOpen) setLoad(true);
  }, [menuOpen]);
  if (!load) return <MenuButton />;
  return (
    <Suspense fallback={<MenuButton />}>
      <MobileNav />
    </Suspense>
  );
}

export default function Header() {
  const mastheadVisible = useMastheadVisible();

  return (
    <header className="sticky top-0 z-40 border-b border-[#375156] bg-night text-white">
      <div className="container-page flex h-[68px] items-center justify-between gap-6">
        <Brand
          className={cn(
            'transition-opacity duration-300',
            mastheadVisible && 'invisible opacity-0'
          )}
        />
        <DesktopNav />
        <div className="flex items-center gap-2">
          <FindYourSolution />
          {/* Phones and tablets: the menu drawer lists all three routes; this goes to the Discovery hub. */}
          <Button asChild size="sm" className="h-10 rounded-[5px] px-3.5 font-bold lg:hidden">
            <Link to="/discovery">Find Your Solution</Link>
          </Button>
          <LazyMobileNav />
        </div>
      </div>
    </header>
  );
}
