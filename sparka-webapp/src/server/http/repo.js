import { config } from '../config/index.js';
import { createCatalystRepository } from '../repositories/catalyst.repository.js';
import { memoryRepository } from '../repositories/memory.repository.js';

// Slate (like AppSail) forwards the project's credentials as x-zc-* request headers;
// the Catalyst SDK only needs those, so a plain { headers } object stands in for Express's req.
export function getRepo(headers) {
  if (config.storeDriver !== 'catalyst') return memoryRepository;
  return createCatalystRepository({ headers: headers instanceof Headers ? Object.fromEntries(headers) : headers });
}
