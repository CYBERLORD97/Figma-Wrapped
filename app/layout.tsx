import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Figma Wrapped — A year in pixels', description: 'Your creative year, documented.' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html> }
