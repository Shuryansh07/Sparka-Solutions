import assert from 'node:assert/strict';
import { test } from 'node:test';
import { caretAfterDigits, formatUsPhone } from './phone.js';

test('formatUsPhone builds (555) 123-4567 digit by digit', () => {
  const steps = ['5', '55', '555', '(555) 1', '(555) 12', '(555) 123', '(555) 123-4', '(555) 123-45', '(555) 123-456', '(555) 123-4567'];
  let typed = '';
  [...'5551234567'].forEach((digit, i) => {
    typed = formatUsPhone(typed + digit);
    assert.equal(typed, steps[i]);
  });
});

test('formatUsPhone accepts pasted numbers in any US layout', () => {
  assert.equal(formatUsPhone('555.123.4567'), '(555) 123-4567');
  assert.equal(formatUsPhone('555-123-4567'), '(555) 123-4567');
  assert.equal(formatUsPhone('15551234567'), '+1 (555) 123-4567');
  assert.equal(formatUsPhone('+1 555 123 4567'), '+1 (555) 123-4567');
  assert.equal(formatUsPhone('+1'), '+1');
  assert.equal(formatUsPhone('+15'), '+1 (5');
  assert.equal(formatUsPhone('1'), '+1');
  assert.equal(formatUsPhone('1555'), '+1 (555');
  assert.equal(formatUsPhone('15551'), '+1 (555) 1');
});

test('formatUsPhone leaves international and over-long numbers as typed', () => {
  assert.equal(formatUsPhone('+44 20 7946 0958'), '+44 20 7946 0958');
  assert.equal(formatUsPhone('555123456789'), '555123456789');
  assert.equal(formatUsPhone(''), '');
  assert.equal(formatUsPhone('   '), '');
});

test('formatUsPhone never adds a trailing separator, so backspace works', () => {
  // Deleting the 4th digit of "(555) 1" leaves "(555) " which must collapse back to digits.
  assert.equal(formatUsPhone('(555) '), '555');
  assert.equal(formatUsPhone('(555) 123-'), '(555) 123');
});

test('formatted values still pass the contact phone check', () => {
  const PHONE = /^[0-9+().\-\s]{7,25}$/;
  assert.match(formatUsPhone('5551234567'), PHONE);
  assert.match(formatUsPhone('15551234567'), PHONE);
});

test('caretAfterDigits keeps the caret after the same digit', () => {
  assert.equal(caretAfterDigits('(555) 123-4567', 3), 4);
  assert.equal(caretAfterDigits('(555) 123-4567', 4), 7);
  assert.equal(caretAfterDigits('(555) 123-4567', 10), 14);
  assert.equal(caretAfterDigits('(555) 1', 0), 0);
});
