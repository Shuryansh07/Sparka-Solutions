// Maps a website submission onto the existing custom fields of the Zoho CRM Leads module.
// Picklist values must match the CRM exactly, so every picklist value is translated or
// checked against the CRM's options; anything that does not match is left out (it is still
// in Heard_Summary and the Note).

const PATH = { guide: 'Guide Me', describe: 'Tell Us What I Need', talk: 'Lets Talk' };
const CONTACT_METHOD = { phone: 'Phone call', video: 'Video call', email: 'Email first' };
const STATUS = { 'Research ready': 'Research Ready', 'Discovery incomplete': 'Discovery Incomplete' };
const INSTALLATION = {
  'Yes, please coordinate installation': 'Please coordinate installation',
  'We have our own installer': 'We have our own installer',
  'No installation needed': 'No installation needed',
  'Mentioned in my notes': 'Mentioned in notes',
};
const FLEET_SIZES = ['1-4', '5-24', '25-99', '100-499', '500+'];
const TIMINGS = ['Immediately', 'Within 30 days', '1-3 months', '3+ months', 'Just exploring'];
const CURRENT_SOLUTIONS = ['Yes', 'Partially', 'No'];
const VEHICLE_TYPES = [
  'Light-duty vans / pickups',
  'Medium-duty trucks',
  'Heavy-duty trucks',
  'Trailers',
  'Specialty / service vehicles',
  'Passenger / transit',
  'Equipment / off-road',
];
const INTERESTS = [
  'Cameras & Safety',
  'GPS & Telematics',
  'Racks & Storage',
  'Lighting & Electrical',
  'Power & Charging',
  'Security & Access',
  'Communications',
  'Vehicle Upfitting',
  'Accessories & Supplies',
  'Specialty Sourcing',
];

// Guide Me answers per application -> the Lead fields that hold them. Values were already
// checked against the question library, whose options are the CRM picklist values.
const APP_FIELDS = {
  vehicles: { interests: 'Vehicle_Interests', types: 'Vehicle_Types', quantity: 'Vehicle_Quantity' },
  trailers: { interests: 'Trailer_Interests', types: 'Trailer_Types', quantity: 'Trailer_Quantity' },
  buildings: { interests: 'Building_Interests', types: 'Facility_Types', quantity: 'Location_Quantity' },
  equipment: { interests: 'Equipment_Interests', types: 'Equipment_Types', quantity: 'Equipment_Quantity' },
  industrial: { interests: 'Industrial_Interests', types: 'Industrial_System_Types', quantity: 'Industrial_Quantity' },
};
// Vehicle_Types already had these two values, spelled with a lower-case "duty".
const VEHICLE_TYPE_CRM = { 'Medium-Duty Trucks': 'Medium-duty trucks', 'Heavy-Duty Trucks': 'Heavy-duty trucks' };
// Fleet_Size (the older field) keeps being filled from the vehicle count.
const FLEET_SIZE_FROM_COUNT = { 1: '1-4', '2-4': '1-4', '5-24': '5-24', '25-99': '25-99', '100-499': '100-499', '500+': '500+' };

const TEXT_MAX = 255;
const TEXTAREA_MAX = 32000;

// Installation can arrive as the website wording or already as the CRM label (older Describe page).
const installationLabel = (value) =>
  INSTALLATION[value] ?? (Object.values(INSTALLATION).includes(value) ? value : undefined);

const answered = (answers, id) => (answers?.[id]?.status === 'answered' ? answers[id].value : undefined);
const oneOf = (value, allowed) => (allowed.includes(value) ? value : undefined);
const someOf = (values, allowed) => {
  const kept = (Array.isArray(values) ? values : []).filter((v) => allowed.includes(v));
  return kept.length ? kept : undefined;
};
const text = (value, max) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : undefined);

const list = (value) => (Array.isArray(value) && value.length ? value : undefined);
const lines = (items) => (items?.length ? items.join('\n') : undefined);

// Per-application Guide Me answers: interests, types and quantity of each selected application.
function appFields(answers) {
  const fields = {};
  const interests = answered(answers, 'appInterests') || {};
  const types = answered(answers, 'appTypes') || {};
  const quantity = answered(answers, 'quantity') || {};
  for (const [app, names] of Object.entries(APP_FIELDS)) {
    fields[names.interests] = list(interests[app]);
    fields[names.types] = list(types[app]?.map((v) => (app === 'vehicles' ? VEHICLE_TYPE_CRM[v] || v : v)));
    fields[names.quantity] = typeof quantity[app] === 'string' ? quantity[app] : undefined;
  }
  // Only what was answered, so Describe-page values for the same fields are not overwritten.
  return Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
}

