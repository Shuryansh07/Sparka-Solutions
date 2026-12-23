import { Archivo, Geist } from 'next/font/google';
import SiteLayout from '@/shared/layout/SiteLayout';
import Providers from './providers';
import '@/styles/globals.css';

// Self-hosted at build time: no request to Google Fonts and no late font swap.
const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' });
const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://sparka-solution.onslate.com';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Sparka Solutions | The Right Technology. The Right Solution.',
    template: '%s | Sparka Solutions',
  },
  description:
    'Sparka Solutions - manufacturer-independent fleet products, technology and sourcing. The right technology. The right solution.',
  icons: { icon: { url: '/images/logo-mark.jpg', type: 'image/jpeg' } },
};

export const viewport = { themeColor: '#071b20', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${archivo.variable} ${geist.variable}`}>
      <body>
        <Providers>
          <SiteLayout>{children}</SiteLayout>
        </Providers>
      </body>
    </html>
  );
}
