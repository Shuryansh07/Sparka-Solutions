// Slate builds set VITE_API_BASE_URL to the AppSail URL; locally Vite proxies /api.
// Kept in its own module (no axios) so the always-loaded chat code can import it cheaply.
export const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
