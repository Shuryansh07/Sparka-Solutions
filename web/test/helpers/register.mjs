// Lets node:test import app modules the way Next resolves them: the `@/` alias and
// extensionless relative imports.
import { register } from 'node:module';
register('./resolve-hook.mjs', import.meta.url);
