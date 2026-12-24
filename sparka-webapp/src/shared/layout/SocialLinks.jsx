import { cn } from '@/lib/utils';
import { SOCIAL_LINKS } from '../data/site';

// Outline brand marks in the same 24px, 2px-stroke style as the site's lucide icons
// (lucide no longer ships brand logos).
const ICONS = {
  linkedin: (
    <>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </>
  ),
  facebook: <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />,
  instagram: (
    <>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <path d="M17.5 6.5h.01" />
    </>
  ),
  youtube: (
    <>
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3z" />
    </>
  ),
};

function Icon({ name }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-[18px]"
    >
      {ICONS[name]}
    </svg>
  );
}

const base = 'grid size-10 place-items-center rounded-full border border-white/15 text-white/70 transition-colors';

export default function SocialLinks({ className }) {
  return (
    <ul className={cn('flex gap-2.5', className)} aria-label="Sparka on social media">
      {SOCIAL_LINKS.map(({ key, label, href }) => (
        <li key={key}>
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Sparka on ${label} (opens in a new tab)`}
              className={cn(base, 'no-underline hover:border-spark/60 hover:text-spark focus-visible:ring-2 focus-visible:ring-spark focus-visible:outline-none')}
            >
              <Icon name={key} />
            </a>
          ) : (
            // No profile yet: shown for the design, but not a dead link.
            <span className={cn(base, 'opacity-60')} title={`${label} (coming soon)`}>
              <Icon name={key} />
              <span className="sr-only">{label}, coming soon</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
