import { ChevronDown, Compass, Headset, Menu, PenLine } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DropdownMenu } from 'radix-ui';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { DISCOVERY_PATHS, NAV_LINKS } from '../data/site';
import { useUiStore } from '../store/ui.store';
import Brand from './Brand';

function useScrolled(threshold = 12) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);
  return scrolled;
}

// True while the homepage masthead (the big logo) is on screen, so the header logo can stay hidden.
function useMastheadVisible() {
  const [visible, setVisible] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    const el = document.getElementById('masthead');
    if (!el || !('IntersectionObserver' in window)) {
      setVisible(false);
      return undefined;
    }
    // The header is 72px tall and sticky: the masthead counts as visible until it scrolls under it.
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: '-72px 0px 0px 0px',
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [pathname]);
  return visible;
}

const PATH_ICONS = { '/discovery/guide': Compass, '/discovery/describe': PenLine, '/discovery/talk': Headset };

// "Find your solution" reveals the three equal Discovery entry routes.
function FindSolutionMenu() {
  const itemClass =
    'flex items-start gap-3 rounded-lg px-3 py-2.5 text-white no-underline outline-none transition-colors data-[highlighted]:bg-white/10';
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button variant="spark" size="sm" className="hidden lg:inline-flex">
          Find your solution <ChevronDown />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={10}
          className="z-50 w-80 rounded-xl border border-white/10 bg-night/95 p-2 text-white shadow-[0_24px_60px_-20px_rgb(0_0_0/0.7)] backdrop-blur-2xl"
        >
          <DropdownMenu.Label className="px-3 pt-2 pb-1 text-xs font-medium text-white/50">
            Three ways to begin, all equally welcome
          </DropdownMenu.Label>
          {DISCOVERY_PATHS.map((p) => {
            const Icon = PATH_ICONS[p.to];
            return (
              <DropdownMenu.Item key={p.to} asChild>
                <Link to={p.to} className={itemClass}>
                  <Icon className="mt-0.5 size-5 shrink-0 text-spark" aria-hidden="true" />
                  <span className="grid">
                    <strong className="text-[15px] font-semibold">{p.label}</strong>
                    <span className="text-[13px] text-white/60">{p.text}</span>
                  </span>
                </Link>
              </DropdownMenu.Item>
            );
          })}
          <DropdownMenu.Separator className="my-1 h-px bg-white/10" />
          <DropdownMenu.Item asChild>
            <Link to="/discovery" className={cn(itemClass, 'py-2 text-[13px] text-white/70')}>
              Compare all three options
            </Link>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function DesktopNav() {
  const { pathname, hash } = useLocation();
  const [hovered, setHovered] = useState(null);

  const isActive = (to) => (to.includes('#') ? pathname === '/' && hash === to.slice(1) : pathname === to);
  const active = NAV_LINKS.find((l) => isActive(l.to))?.to;
  const highlight = hovered ?? active;
  const spring = { type: 'spring', stiffness: 380, damping: 30, mass: 0.8 };

  return (
    <nav aria-label="Primary" className="hidden items-center lg:flex" onMouseLeave={() => setHovered(null)}>
      <motion.ul
        className="relative flex items-center gap-1 p-1"
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } } }}
      >
        {NAV_LINKS.map((l) => {
          const Comp = l.to.includes('#') ? Link : NavLink;
          const on = isActive(l.to);
          return (
            <motion.li
              key={l.to}
              className="relative"
              variants={{
                hidden: { opacity: 0, y: -8, filter: 'blur(4px)' },
                show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
              }}
            >
              <AnimatePresence>
                {highlight === l.to && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-full border border-white/15 bg-linear-to-b from-white/[0.14] to-white/4 shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_6px_18px_-8px_rgb(0_0_0/0.5)] backdrop-blur-md"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
                    transition={spring}
                  />
                )}
              </AnimatePresence>
              <Comp
                to={l.to}
                {...(Comp === NavLink ? { end: true } : {})}
                onMouseEnter={() => setHovered(l.to)}
                onFocus={() => setHovered(l.to)}
                aria-current={on ? 'page' : undefined}
                className={cn(
                  'group relative z-10 block rounded-full px-4 py-1.5 text-center text-[13.5px] font-medium whitespace-nowrap no-underline transition-colors duration-200',
                  on || hovered === l.to ? 'text-white' : 'text-white/65'
                )}
              >
                <motion.span
                  className="inline-block"
                  animate={{ y: hovered === l.to ? -1 : 0 }}
                  transition={spring}
                >
                  {l.label}
                </motion.span>
                {on && (
                  <motion.span
                    layoutId="nav-active"
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0.5 mx-auto h-[3px] w-5 rounded-full bg-spark shadow-[0_0_10px_var(--spark)]"
                    transition={spring}
                  />
                )}
              </Comp>
            </motion.li>
          );
        })}
      </motion.ul>
    </nav>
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
  const scrolled = useScrolled();
  const mastheadVisible = useMastheadVisible();

  return (
    <header
      className={cn(
        'sticky top-0 z-40 isolate text-white backdrop-blur-2xl backdrop-saturate-[1.8] transition-[background-color,box-shadow] duration-500',
        // Inset top highlight + soft drop shadow give the pane its "glass edge".
        scrolled
          ? 'bg-night/65 shadow-[inset_0_1px_0_rgb(255_255_255/0.10),0_12px_40px_-16px_rgb(0_0_0/0.55)]'
          : 'bg-night/90 shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]'
      )}
    >
      {/* Frosted sheen: a light wash fading down, plus tinted glows refracting through the pane */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-white/[0.07] via-white/2 to-transparent"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden mask-[linear-gradient(to_bottom,black,transparent)]"
      >
        <span className="absolute -top-16 left-[12%] h-32 w-72 rounded-full bg-primary/25 blur-3xl" />
        <span className="absolute -top-20 right-[10%] h-32 w-64 rounded-full bg-spark/10 blur-3xl" />
      </span>
      {/* Hairline bottom edge that catches the light in the middle */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-white/25 to-transparent transition-opacity duration-500',
          scrolled ? 'opacity-100' : 'opacity-60'
        )}
      />
      <div className="container-page flex h-[72px] items-center justify-between gap-6">
        <Brand className={cn('transition-opacity duration-300', mastheadVisible && 'invisible opacity-0')} />
        <DesktopNav />
        <div className="flex items-center gap-2">
          <FindSolutionMenu />
          <LazyMobileNav />
        </div>
      </div>
    </header>
  );
}
