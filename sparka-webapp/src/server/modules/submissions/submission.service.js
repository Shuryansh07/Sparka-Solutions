import crypto from 'node:crypto';
import { syncSubmissionToCrm } from '../../integrations/zoho-crm/crm.service.js';
import { HttpError } from '../../core/http-error.js';
import { answerNotes, formatAnswer, selectedApps, wordingFor } from '../discovery/answers.js';

const ROUTE_LABEL = {
  guide: 'Guide Me',
  describe: "I'll Tell You What I Need",
  talk: "Let's Talk",
  chat: 'Chat Assistant',
};

// Version of the consent wording shown on the website forms. Bump it whenever that wording
// changes, so every Lead records exactly which text the customer agreed to.
export const CONSENT_WORDING = 'v1 (2026-12)';

function newReference() {
  return `SPK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

// Plain-text recap shared by the confirmation screen and the CRM note.
export function buildHeard(
  { route, answers = {}, narrative, organized, talk, chat, contact, readiness, createdAt },
  library
) {
  const lines = [`Route: ${ROUTE_LABEL[route]}`];
  if (readiness) lines.push(`Readiness: ${readiness}`);

  if (route === 'guide') {
    const apps = selectedApps(library, answers);
    for (const q of library.questions) {
      if (!answers[q.id]) continue;
      const text = formatAnswer(q, answers[q.id], library);
      // Per-application answers span several lines; indent them under the question.
      lines.push(text.includes('\n') ? `${wordingFor(q, apps).prompt}\n  ${text.replace(/\n/g, '\n  ')}` : `${wordingFor(q, apps).prompt} ${text}`);
    }
  }
  if (route === 'describe') {
    lines.push(`In their words: ${narrative}`);
    if (organized?.interests?.length) lines.push(`Areas: ${organized.interests.join(', ')}`);
    if (organized?.fleetSize) lines.push(`Fleet size: ${organized.fleetSize}`);
    if (organized?.timing) lines.push(`Timing: ${organized.timing}`);
    if (organized?.installation) lines.push(`Installation: ${organized.installation}`);
  }
  if (route === 'chat') {
    if (chat?.summary) lines.push(`Summary: ${chat.summary}`);
    if (chat?.skus?.length) lines.push(`Products discussed: ${chat.skus.join(', ')}`);
  }
  if (route === 'talk') {
    if (talk?.method) lines.push(`Preferred: ${talk.method}`);
    if (talk?.topic) lines.push(`Topic: ${talk.topic}`);
  }

  lines.push(
    `Contact: ${[contact.name, contact.company, contact.email, contact.phone].filter(Boolean).join(' | ')}`
  );
  if (contact.location) lines.push(`Location: ${contact.location}`);
  if (contact.bestTime) lines.push(`Best time: ${contact.bestTime}`);
  // Consent and marketing are recorded separately, with the wording version and the time.
  const consented = route === 'chat' || contact.consent;
  lines.push(
    `Consent to contact about this request: ${
      consented ? `Yes (${ROUTE_LABEL[route]}, wording ${CONSENT_WORDING}, ${createdAt})` : 'No'
    }`
  );
  lines.push(`Marketing opt-in: ${contact.marketingOptIn ? 'Yes' : 'No'}`);
  return lines;
}

// Leads go straight to Zoho CRM through the Web-to-Lead form; nothing is kept in the
// Data Store. If Zoho does not take the lead, the customer is told so they can try again.
export async function createSubmission(data, library) {
  const createdAt = new Date().toISOString();
  const submission = {
    reference: newReference(),
    createdAt,
    ...data,
    consent: {
      contact: data.route === 'chat' || data.contact.consent === true,
      marketingOptIn: data.contact.marketingOptIn === true,
      wording: CONSENT_WORDING,
      at: createdAt,
    },
    heard: buildHeard({ ...data, createdAt }, library),
    // Other / I'm not sure text and project locations, for their own CRM fields.
    notes: data.route === 'guide' ? answerNotes(library, data.answers) : null,
  };

  const sync = await syncSubmissionToCrm(submission);
  if (sync.status === 'failed') {
    throw new HttpError(424, "We couldn't send your request right now. Please try again in a moment.");
  }
  return { ...submission, crm: sync };
}

export const publicReceipt = (s) => ({
  reference: s.reference,
  route: s.route,
  createdAt: s.createdAt,
  heard: s.heard,
  readiness: s.readiness || null,
});
