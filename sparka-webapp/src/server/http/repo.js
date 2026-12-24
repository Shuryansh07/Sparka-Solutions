import { createCatalystRepository } from '../repositories/catalyst.repository.js';

// Slate and AppSail forward the project's credentials as x-zc-* request headers; the Catalyst
// SDK needs only those. Their presence is how we know we run on Catalyst: locally they are
// missing, so there is no Data Store (rate limits are skipped) and no CRM product catalog.
const toObject = (headers) => (headers instanceof Headers ? Object.fromEntries(headers) : headers || {});

export function onCatalyst(headers) {
  return Boolean(toObject(headers)['x-zc-projectid']);
}

let factoryForTests = null;
// Tests swap in their own store (e.g. an in-process counter); pass null to restore.
export function setRepoForTests(factory) {
  factoryForTests = factory;
}

// The rate-limit store for one request, or null when not on Catalyst.
export function getRepo(headers) {
  if (factoryForTests) return factoryForTests();
  return onCatalyst(headers) ? createCatalystRepository({ headers: toObject(headers) }) : null;
}
