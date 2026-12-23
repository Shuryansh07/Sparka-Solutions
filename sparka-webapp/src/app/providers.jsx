'use client';

import { MotionConfig } from 'motion/react';
import { useEffect } from 'react';
import { useChatStore } from '@/features/chat/store/chat.store';
import { useDiscoveryStore } from '@/features/discovery/store/discovery.store';

// Client-side root. Saved discovery answers and chat history load after the first render,
// so the server HTML and the first client render match (no hydration errors).
export default function Providers({ children }) {
  useEffect(() => {
    useDiscoveryStore.persist.rehydrate();
    useChatStore.persist.rehydrate();
  }, []);
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
