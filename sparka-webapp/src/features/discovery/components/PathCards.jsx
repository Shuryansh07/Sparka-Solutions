'use client';

import { ArrowRight, Clock, Compass, Headset, PenLine } from 'lucide-react';
import { motion, useMotionTemplate, useMotionValue } from 'motion/react';
import { useState } from 'react';
import { Link } from '@/shared/router';
import { cn } from '@/lib/utils';
import { RevealGroup, revealItem } from '@/shared/components/Reveal';
import { ROUTES } from '../lib/flow';

const PATHS = [
  {
    key: 'guide',
    icon: Compass,
    meta: 'Quick questions, about 2–4 minutes',
    text: 'Answer a few quick questions. Skip anything you’re not sure about.',
    cta: 'Start guided Discovery',
  },
  {
    key: 'describe',
    icon: PenLine,
    meta: 'Your words, no questionnaire',
    text: 'Describe what you need in your own words. We’ll organize it for you.',
    cta: 'Describe your needs',
  },
  {
    key: 'talk',
    icon: Headset,
    meta: 'Phone or video, no forms first',
    text: 'Prefer a conversation? Request a call or video chat with a Sparka representative.',
    cta: 'Talk to a person',
  },
];

const MotionLink = motion.create(Link);

function PathCard({ path, dark, onActivate }) {
  const { key, icon: Icon, meta, text, cta } = path;
  const x = useMotionValue(-400);
  const y = useMotionValue(-400);
  const glow = useMotionTemplate`radial-gradient(360px circle at ${x}px ${y}px, ${
    dark ? 'rgb(232 184 74 / 0.16)' : 'rgb(15 124 129 / 0.10)'
  }, transparent 70%)`;

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
  };

  return (
    <MotionLink
      to={ROUTES[key].path}
      variants={revealItem}
      onMouseMove={onMove}
      onMouseEnter={onActivate}
      onFocus={onActivate}
      onMouseLeave={() => {
        x.set(-400);
        y.set(-400);
      }}
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
      className={cn(
        'group relative isolate flex flex-col overflow-hidden rounded-2xl border p-6 no-underline outline-none transition-[background-color,color,border-color,box-shadow] duration-500 focus-visible:ring-[3px] focus-visible:ring-ring/50 lg:p-8',
        dark
          ? 'border-white/10 bg-night text-white shadow-[0_24px_60px_-28px_rgb(7_27_32/0.8)]'
          : 'bg-background text-foreground shadow-[0_1px_2px_rgb(7_27_32/0.04)]'
      )}
    >
      <motion.span aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: glow }} />
      <span
        aria-hidden="true"
        className={cn('bg-grid-night absolute inset-0 -z-20 transition-opacity duration-500', dark ? 'opacity-60' : 'opacity-0')}
      />

      <span
        aria-hidden="true"
        className={cn(
          'grid size-12 place-items-center rounded-xl transition-[transform,background-color,color] duration-300 group-hover:-rotate-6',
          dark ? 'bg-spark text-night' : 'bg-accent text-primary'
        )}
      >
        <Icon className="size-[22px]" />
      </span>

      <span
        className={cn(
          'mt-6 flex items-center gap-1.5 text-[13px] transition-colors duration-500',
          dark ? 'text-white/55' : 'text-muted-foreground'
        )}
      >
        <Clock className="size-3.5" aria-hidden="true" />
        {meta}
      </span>
      <h3 className="mt-2 text-xl font-bold lg:text-2xl">
        {ROUTES[key].label}
      </h3>
      <p
        className={cn(
          'mt-3 text-base leading-relaxed font-medium transition-colors duration-500 lg:text-[17px]',
          dark ? 'text-white/75' : 'text-muted-foreground'
        )}
      >
        {text}
      </p>

      <span
        className={cn(
          'mt-auto flex items-center gap-2 pt-6 text-[15px] font-semibold transition-colors duration-500 lg:pt-8',
          dark ? 'text-spark' : 'text-primary'
        )}
      >
        {cta}
        <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:translate-x-1.5" />
      </span>
    </MotionLink>
  );
}

// The three journeys look the same at rest, so none reads as the recommended one. Only the
// card being hovered or focused turns dark. Side by side from tablets up, so all three
// are on screen together.
export default function PathCards() {
  const [active, setActive] = useState(null);
  return (
    <RevealGroup
      className="grid auto-rows-fr gap-4 md:grid-cols-3 md:gap-5"
      onMouseLeave={() => setActive(null)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setActive(null);
      }}
    >
      {PATHS.map((p) => (
        <PathCard key={p.key} path={p} dark={active === p.key} onActivate={() => setActive(p.key)} />
      ))}
    </RevealGroup>
  );
}