export function buildLeadFields(submission) {
  const { route, talk, chat, narrative, readiness } = submission;
  // Submissions use null (not undefined) for parts a route does not have, e.g. organized on guide.
  const answers = submission.answers || {};
  const organized = submission.organized || {};
  const contact = submission.contact || {};
  const notes = submission.notes || {};
  const current = answers.currentSolution?.status === 'answered' ? answers.currentSolution : null;

  const mustHaves = [
    answered(answers, 'mustHaves'),
    answered(answers, 'constraints'),
    answered(answers, 'compatibility') && `Compatibility: ${answered(answers, 'compatibility')}`,
  ].filter(Boolean);
  // The Describe path has no question answers; the AI organizer's must-haves stand in.
  if (!mustHaves.length && organized.mustHaves) mustHaves.push(organized.mustHaves);
  const discoveryData = {
    ...(Object.keys(answers).length ? { answers } : {}),
    ...(route === 'describe' ? { organized } : {}),
    ...(chat?.skus?.length ? { productsDiscussed: chat.skus } : {}),
  };

  const fields = {
    // The reference is in Description (crm.service.js): Leads has no Discovery_Reference field.
    Discovery_Path: PATH[route],
    Discovery_Status: STATUS[readiness],
    Research_Ready: readiness ? readiness === 'Research ready' : undefined,
    // The Describe organizer fills the older fields; Guide Me fills them where they still apply.
    Fleet_Size: oneOf(FLEET_SIZE_FROM_COUNT[answered(answers, 'quantity')?.vehicles] ?? organized.fleetSize, FLEET_SIZES),
    Vehicle_Types: someOf(organized.vehicleTypes, VEHICLE_TYPES),
    Areas_of_Interest: someOf(organized.interests, INTERESTS),
    Installation_Preference: installationLabel(organized.installation),
    ...appFields(answers),
    Applications: list(answered(answers, 'applications')),
    Priorities: list(answered(answers, 'priorities')),
    Timing: oneOf(answered(answers, 'timing') ?? organized.timing, TIMINGS),
    Current_Solution: oneOf(current?.value ?? organized.currentSolution, CURRENT_SOLUTIONS),
    Current_Setup_Details: text(current?.note, TEXTAREA_MAX),
    Objective: text(answered(answers, 'objective') ?? organized.objective, TEXTAREA_MAX),
    Must_Haves_and_Constraints: text(mustHaves.join('\n\n'), TEXTAREA_MAX),
    Budget_Range: text(answered(answers, 'budget') ?? organized.budget, TEXT_MAX),
    Vehicle_Location: text(answered(answers, 'appLocations')?.vehicles || organized.location || contact.location, TEXT_MAX),
    Project_Locations: text(lines(notes.locations), TEXTAREA_MAX),
    Other_Details: text(lines(notes.other), TEXTAREA_MAX),
    Not_Sure_Notes: text(lines(notes.unsure), TEXTAREA_MAX),
    Customer_Narrative: text(route === 'talk' ? talk?.topic : narrative, TEXTAREA_MAX),
    Preferred_Contact_Method: CONTACT_METHOD[talk?.method || contact.preferredContact],
    Best_Time_To_Reach: text(contact.bestTime, TEXT_MAX),
    Heard_Summary: text((submission.heard || []).join('\n'), TEXTAREA_MAX),
    Discovery_Answers_JSON: Object.keys(discoveryData).length
      ? JSON.stringify(discoveryData).slice(0, TEXTAREA_MAX)
      : undefined,
    // Consent to be contacted about this request. The chat assistant only hands a visitor over
    // after they explicitly agree; the website forms ask with a required checkbox.
    Contact_Consent: route === 'chat' || contact.consent === true ? true : undefined,
    // Marketing opt-in is separate from consent to be contacted and is never inferred.
    // Both are also recorded in Heard_Summary, with the wording version and time.
    Consent_Source: submission.consent
      ? `Website: ${PATH[route] || route}, wording ${submission.consent.wording}, ${submission.consent.at}`
      : undefined,
    Marketing_Opt_In: contact.marketingOptIn === true ? true : undefined,
  };

  return Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
}
