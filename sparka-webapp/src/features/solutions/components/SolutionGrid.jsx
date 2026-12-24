'use client';

import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from '@/shared/router';
import { RevealGroup } from '@/shared/components/Reveal';
import { MORE_CATEGORIES, MUCH_MORE, SOLUTION_CATEGORIES } from '../solutions.data';
import SolutionCard from './SolutionCard';

// "And Much More" opens two more rows of categories, placed before it so it stays last.
// Once open, it points to "Tell us what you need" and can close the extra rows again.
export default function SolutionGrid({ detailed = false }) {
  const [open, setOpen] = useState(false);
  const firstExtraRef = useRef(null);

  const toggle = () => {
    setOpen((o) => !o);
    // Opening moves focus into the first new card, so keyboard and screen reader users land on what appeared.
    if (!open) requestAnimationFrame(() => firstExtraRef.current?.focus());
  };

  return (
    <RevealGroup stagger={0.05} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {SOLUTION_CATEGORIES.map((c) => (
        <SolutionCard key={c.title} {...c} detailed={detailed} />
      ))}

      {open &&
        MORE_CATEGORIES.map((c, i) => (
          <SolutionCard
            key={c.title}
            {...c}
            detailed={detailed}
            initial="hidden"
            animate="show"
          >
            {i === 0 && <span ref={firstExtraRef} tabIndex={-1} className="sr-only">More categories</span>}
          </SolutionCard>
        ))}

      <SolutionCard
        icon={MUCH_MORE.icon}
        title={MUCH_MORE.title}
        text={open ? MUCH_MORE.openedText : MUCH_MORE.text}
        examples={MUCH_MORE.examples}
        highlight
        detailed={detailed}
      >
        <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-6 text-[15px] font-semibold">
          {open && (
            <Link to="/discovery/describe" className="group/link inline-flex items-center gap-1.5 text-spark no-underline">
              Tell us what you need
              <ArrowRight className="size-4 transition-transform group-hover/link:translate-x-1" aria-hidden="true" />
            </Link>
          )}
          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            className={
              open
                ? 'inline-flex items-center gap-1.5 text-white/70 hover:text-white focus-visible:ring-2 focus-visible:ring-spark focus-visible:outline-none'
                : 'inline-flex items-center gap-1.5 rounded-full bg-spark px-4 py-2 text-night transition-colors hover:bg-[#f3d58e] focus-visible:ring-[3px] focus-visible:ring-spark/50 focus-visible:outline-none'
            }
          >
            {open ? 'Show fewer' : 'See more categories'}
            {open ? <ChevronUp className="size-4" aria-hidden="true" /> : <ChevronDown className="size-4" aria-hidden="true" />}
          </button>
        </div>
      </SolutionCard>
    </RevealGroup>
  );
}
