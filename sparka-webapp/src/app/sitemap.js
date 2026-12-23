const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://sparka-solution.onslate.com';
const ROUTES = ['/', '/solutions', '/discovery', '/discovery/guide', '/discovery/describe', '/discovery/talk', '/contact', '/privacy', '/terms'];

export default function sitemap() {
  return ROUTES.map((path) => ({ url: `${SITE_URL}${path}`, changeFrequency: 'monthly', priority: path === '/' ? 1 : 0.6 }));
}
