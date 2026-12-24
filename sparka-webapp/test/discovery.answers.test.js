import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.ZOHO_WEBFORM_XNQSJSDP = 'tokA';
process.env.ZOHO_WEBFORM_XMIWTLD = 'tokB';
const { default: axios } = await import('axios');
const { library, readinessOf, submitDiscovery } = await import('../src/server/modules/discovery/discovery.service.js');
const { cleanAnswers } = await import('../src/server/modules/discovery/discovery.validation.js');
const { answerNotes, buildGuideSteps, formatAnswer, visibleAnswers } = await import('../src/server/modules/discovery/answers.js');

const ok = (value, note) => (note === undefined ? { status: 'answered', value } : { status: 'answered', value, note });
const q = (id) => library.questions.find((x) => x.id === id);
const ids = (answers, extended = false) =>
  buildGuideSteps(library, answers, extended).map((s) => (s.type === 'question' ? s.question.id : s.type));

test('Guide Me asks six core questions, starting with the application', () => {
  const answers = { applications: ok(['Vehicles & Fleets']) };
  assert.deepEqual(ids(answers), ['applications', 'objective', 'appInterests', 'quantity', 'currentSolution', 'timing', 'offer', 'contact', 'review']);
  assert.deepEqual(ids(answers, true), [
    'applications', 'objective', 'appInterests', 'quantity', 'currentSolution', 'timing',
    'appTypes', 'priorities', 'compatibility', 'budget', 'appLocations', 'mustHaves', 'constraints',
    'contact', 'review',
  ]);
});

test('per-application questions wait for an application; Other alone skips them', () => {
  assert.deepEqual(ids({}), ['applications', 'objective', 'currentSolution', 'timing', 'offer', 'contact', 'review']);
  assert.deepEqual(ids({ applications: ok(['Other'], 'Boats') }), ['applications', 'objective', 'currentSolution', 'timing', 'offer', 'contact', 'review']);
});

test('the library keeps the Describe organizer picklists out of Guide Me', () => {
  const asked = library.questions.filter((x) => x.tier === 'core' || x.tier === 'extended').map((x) => x.id);
  for (const id of ['interests', 'fleetSize', 'vehicleTypes', 'installation']) assert.ok(!asked.includes(id), id);
  assert.equal(q('priorities').options.length, 8);
  assert.deepEqual(q('priorities').options.slice(3, 4), ['Integration with existing systems']);
});

test('cleanAnswers keeps valid options per selected application and drops the rest', () => {
  const answers = cleanAnswers(
    {
      applications: ok(['Trailers & Containers', 'Made up'], 'ignored: Other not selected'),
      appInterests: ok(
        { trailers: ['GPS & Tracking', 'Rockets', 'Other'], vehicles: ['Cameras & Safety'] },
        { trailers: 'Humidity sensors', vehicles: 'not selected' }
      ),
      quantity: ok({ trailers: '500+', buildings: '1' }),
      currentSolution: ok('No', 'details only apply to Yes or Partially'),
      timing: { status: 'unsure', value: 5, note: '  After the busy season  ' },
      budget: { status: 'skipped', value: 'x' },
      fleetSize: ok('5-24'),
      nonsense: ok('x'),
    },
    library
  );
  assert.deepEqual(answers, {
    applications: ok(['Trailers & Containers']),
    appInterests: ok({ trailers: ['GPS & Tracking', 'Other'] }, { trailers: 'Humidity sensors' }),
    quantity: ok({ trailers: '500+' }),
    currentSolution: ok('No'),
    timing: { status: 'unsure', value: null, note: 'After the busy season' },
    budget: { status: 'skipped', value: null },
  });
});

test('visibleAnswers drops sections of deselected applications and stale Other text', () => {
  const answers = {
    applications: ok(['Equipment & Assets']),
    appInterests: ok({ equipment: ['Usage & Runtime'], industrial: ['Signaling & Alerts'] }, { equipment: 'old note' }),
    priorities: ok(['Price']),
  };
  assert.deepEqual(visibleAnswers(library, answers, false), {
    applications: ok(['Equipment & Assets']),
    appInterests: ok({ equipment: ['Usage & Runtime'] }),
  });
});

