// Formats a US phone number as the customer types: 5551234567 -> (555) 123-4567,
// 15551234567 or +1 555 123 4567 -> +1 (555) 123-4567.
// No separator is added until the digit after it is typed, so backspace never gets stuck
// on a ")" or "-". Anything that is not a US number (another +country code, or more than
// 10 digits) is returned as typed, so international numbers can still be entered.
export function formatUsPhone(input) {
  const raw = String(input ?? '');
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+') && !trimmed.startsWith('+1')) return raw;

  let digits = trimmed.replace(/\D/g, '');
  let prefix = '';
  // US area codes never start with 1, so a leading 1 is always the country code.
  if (trimmed.startsWith('+1') || digits.startsWith('1')) {
    digits = digits.slice(1);
    prefix = '+1 ';
  }
  if (digits.length > 10) return raw;
  if (!digits) return prefix ? '+1' : raw;

  let out;
  if (digits.length <= 3) out = prefix ? `(${digits}` : digits;
  else if (digits.length <= 6) out = `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  else out = `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  return prefix + out;
}

// Where the caret belongs in the formatted value: just after the same number of digits
// that were before it in the raw value.
export function caretAfterDigits(formatted, digitCount) {
  if (digitCount <= 0) return formatted.startsWith('+') ? 1 : 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i += 1) {
    if (/\d/.test(formatted[i])) seen += 1;
    if (seen === digitCount) return i + 1;
  }
  return formatted.length;
}
