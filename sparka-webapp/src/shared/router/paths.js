// Pure helpers behind the React Router compat layer (kept free of Next imports so tests run in Node).
export function isActivePath(pathname, to, end = false) {
  const target = splitTo(to).pathname || '/';
  if (pathname === target) return true;
  if (end || target === '/') return false;
  return pathname.startsWith(target.endsWith('/') ? target : `${target}/`);
}

export function splitTo(to) {
  const i = to.indexOf('#');
  return i === -1 ? { pathname: to, hash: '' } : { pathname: to.slice(0, i), hash: to.slice(i) };
}
