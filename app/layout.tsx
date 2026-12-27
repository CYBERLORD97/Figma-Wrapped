import type { Metadata } from 'next';
import './globals.css';

// Configure this for self-hosted deployments so social crawlers receive absolute image URLs.
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://figma-wrapped-silk.vercel.app');
const title = 'Figma Wrapped — A year in pixels';
const description = 'Turn the Figma files you choose into a playful, personal recap of your year in design.';
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  openGraph: { title, description, type: 'website', siteName: 'Figma Wrapped' },
  twitter: { card: 'summary_large_image', title, description },
};
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html> }
