// Same-origin by default: the Next.js app serves /api itself. Only the chat assistant lives on
// AppSail (it streams), so it has its own base URL, fixed at build time.
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || '/api';
export const CHAT_API_BASE = process.env.NEXT_PUBLIC_CHAT_API_BASE || API_BASE;
