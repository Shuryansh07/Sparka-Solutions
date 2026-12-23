'use client';

// The footer is pre-rendered at build time; the year is filled in by the browser so it never
// goes stale between deploys.
export default function CurrentYear() {
  return <span suppressHydrationWarning>{new Date().getFullYear()}</span>;
}
