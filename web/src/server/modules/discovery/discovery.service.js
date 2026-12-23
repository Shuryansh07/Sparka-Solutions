import crypto from 'node:crypto';
import { config } from '../../config/index.js';
import { HttpError } from '../../core/http-error.js';
import { cleanContact, cleanText } from '../../core/validation.js';
import { createSubmission } from '../submissions/submission.service.js';
import { extractLeadFields } from './lead-extractor.service.js';
import { organize } from './summarizer.service.js';
import { ROUTES, assertToken, cleanAnswers, cleanOrganized, cleanSuggestedContact } from './discovery.validation.js';
// A JSON import (not a file read) so Next and esbuild bundle it with the code.
import questionLibrary from './data/question-library.json' with { type: 'json' };

export const library = questionLibrary;

// Research can begin once we know the area and the goal; quoting always needs a human consultation first.
function readinessOf({ route, answers, narrative, organized }) {
  const hasArea =
    answers?.interests?.status === 'answered' || (route === 'describe' && organized?.interests?.length);
  const hasGoal = answers?.objective?.status === 'answered' || (route === 'describe' && narrative);
  return hasArea && hasGoal ? 'Research ready' : 'Discovery incomplete';
}

// A saved Discovery ("save and resume later") is kept for 30 days.
const DRAFT_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function cleanDraftPayload(body = {}) {
  // Consent and marketing choices are not saved: the customer confirms them when they submit.
  const { consent, marketingOptIn, ...contact } = cleanContact(body.contact, { required: false });
  return {
    route: ROUTES.includes(body.route) ? body.route : 'guide',
    step: Number.isInteger(body.step) && body.step >= 0 && body.step < 50 ? body.step : 0,
    extended: Boolean(body.extended),
    answers: cleanAnswers(body.answers, library),
    narrative: cleanText(body.narrative, 8000),
    organized: cleanOrganized(body.organized, library),
    contact,
  };
}

const isLive = (draft) => draft && Date.parse(draft.expiresAt) > Date.now();

export async function createDraft(repo, body) {
  const now = new Date();
  const draft = {
    token: crypto.randomBytes(16).toString('hex'),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + DRAFT_TTL_MS).toISOString(),
    ...cleanDraftPayload(body),
  };
  await repo.createDraft(draft);
  return draft;
}

export async function getDraft(repo, token) {
  const draft = await repo.getDraft(assertToken(token));
  if (!isLive(draft)) throw new HttpError(404, 'Saved Discovery not found.');
  return draft;
}

export async function updateDraft(repo, token, body) {
  await getDraft(repo, token);
  const now = new Date();
  return repo.updateDraft(token, {
    ...cleanDraftPayload(body),
    updatedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + DRAFT_TTL_MS).toISOString(),
  });
}

// AI extraction of CRM Lead fields when OpenAI is configured; the rule-based organizer is
// the fallback, so the customer can always continue. Output goes through cleanOrganized
// either way, so only valid picklist values reach the review screen and the CRM.
export async function organizeText(text, { extract = extractLeadFields } = {}) {
  const clean = cleanText(text, 8000);
  if (clean.length < 10) throw new HttpError(422, 'Tell us a little more so we can organize it.');
  // Organized Lead fields plus `contact`: details about the writer for "How can we reach you?".
  const shape = ({ contact, ...fields }) => ({
    ...cleanOrganized(fields, library),
    contact: cleanSuggestedContact(contact),
  });
  if (config.chat.enabled) {
    try {
      return shape(await extract(clean, library));
    } catch (err) {
      console.error(`[organize] AI extraction failed, using rules: ${err.message}`);
    }
  }
  return shape(organize(clean));
}

export async function submitDiscovery(repo, body = {}) {
  const route = body.route;
  if (route !== 'guide' && route !== 'describe') throw new HttpError(422, 'Unknown Discovery route.');

  const data = {
    route,
    answers: route === 'guide' ? cleanAnswers(body.answers, library) : {},
    narrative: route === 'describe' ? cleanText(body.narrative, 8000) : '',
    organized: route === 'describe' ? cleanOrganized(body.organized, library) : null,
    contact: cleanContact(body.contact),
  };
  if (route === 'describe' && data.narrative.length < 10) {
    throw new HttpError(422, 'Please describe what you need.', { narrative: 'Tell us a little more.' });
  }
  data.readiness = readinessOf(data);

  return createSubmission(repo, data, library);
}
