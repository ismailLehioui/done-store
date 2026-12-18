import { Inter } from 'next/font/google';

/**
 * Clean typeface of the public site (not the dashboard), self-hosted by Next at build time.
 * Variable font: every weight is available.
 */
export const shopFont = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-shop' });
