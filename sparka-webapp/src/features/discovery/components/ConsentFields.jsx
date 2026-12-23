'use client';

import { useId } from 'react';
import { Link } from '@/shared/router';
import { cn } from '@/lib/utils';
import { useDiscoveryStore } from '../store/discovery.store';

function Check({ checked, onChange, error, children, dark }) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-[14px] leading-snug">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 size-[18px] shrink-0 cursor-pointer rounded accent-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
        />
        <span className={dark ? 'text-white/80' : 'text-foreground'}>{children}</span>
      </label>
      {error && (
        <span id={`${id}-error`} className="pl-[30px] text-[13px] font-medium text-destructive">
          {error}
        </span>
      )}
    </div>
  );
}

// Consent to be contacted about this request is required to send. Marketing is a separate,
// optional opt-in: a request for a reply is never treated as permission for campaigns.
// If this wording changes, bump CONSENT_WORDING in sparka-webapp/src/server/modules/submissions/submission.service.js
// so each Lead records which text the customer agreed to.
export default function ConsentFields({ className, dark = false }) {
  const consent = useDiscoveryStore((s) => s.contact.consent);
  const marketingOptIn = useDiscoveryStore((s) => s.contact.marketingOptIn);
  const error = useDiscoveryStore((s) => s.fieldErrors.consent);
  const setContact = useDiscoveryStore((s) => s.setContact);

  return (
    <fieldset className={cn('grid gap-3', className)}>
      <legend className="sr-only">Contact permissions</legend>
      <Check checked={!!consent} onChange={(v) => setContact({ consent: v })} error={error} dark={dark}>
        Sparka may contact me about this request.{' '}
        <Link
          to="/privacy"
          className={cn('font-medium underline-offset-4 hover:underline', dark ? 'text-spark' : 'text-primary')}
        >
          Privacy
        </Link>
      </Check>
      <Check checked={!!marketingOptIn} onChange={(v) => setContact({ marketingOptIn: v })} dark={dark}>
        <span>
          Also send me occasional news and offers.{' '}
          <span className={dark ? 'text-white/50' : 'text-muted-foreground'}>Optional, unsubscribe any time.</span>
        </span>
      </Check>
    </fieldset>
  );
}
