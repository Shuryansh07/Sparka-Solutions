import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildGuideSteps, formatAnswer, formatContact, optionsOf, validateContact, visibleAnswers } from './flow.js';

const library = {
  maxQuestions: 2,
  questions: [
    { id: 'fleetSize', tier: 'core', type: 'single', options: ['1-4', '5-24'] },
    { id: 'currentSolution', tier: 'core', type: 'single', options: ['Yes', 'No'] },
    { id: 'currentDetails', tier: 'adaptive', type: 'textarea', showIf: { question: 'currentSolution', anyOf: ['Yes'] } },
    { id: 'budget', tier: 'extended', type: 'text' },
  ],
};

test('optionsOf returns a question’s options, or [] before the library loads', () => {
  assert.deepEqual(optionsOf(library, 'fleetSize'), ['1-4', '5-24']);
  assert.deepEqual(optionsOf(library, 'missing'), []);
  assert.deepEqual(optionsOf(null, 'fleetSize'), []);
});

test('formatContact joins the filled-in parts only', () => {
  assert.equal(formatContact({ name: 'Pat', company: '', email: 'pat@x.co', phone: '' }), 'Pat, pat@x.co');
  assert.equal(formatContact({ name: 'Pat', company: 'Acme', email: 'pat@x.co', phone: '555 0100' }), 'Pat, Acme, pat@x.co, 555 0100');
});

test('formatAnswer handles unsure, skipped, lists and missing answers', () => {
  assert.equal(formatAnswer(undefined), null);
  assert.equal(formatAnswer({ status: 'unsure', value: null }), 'Not sure yet');
  assert.equal(formatAnswer({ status: 'skipped', value: null }), 'Skipped');
  assert.equal(formatAnswer({ status: 'answered', value: ['Vans', 'Trucks'] }), 'Vans, Trucks');
});

test('buildGuideSteps shows adaptive questions only when their condition is met', () => {
  const ids = (answers, extended = false) =>
    buildGuideSteps(library, answers, extended).map((s) => (s.type === 'question' ? s.question.id : s.type));

  // maxQuestions (2) caps core + adaptive; the offer stands in for extended questions.
  assert.deepEqual(ids({}), ['fleetSize', 'currentSolution', 'offer', 'contact', 'review']);
  assert.deepEqual(ids({ currentSolution: { status: 'answered', value: 'Yes' } }), ['fleetSize', 'currentSolution', 'offer', 'contact', 'review']);
  // Accepting the offer swaps it for the extended questions.
  assert.deepEqual(ids({}, true), ['fleetSize', 'currentSolution', 'budget', 'contact', 'review']);
});

test('visibleAnswers drops answers to questions that are no longer shown', () => {
  const answers = { fleetSize: { status: 'answered', value: '1-4' }, budget: { status: 'answered', value: '10k' } };
  assert.deepEqual(Object.keys(visibleAnswers(library, answers, false)), ['fleetSize']);
  assert.deepEqual(Object.keys(visibleAnswers(library, answers, true)), ['fleetSize', 'budget']);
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
