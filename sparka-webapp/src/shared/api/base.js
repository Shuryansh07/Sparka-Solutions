// Same-origin: the Next.js app serves /api itself. The chat assistant lives on AppSail (it
// streams); its address comes from /api/chat-config at runtime (see features/chat/api).
export const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || '/api';
