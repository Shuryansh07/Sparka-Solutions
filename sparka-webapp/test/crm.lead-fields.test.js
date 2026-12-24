import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildLeadFields } from '../src/server/integrations/zoho-crm/lead-fields.js';

const ok = (value) => ({ status: 'answered', value });
const base = {
  reference: 'SPK-ABC123',
  createdAt: '2026-11-12T04:05:06.789Z',
  heard: ['Route: Guide Me', 'Contact: Ann'],
  contact: { name: 'Ann', email: 'a@b.co', location: 'Denver', preferredContact: 'email', bestTime: 'Mornings' },
};

test('guide route maps application answers to their own CRM fields', () => {
  const fields = buildLeadFields({
    ...base,
    route: 'guide',
    readiness: 'Research ready',
    answers: {
      applications: ok(['Vehicles & Fleets', 'Buildings & Facilities', 'Other']),
      objective: ok('Cameras in vans and better warehouse Wi-Fi'),
      appInterests: {
        status: 'answered',
        value: { vehicles: ['Cameras & Safety', 'Other'], buildings: ['Wi-Fi & Networking'] },
        note: { vehicles: 'A partition' },
      },
      quantity: { status: 'answered', value: { vehicles: '2-4', buildings: 'Other' }, note: { buildings: 'Three warehouses' } },
      appTypes: ok({ vehicles: ['Vans', 'Medium-Duty Trucks'], buildings: ['Warehouses & Distribution'] }),
      currentSolution: { status: 'answered', value: 'Partially', note: 'Old trackers on half the vans' },
      timing: ok('Within 30 days'),
      priorities: ok(['Price', 'Integration with existing systems']),
      appLocations: ok({ vehicles: 'Denver, CO', buildings: 'Aurora, CO; Boulder, CO' }),
      mustHaves: ok('Driver-facing camera'),
      constraints: ok('No downtime'),
      budget: ok('$10k'),
    },
    notes: {
      other: ['What would you like help with for your vehicle or fleet? Other: A partition'],
      unsure: [],
      locations: ['Vehicles & Fleets: Denver, CO', 'Buildings & Facilities: Aurora, CO; Boulder, CO'],
    },
  });

  assert.deepEqual(fields.Applications, ['Vehicles & Fleets', 'Buildings & Facilities', 'Other']);
  assert.deepEqual(fields.Vehicle_Interests, ['Cameras & Safety', 'Other']);
  assert.deepEqual(fields.Building_Interests, ['Wi-Fi & Networking']);
  assert.equal(fields.Trailer_Interests, undefined);
  // Vehicle_Types keeps its older lower-case spelling of the duty classes.
  assert.deepEqual(fields.Vehicle_Types, ['Vans', 'Medium-duty trucks']);
  assert.deepEqual(fields.Facility_Types, ['Warehouses & Distribution']);
  assert.equal(fields.Vehicle_Quantity, '2-4');
  assert.equal(fields.Location_Quantity, 'Other');
  assert.equal(fields.Fleet_Size, '1-4');
  assert.deepEqual(fields.Priorities, ['Price', 'Integration with existing systems']);
  assert.equal(fields.Current_Solution, 'Partially');
  assert.equal(fields.Current_Setup_Details, 'Old trackers on half the vans');
  assert.equal(fields.Timing, 'Within 30 days');
  assert.equal(fields.Objective, 'Cameras in vans and better warehouse Wi-Fi');
  assert.equal(fields.Must_Haves_and_Constraints, 'Driver-facing camera\n\nNo downtime');
  assert.equal(fields.Budget_Range, '$10k');
  assert.equal(fields.Vehicle_Location, 'Denver, CO');
  assert.equal(fields.Project_Locations, 'Vehicles & Fleets: Denver, CO\nBuildings & Facilities: Aurora, CO; Boulder, CO');
  assert.equal(fields.Other_Details, 'What would you like help with for your vehicle or fleet? Other: A partition');
  assert.equal(fields.Not_Sure_Notes, undefined);
  assert.equal(fields.Discovery_Status, 'Research Ready');
  assert.equal(fields.Areas_of_Interest, undefined);
  assert.equal(JSON.parse(fields.Discovery_Answers_JSON).answers.quantity.note.buildings, 'Three warehouses');
});

test('"I\'m not sure" text goes to Not Sure Notes', () => {
  const fields = buildLeadFields({
    ...base,
    route: 'guide',
    answers: { timing: { status: 'unsure', value: null, note: 'Depends on budget' } },
    notes: { other: [], unsure: ['When do you need a solution? Depends on budget'], locations: [] },
  });
  assert.equal(fields.Timing, undefined);
  assert.equal(fields.Not_Sure_Notes, 'When do you need a solution? Depends on budget');
});

