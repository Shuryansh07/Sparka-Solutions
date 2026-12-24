export const ROUTES = {
  guide: { path: '/discovery/guide', label: 'Guide Me', short: 'Guide Me' },
  describe: { path: '/discovery/describe', label: 'I’ll Tell You What I Need', short: 'Tell Us' },
  talk: { path: '/discovery/talk', label: 'Let’s Talk', short: 'Let’s Talk' },
};

export const FLEET_SIZES = ['1-4', '5-24', '25-99', '100-499', '500+'];
export const TIMINGS = ['Immediately', 'Within 30 days', '1-3 months', '3+ months', 'Just exploring'];
// Extra installation choice for the describe path. The other choices come from the question
// library, so they match what the backend maps onto the CRM Installation Preference field.
export const INSTALLATION_IN_NOTES = 'Mentioned in my notes';

// Step order, answer shape and wording are shared with the server (validation, CRM recap).
export {
  NOT_PROVIDED,
  OTHER,
  buildGuideSteps,
  formatAnswer,
  isEmptyValue,
  optionLabel,
  optionValue,
  otherApplicationOnly,
  questionFor,
  selectedApps,
  visibleAnswers,
  wordingFor,
} from '@/server/modules/discovery/answers.js';

// The options of one question in the management-approved library ([] until it loads).
export const optionsOf = (library, id) => (library?.questions.find((q) => q.id === id)?.options || []).map((o) => (typeof o === 'string' ? o : o.value));

// "Name, Company, email, phone" for review screens; empty parts are left out.
export const formatContact = (contact) =>
  [contact.name, contact.company, contact.email, contact.phone].filter(Boolean).join(', ');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^[0-9+().\-\s]{7,25}$/;

export function validateContact(contact) {
  const errors = {};
  if (!contact.name?.trim()) errors.name = 'Please tell us your name.';
  if (contact.email && !EMAIL.test(contact.email.trim())) errors.email = 'Enter a valid email address.';
  if (contact.phone && !PHONE.test(contact.phone.trim())) errors.phone = 'Enter a valid phone number.';
  if (!contact.email?.trim() && !contact.phone?.trim()) {
    errors.email = errors.email || 'Add an email or phone number so we can reach you.';
  }
  if (!contact.consent) errors.consent = 'Please confirm we may contact you about this request.';
  return errors;
}
