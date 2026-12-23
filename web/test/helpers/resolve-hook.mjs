import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SRC = new URL('../../src/', import.meta.url);
const EXTS = ['', '.js', '.jsx', '/index.js'];

export async function resolve(specifier, context, next) {
  let target = null;
  if (specifier.startsWith('@/')) target = new URL(specifier.slice(2), SRC);
  else if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL?.startsWith('file:'))
    target = new URL(specifier, context.parentURL);
  if (target) {
    const base = fileURLToPath(target);
    for (const ext of EXTS) {
      if (existsSync(base + ext) && (ext || /\.[cm]?jsx?$|\.json$/.test(base))) {
        return next(pathToFileURL(base + ext).href, context);
      }
    }
  }
  return next(specifier, context);
}
