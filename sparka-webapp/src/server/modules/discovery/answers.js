// Guide Me answers: shape, step order and wording, shared by the Guide Me page, the
// Guide Me chat and the server (validation, recap, CRM). Plain JavaScript with no imports,
// so the browser bundle can use it too.
//
// An answer is { status, value, note }:
//   status 'answered'  value is a string (single, text), a string[] (multi), or, for questions
//                      marked perApp, an object keyed by application id ({ vehicles: [...] }).
//                      note holds the text typed for "Other" (an object by application for
//                      perApp questions), or the details of the current setup.
//   status 'unsure'    "I'm not sure": value is null, note is what the customer typed instead.
//   status 'skipped'   value is null.

export const OTHER = 'Other';
export const NOT_PROVIDED = 'Not provided';

export const optionValue = (o) => (typeof o === 'string' ? o : o.value);
export const optionLabel = (o) => (typeof o === 'string' ? o : o.label || o.value);
export const optionValues = (options = []) => options.map(optionValue);

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const filled = (v) => (Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim() !== '' : v != null);

// True when a value holds nothing worth keeping: '', [], or an object of those.
export function isEmptyValue(value) {
  if (isObject(value)) return !Object.values(value).some(filled);
  return !filled(value);
}

// Applications the customer picked, in library order. "Other" is not an application with
// its own questions, so it is never in this list.
export function selectedApps(library, answers) {
  const answer = answers?.applications;
  if (!library?.applications || answer?.status !== 'answered' || !Array.isArray(answer.value)) return [];
  return library.applications.filter((app) => answer.value.includes(app.label));
}

export const otherApplicationOnly = (library, answers) =>
  selectedApps(library, answers).length === 0 && answers?.applications?.value?.includes?.(OTHER) === true;

// One application's version of a perApp question (its prompt, options, Other field...).
export const questionFor = (question, appId) => ({ ...question, ...(question.byApp?.[appId] || {}) });

// Wording for a question that is not split by application: when exactly one application
// is selected its own headline and example are used, otherwise the neutral wording.
export function wordingFor(question, apps) {
  const own = !question.perApp && apps.length === 1 ? question.byApp?.[apps[0].id] : null;
  return {
    prompt: own?.prompt || question.prompt,
    help: own?.help || question.help,
    placeholder: own?.placeholder || question.placeholder,
  };
}

// Questions split by application are shown only once an application is selected.
const isShown = (question, apps) => !question.perApp || apps.length > 0;

// Core questions (at most maxQuestions), the "add a few more details" offer, the optional
// questions once accepted, then contact and review.
export function buildGuideSteps(library, answers, extended) {
  const apps = selectedApps(library, answers);
  const shown = (tier) =>
    library.questions.filter((q) => q.tier === tier && isShown(q, apps)).map((question) => ({ type: 'question', question }));
  const core = shown('core').slice(0, library.maxQuestions);
  const more = extended ? shown('extended') : [{ type: 'offer' }];
  return [...core, ...more, { type: 'contact' }, { type: 'review' }];
}

// Drops what no longer applies: answers to hidden questions, sections of applications that
// were deselected, and Other text when Other is no longer selected. Used before submitting.
export function pruneAnswer(question, answer, apps) {
  if (!answer || answer.status !== 'answered') return answer;
  if (question.perApp) {
    const value = {};
    const note = {};
    for (const app of apps) {
      const part = answer.value?.[app.id];
      if (!filled(part)) continue;
      value[app.id] = part;
      const keepNote = [].concat(part).includes(OTHER) && filled(answer.note?.[app.id]);
      if (keepNote) note[app.id] = answer.note[app.id];
    }
    if (isEmptyValue(value)) return null;
    return Object.keys(note).length ? { status: 'answered', value, note } : { status: 'answered', value };
  }
  const keepNote =
    filled(answer.note) &&
    (question.detail ? question.detail.showFor.includes(answer.value) : [].concat(answer.value).includes(OTHER));
  return keepNote ? { status: 'answered', value: answer.value, note: answer.note } : { status: 'answered', value: answer.value };
}

export function visibleAnswers(library, answers, extended) {
  const apps = selectedApps(library, answers);
  const out = {};
  for (const step of buildGuideSteps(library, answers, extended)) {
    if (step.type !== 'question') continue;
    const { question } = step;
    const answer = pruneAnswer(question, answers[question.id], apps);
    if (answer) out[question.id] = answer;
  }
  return out;
}

// "Cameras & Safety, Other (a partition)" for one list of selected values.
function formatValues(question, values, note) {
  const labels = new Map((question.options || []).map((o) => [optionValue(o), optionLabel(o)]));
  return []
    .concat(values)
    .map((v) => (v === OTHER && filled(note) ? `${OTHER} (${note.trim()})` : labels.get(v) || v))
    .join(', ');
}

// The answer as text for review screens and the CRM recap; null when there is no answer.
// Skipped answers read "Not provided"; perApp answers get one line per application.
export function formatAnswer(question, answer, library) {
  if (!answer) return null;
  if (answer.status === 'skipped') return NOT_PROVIDED;
  if (answer.status === 'unsure') return filled(answer.note) ? `Not sure: ${answer.note.trim()}` : 'Not sure yet';
  if (question.perApp) {
    const apps = library?.applications || [];
    return apps
      .filter((app) => filled(answer.value?.[app.id]))
      .map((app) => {
        const part = questionFor(question, app.id);
        const text =
          question.type === 'locations' ? answer.value[app.id] : formatValues(part, answer.value[app.id], answer.note?.[app.id]);
        return `${app.label}: ${text}`;
      })
      .join('\n');
  }
  if (question.type === 'single' && question.detail && filled(answer.note)) {
    return `${answer.value}. ${answer.note.trim()}`;
  }
  if (question.type === 'multi' || question.type === 'single') return formatValues(question, answer.value, answer.note);
  return answer.value;
}

// Free text the customer typed for "Other" and for "I'm not sure", plus project locations,
// as lines for the CRM. Answers must already be cleaned.
export function answerNotes(library, answers = {}) {
  const apps = selectedApps(library, answers);
  const other = [];
  const unsure = [];
  const locations = [];
  for (const question of library.questions) {
    const answer = answers[question.id];
    if (!answer) continue;
    const { prompt } = wordingFor(question, apps);
    if (answer.status === 'unsure') {
      unsure.push(`${prompt} ${filled(answer.note) ? answer.note.trim() : '(no details given)'}`);
      continue;
    }
    if (answer.status !== 'answered') continue;
    if (question.type === 'locations') {
      for (const app of apps) if (filled(answer.value?.[app.id])) locations.push(`${app.label}: ${answer.value[app.id]}`);
    } else if (question.perApp) {
      for (const app of apps) {
        if (filled(answer.note?.[app.id])) other.push(`${questionFor(question, app.id).prompt} Other: ${answer.note[app.id].trim()}`);
      }
    } else if (!question.detail && filled(answer.note)) {
      other.push(`${prompt} Other: ${answer.note.trim()}`);
    }
  }
  return { other, unsure, locations };
}