test('formatAnswer reads per application, shows Other text, and "Not provided" when skipped', () => {
  const interests = ok({ vehicles: ['GPS & Tracking', 'Other'], buildings: ['Audio & Video'] }, { vehicles: 'A partition' });
  assert.equal(
    formatAnswer(q('appInterests'), interests, library),
    'Vehicles & Fleets: GPS & Tracking, Other (A partition)\nBuildings & Facilities: Audio & Video'
  );
  assert.equal(formatAnswer(q('quantity'), ok({ buildings: '2-4' }), library), 'Buildings & Facilities: 2-4 locations');
  assert.equal(formatAnswer(q('timing'), { status: 'skipped', value: null }, library), 'Not provided');
  assert.equal(formatAnswer(q('timing'), { status: 'unsure', value: null, note: 'Next year' }, library), 'Not sure: Next year');
  assert.equal(formatAnswer(q('timing'), { status: 'unsure', value: null }, library), 'Not sure yet');
  assert.equal(formatAnswer(q('currentSolution'), ok('Yes', 'Basic cameras'), library), 'Yes. Basic cameras');
});

test('answerNotes collects Other text, "I\'m not sure" text and locations for the CRM', () => {
  const answers = {
    applications: ok(['Vehicles & Fleets', 'Other'], 'Boats'),
    quantity: ok({ vehicles: 'Other' }, { vehicles: 'About 75' }),
    timing: { status: 'unsure', value: null, note: 'Depends on budget' },
    budget: { status: 'unsure', value: null },
    appLocations: ok({ vehicles: 'Austin, TX' }),
  };
  assert.deepEqual(answerNotes(library, answers), {
    other: ['What’s your application? Other: Boats', 'About how many vehicles are involved? Other: About 75'],
    unsure: ['When do you need a solution? Depends on budget', 'Is there a budget range or purchase process we should work within? (no details given)'],
    locations: ['Vehicles & Fleets: Austin, TX'],
  });
});

test('readiness needs the application and the goal', () => {
  assert.equal(readinessOf({ route: 'guide', answers: { applications: ok(['Vehicles & Fleets']), objective: ok('Cameras') } }), 'Research ready');
  assert.equal(readinessOf({ route: 'guide', answers: { objective: ok('Cameras') } }), 'Discovery incomplete');
});

test('a Guide Me submission posts the new fields to their webform inputs', async () => {
  const posts = [];
  axios.defaults.adapter = async (config) => {
    posts.push(new URLSearchParams(config.data));
    return { status: 200, data: '<body data-wf-action="redirect-self">', headers: {}, config, statusText: '' };
  };
  const receipt = await submitDiscovery({
    route: 'guide',
    answers: {
      applications: ok(['Industrial Systems']),
      objective: ok('Monitor the mixing line'),
      appInterests: ok({ industrial: ['Condition Monitoring', 'Signaling & Alerts'] }),
      quantity: ok({ industrial: '2-4' }),
      timing: { status: 'unsure', value: null, note: 'After the audit' },
      appLocations: ok({ industrial: 'Ogden, UT' }),
    },
    contact: { name: 'Ann Lee', email: 'ann@example.com', consent: true },
  });
  const form = posts[0];
  assert.equal(receipt.readiness, 'Research ready');
  assert.deepEqual(form.getAll('LEADCF25'), ['Industrial Systems']); // Applications
  assert.deepEqual(form.getAll('LEADCF30'), ['Condition Monitoring', 'Signaling & Alerts']); // Industrial_Interests
  assert.equal(form.get('LEADCF39'), '2-4'); // Industrial_Quantity
  assert.equal(form.get('LEADCF43'), 'When do you need a solution? After the audit'); // Not_Sure_Notes
  assert.equal(form.get('LEADCF41'), 'Industrial Systems: Ogden, UT'); // Project_Locations
  assert.ok(receipt.heard.includes('What would you like help with? Industrial Systems: Condition Monitoring, Signaling & Alerts'));
  assert.ok(receipt.heard.includes('What are you trying to accomplish with your industrial systems? Monitor the mixing line'));
});
