import { EMAIL, PHONE, cleanText } from '../../core/validation.js';
import { OTHER, optionValues, questionFor, selectedApps } from './answers.js';

const NOTE_MAX = 1000;
const TEXT_MAX = 4000;

// One value of a single, multi or locations question, checked against its options.
// Returns { value, note } or null when nothing valid is left.
function cleanPart(question, rawValue, rawNote) {
  if (question.type === 'multi') {
    const options = optionValues(question.options);
    const value = Array.isArray(rawValue) ? [...new Set(rawValue.filter((v) => options.includes(v)))] : [];
    if (!value.length) return null;
    const note = value.includes(OTHER) && question.other ? cleanText(rawNote, NOTE_MAX) : '';
    return { value, note };
  }
  if (question.type === 'single') {
    if (!optionValues(question.options).includes(rawValue)) return null;
    const takesNote = question.detail ? question.detail.showFor.includes(rawValue) : rawValue === OTHER && question.other;
    return { value: rawValue, note: takesNote ? cleanText(rawNote, NOTE_MAX) : '' };
  }
  const value = cleanText(rawValue, question.type === 'locations' ? NOTE_MAX : TEXT_MAX);
  return value ? { value, note: '' } : null;
}

function cleanAnswer(question, raw, apps) {
  if (raw.status === 'skipped') return { status: 'skipped', value: null };
  if (raw.status === 'unsure') {
    const note = cleanText(raw.note, TEXT_MAX);
    return note ? { status: 'unsure', value: null, note } : { status: 'unsure', value: null };
  }
  if (raw.status !== 'answered') return null;

  if (question.perApp) {
    if (!raw.value || typeof raw.value !== 'object' || Array.isArray(raw.value)) return null;
    const value = {};
    const note = {};
    for (const app of apps) {
      const part = cleanPart(questionFor(question, app.id), raw.value[app.id], raw.note?.[app.id]);
      if (!part) continue;
      value[app.id] = part.value;
      if (part.note) note[app.id] = part.note;
    }
    if (!Object.keys(value).length) return null;
    return Object.keys(note).length ? { status: 'answered', value, note } : { status: 'answered', value };
  }

  const part = cleanPart(question, raw.value, raw.note);
  if (!part) return null;
  return part.note ? { status: 'answered', value: part.value, note: part.note } : { status: 'answered', value: part.value };
}

// Guide Me answers from the browser: only questions asked in Guide Me, only valid options,
// and per-application answers only for applications the customer selected.
export function cleanAnswers(input, library) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return {};
  const asked = library.questions.filter((q) => q.tier === 'core' || q.tier === 'extended');
  const answers = {};
  // Applications first: the per-application questions depend on them.
  const ordered = [...asked].sort((a, b) => (a.id === 'applications' ? -1 : b.id === 'applications' ? 1 : 0));
  for (const question of ordered) {
    const raw = input[question.id];
    if (!raw || typeof raw !== 'object') continue;
    const answer = cleanAnswer(question, raw, selectedApps(library, answers));
    if (answer) answers[question.id] = answer;
  }
  // Library order, so recaps read top to bottom.
  return Object.fromEntries(asked.filter((q) => answers[q.id]).map((q) => [q.id, answers[q.id]]));
}

export function cleanOrganized(rawInput, library) {
  // Optional suggestions: null or any non-object means "none".
  const input = rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput) ? rawInput : {};
  // Picklist values must be options of the matching library question (they map onto CRM picklists).
  const options = (id) => library.questions.find((q) => q.id === id)?.options || [];
  const someOf = (values, id) => (Array.isArray(values) ? values.filter((v) => options(id).includes(v)) : []);
  const oneOf = (value, id) => (options(id).includes(value) ? value : '');
  return {
    interests: someOf(input.interests, 'interests'),
    fleetSize: cleanText(input.fleetSize, 20),
    timing: cleanText(input.timing, 40),
    installation: cleanText(input.installation, 40),
    // Extra Lead fields filled by the AI organizer (absent from older drafts).
    vehicleTypes: someOf(input.vehicleTypes, 'vehicleTypes'),
    currentSolution: oneOf(input.currentSolution, 'currentSolution'),
    objective: cleanText(input.objective, 4000),
    mustHaves: cleanText(input.mustHaves, 4000),
    budget: cleanText(input.budget, 255),
    location: cleanText(input.location, 255),
  };
}

// Contact details the organizer found in the customer's notes. Suggestions only: invalid
// values are dropped instead of rejected, and the page fills only fields the customer left empty.
export function cleanSuggestedContact(rawInput) {
  const input = rawInput && typeof rawInput === 'object' && !Array.isArray(rawInput) ? rawInput : {};
  const email = cleanText(input.email, 254).toLowerCase();
  const phone = cleanText(input.phone, 25);
  return {
    name: cleanText(input.name, 120),
    company: cleanText(input.company, 160),
    email: EMAIL.test(email) ? email : '',
    phone: PHONE.test(phone) ? phone : '',
    location: cleanText(input.location, 160),
  };
}

