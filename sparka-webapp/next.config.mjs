// The same headers helmet() set on the old Express API (helmet 8 defaults).
const API_SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self';base-uri 'self';font-src 'self' https: data:;form-action 'self';frame-ancestors 'self';img-src 'self' data:;object-src 'none';script-src 'self';script-src-attr 'none';style-src 'self' https: 'unsafe-inline';upgrade-insecure-requests",
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Origin-Agent-Cluster': '?1',
  'Referrer-Policy': 'no-referrer',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-DNS-Prefetch-Control': 'off',
  'X-Download-Options': 'noopen',
  'X-Frame-Options': 'SAMEORIGIN',
  'X-Permitted-Cross-Domain-Policies': 'none',
  'X-XSS-Protection': '0',
};

// Pages: no CSP (fonts, motion and Zoho links keep working). Slate already adds
// X-Frame-Options and X-Content-Type-Options to page responses, so they aren't repeated here.
const PAGE_SECURITY_HEADERS = {
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};

const toList = (headers) => Object.entries(headers).map(([key, value]) => ({ key, value }));

/** @type {import('next').NextConfig} */
export default {
  poweredByHeader: false,
  // Slate's hosted image optimizer fails (tested 2026-12-23); the site ships its own .webp sizes.
  images: { unoptimized: true },
  serverExternalPackages: ['zcatalyst-sdk-node'],
  async headers() {
    return [
      { source: '/api/:path*', headers: toList(API_SECURITY_HEADERS) },
      { source: '/((?!api/).*)', headers: toList(PAGE_SECURITY_HEADERS) },
    ];
  },
};
