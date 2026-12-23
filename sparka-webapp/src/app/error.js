'use client';

// A failing page shows the error screen inside the normal header and footer.
import RouteErrorPage from '@/features/not-found/RouteErrorPage';

export default function Error({ error }) {
  return <RouteErrorPage error={error} />;
}
