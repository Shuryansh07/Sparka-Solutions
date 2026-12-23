'use client';

import { useEffect } from 'react';
import { cn } from '@/lib/utils';

// Shared frame for the 404 and error pages: copy and actions on the left, a large status mark
// on the right (desktop only), and an optional row of next steps underneath.
export default function ErrorShell({ mark, kicker, title, intro, actions, children, documentTitle }) {
  useEffect(() => {
    if (!documentTitle) return undefined;
    const previous = document.title;
    document.title = `${documentTitle} | Sparka Solutions`;
    return () => {
      document.title = previous;
    };
  }, [documentTitle]);

  return (
    <section className="relative isolate overflow-hidden bg-night text-white">
      <div aria-hidden="true" className="bg-grid-night absolute inset-0 -z-10" />
      <div
        aria-hidden="true"
        className="absolute -top-40 right-[-10%] -z-10 size-[520px] rounded-full bg-primary/25 blur-[120px]"
      />

      <div className="container-page pt-12 pb-14 md:pt-20 md:pb-20">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
          <div className="animate-in fade-in slide-in-from-bottom-3 duration-500 motion-reduce:animate-none">
            <p className="mb-4 flex items-center gap-2 text-sm font-medium text-spark">
              {/* <span className="h-px w-6 bg-spark/70" aria-hidden="true" /> */}
              {kicker}
            </p>
            <h1 className="type-wide max-w-3xl text-[clamp(32px,5.4vw,60px)] leading-[1.04] font-extrabold">{title}</h1>
            {intro && (
              <div className="mt-5 max-w-2xl text-[clamp(16px,1.5vw,18px)] leading-relaxed text-white/70">{intro}</div>
            )}
            {actions && (
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap [&>*]:w-full sm:[&>*]:w-auto">
                {actions}
              </div>
            )}
          </div>

          {mark && (
            <div
              aria-hidden="true"
              className="relative hidden select-none items-center justify-center lg:flex"
            >
              <div className="absolute size-[340px] rounded-full border border-white/[0.06]" />
              <div className="absolute size-[250px] rounded-full border border-spark/15" />
              {mark}
            </div>
          )}
        </div>

        {children && <div className={cn('mt-12 border-t border-white/10 pt-10 md:mt-16')}>{children}</div>}
      </div>
    </section>
  );
}
