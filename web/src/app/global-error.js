'use client';

// Last resort if the layout itself fails: the error screen without header and footer.
import RouteErrorPage from '@/features/not-found/RouteErrorPage';
import '@/styles/globals.css';

export default function GlobalError({ error }) {
  return (
    <html lang="en">
      <body>
        <RouteErrorPage error={error} />
      </body>
    </html>
  );
}
