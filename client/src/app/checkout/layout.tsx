import type { Metadata } from 'next';
import PublicFont from '@/components/UI/PublicFont';

export const metadata: Metadata = {
    title: 'DONE TECH | Commande',
    robots: { index: false, follow: false },
};

/** Checkout keeps a minimal frame (no shop navigation), like most online shops. */
export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
    return <PublicFont>{children}</PublicFont>;
}
