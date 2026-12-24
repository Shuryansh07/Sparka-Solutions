import { config } from '../../config/index.js';
import { HttpError } from '../../core/http-error.js';
import { cleanContact, cleanText } from '../../core/validation.js';
import { createSubmission } from '../submissions/submission.service.js';
import { extractLeadFields } from './lead-extractor.service.js';
import { organize } from './summarizer.service.js';
import { cleanAnswers, cleanOrganized, cleanSuggestedContact } from './discovery.validation.js';
// A JSON import (not a file read) so Next and esbuild bundle it with the code.
import questionLibrary from './data/question-library.json' with { type: 'json' };

export const library = questionLibrary;

// Research can begin once we know the application and the goal; quoting always needs a
// human consultation first.
export function readinessOf({ route, answers, narrative, organized }) {
  const hasArea =
    answers?.applications?.status === 'answered' || (route === 'describe' && organized?.interests?.length);
  const hasGoal = answers?.objective?.status === 'answered' || (route === 'describe' && narrative);
  return hasArea && hasGoal ? 'Research ready' : 'Discovery incomplete';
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

export async function submitDiscovery(body = {}) {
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

  return createSubmission(data, library);
}
