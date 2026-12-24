'use client';

import Field from '@/shared/components/Field';
import LocationPicker from '@/shared/components/LocationPicker';
import { caretAfterDigits, formatUsPhone } from '@/shared/lib/phone';
import { useDiscoveryStore } from '../store/discovery.store';
import ConsentFields from './ConsentFields';

export default function ContactFields({ showLocation = true, showBestTime = false }) {
  const contact = useDiscoveryStore((s) => s.contact);
  const errors = useDiscoveryStore((s) => s.fieldErrors);
  const setContact = useDiscoveryStore((s) => s.setContact);
  const bind = (key) => ({ value: contact[key] || '', onChange: (e) => setContact({ [key]: e.target.value }) });

  // Shows US numbers as (555) 123-4567 while typing, keeping the caret after the same digit.
  const onPhoneChange = (e) => {
    const input = e.target;
    const digitsBeforeCaret = input.value.slice(0, input.selectionStart ?? input.value.length).replace(/\D/g, '').length;
    const phone = formatUsPhone(input.value);
    setContact({ phone });
    requestAnimationFrame(() => {
      if (document.activeElement !== input) return;
      const pos = caretAfterDigits(phone, digitsBeforeCaret);
      input.setSelectionRange(pos, pos);
    });
  };

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Your name" autoComplete="name" error={errors.name} {...bind('name')} />
      <Field label="Company" optional autoComplete="organization" {...bind('company')} />
      <Field label="Email" type="email" autoComplete="email" inputMode="email" error={errors.email} {...bind('email')} />
      <Field
        label="Phone"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        error={errors.phone}
        placeholder="(555) 123-4567"
        hint="Email or phone, whichever you prefer."
        value={contact.phone || ''}
        onChange={onPhoneChange}
      />
      {showLocation && (
        <LocationPicker
          label="Where are you based?"
          optional
          className="sm:col-span-2"
          value={contact.location || ''}
          onChange={(location) => setContact({ location })}
        />
      )}
      {showBestTime && (
        <Field
          label="Best time to reach you"
          optional
          className="sm:col-span-2"
          placeholder="e.g. Weekday mornings, Central time"
          {...bind('bestTime')}
        />
      )}
      <ConsentFields className="sm:col-span-2" />
    </div>
  );
}