test('unsure or skipped answers are not written to fields', () => {
  const fields = buildLeadFields({
    ...base,
    route: 'guide',
    readiness: 'Discovery incomplete',
    answers: { fleetSize: { status: 'unsure', value: null }, timing: { status: 'skipped', value: null } },
  });
  assert.equal(fields.Fleet_Size, undefined);
  assert.equal(fields.Timing, undefined);
  assert.equal(fields.Discovery_Status, 'Discovery Incomplete');
  assert.equal(fields.Research_Ready, false);
});

test('guide route with organized: null and unanswered questions does not crash', () => {
  // submitDiscovery stores organized: null for the guide route; optional questions are often skipped.
  const fields = buildLeadFields({
    ...base,
    route: 'guide',
    organized: null,
    notes: null,
    answers: { quantity: ok({ trailers: '100-499' }), objective: ok('Track trailers') },
  });
  assert.equal(fields.Trailer_Quantity, '100-499');
  assert.equal(fields.Fleet_Size, undefined);
  assert.equal(fields.Timing, undefined);
  assert.equal(fields.Areas_of_Interest, undefined);
  assert.equal(fields.Installation_Preference, undefined);
});

test('describe route uses the organized suggestions and the narrative', () => {
  const fields = buildLeadFields({
    ...base,
    route: 'describe',
    narrative: 'We need cameras on 30 vans asap',
    organized: { interests: ['Cameras & Safety'], fleetSize: '25-99', timing: 'Immediately', installation: 'Mentioned in my notes' },
  });
  assert.equal(fields.Discovery_Path, 'Tell Us What I Need');
  assert.equal(fields.Customer_Narrative, 'We need cameras on 30 vans asap');
  assert.deepEqual(fields.Areas_of_Interest, ['Cameras & Safety']);
  assert.equal(fields.Fleet_Size, '25-99');
  assert.equal(fields.Timing, 'Immediately');
  assert.equal(fields.Installation_Preference, 'Mentioned in notes');
  assert.equal(fields.Vehicle_Location, 'Denver');
});

test('values outside the CRM picklists are left out', () => {
  const fields = buildLeadFields({
    ...base,
    route: 'describe',
    narrative: 'x',
    organized: { interests: ['Made up'], fleetSize: 'lots', timing: 'someday', installation: 'maybe' },
  });
  for (const key of ['Areas_of_Interest', 'Fleet_Size', 'Timing', 'Installation_Preference']) {
    assert.equal(fields[key], undefined, key);
  }
});

test('talk route maps the method and topic', () => {
  const fields = buildLeadFields({ ...base, route: 'talk', talk: { method: 'video', topic: 'Upfit 10 trucks' } });
  assert.equal(fields.Discovery_Path, 'Lets Talk');
  assert.equal(fields.Preferred_Contact_Method, 'Video call');
  assert.equal(fields.Customer_Narrative, 'Upfit 10 trucks');
  assert.equal(fields.Discovery_Status, undefined);
});

test('chat route records consent and products, with no Discovery Path', () => {
  const fields = buildLeadFields({ ...base, route: 'chat', chat: { summary: 'Wants cameras', skus: ['CAM-1'] } });
  assert.equal(fields.Discovery_Path, undefined);
  assert.equal(fields.Contact_Consent, true);
  assert.deepEqual(JSON.parse(fields.Discovery_Answers_JSON), { productsDiscussed: ['CAM-1'] });
});

test('long text is cut to the CRM field length', () => {
  const fields = buildLeadFields({ ...base, route: 'guide', answers: { budget: ok('x'.repeat(400)) } });
  assert.equal(fields.Budget_Range.length, 255);
});

test('contact consent and marketing opt-in are recorded separately and never inferred', () => {
  const none = buildLeadFields({ ...base, route: 'guide', answers: {} });
  assert.equal(none.Contact_Consent, undefined);
  assert.equal(none.Marketing_Opt_In, undefined);

  const consentOnly = buildLeadFields({ ...base, route: 'talk', contact: { ...base.contact, consent: true } });
  assert.equal(consentOnly.Contact_Consent, true);
  assert.equal(consentOnly.Marketing_Opt_In, undefined);

  const both = buildLeadFields({
    ...base,
    route: 'guide',
    answers: {},
    contact: { ...base.contact, consent: true, marketingOptIn: true },
    consent: { contact: true, marketingOptIn: true, wording: 'v1 (2026-12)', at: '2026-12-10T00:00:00.000Z' },
  });
  assert.equal(both.Marketing_Opt_In, true);
  assert.equal(both.Consent_Source, 'Website: Guide Me, wording v1 (2026-12), 2026-12-10T00:00:00.000Z');
});

test('compatibility is kept with must-haves and constraints; priorities have their own field', () => {
  const fields = buildLeadFields({
    ...base,
    route: 'guide',
    answers: { priorities: ok(['Price', 'Reliability']), compatibility: ok('Must fit 2020 Transit') },
  });
  assert.equal(fields.Must_Haves_and_Constraints, 'Compatibility: Must fit 2020 Transit');
  assert.deepEqual(fields.Priorities, ['Price', 'Reliability']);
});
