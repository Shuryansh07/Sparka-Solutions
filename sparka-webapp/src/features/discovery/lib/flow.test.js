import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatContact, optionsOf, validateContact } from './flow.js';

const library = {
  questions: [
    { id: 'fleetSize', tier: 'organizer', type: 'single', options: ['1-4', '5-24'] },
    { id: 'applications', tier: 'core', type: 'multi', options: [{ value: 'Vehicles & Fleets', description: 'x' }, { value: 'Other' }] },
  ],
};

test('optionsOf returns a question’s option values, or [] before the library loads', () => {
  assert.deepEqual(optionsOf(library, 'fleetSize'), ['1-4', '5-24']);
  assert.deepEqual(optionsOf(library, 'applications'), ['Vehicles & Fleets', 'Other']);
  assert.deepEqual(optionsOf(library, 'missing'), []);
  assert.deepEqual(optionsOf(null, 'fleetSize'), []);
});

test('formatContact joins the filled-in parts only', () => {
  assert.equal(formatContact({ name: 'Pat', company: '', email: 'pat@x.co', phone: '' }), 'Pat, pat@x.co');
  assert.equal(formatContact({ name: 'Pat', company: 'Acme', email: 'pat@x.co', phone: '555 0100' }), 'Pat, Acme, pat@x.co, 555 0100');
});

test('validateContact needs a name and an email or phone, and checks their format', () => {
  assert.deepEqual(validateContact({ name: 'Pat', email: 'pat@x.co', consent: true }), {});
  assert.deepEqual(validateContact({ name: 'Pat', phone: '555-010-0199', consent: true }), {});
  // Consent to be contacted is required; the marketing opt-in never is.
  assert.ok(validateContact({ name: 'Pat', email: 'pat@x.co' }).consent);
  assert.equal(validateContact({ name: 'Pat', email: 'pat@x.co', consent: true, marketingOptIn: false }).marketingOptIn, undefined);
  assert.ok(validateContact({ email: 'pat@x.co' }).name);
  assert.ok(validateContact({ name: 'Pat' }).email);
  assert.ok(validateContact({ name: 'Pat', email: 'not-an-email' }).email);
  assert.ok(validateContact({ name: 'Pat', phone: 'abc' }).phone);
});
