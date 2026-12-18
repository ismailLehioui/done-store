'use client';

import { useEffect } from 'react';
import { shopFont } from '@/utils/fonts';

/**
 * Applies the public-site font (Inter) to its children and, while mounted, to <body>
 * so drawers, dropdowns and messages opened in portals use it too. The dashboard is untouched.
 */
const PublicFont = ({ children }: { children: React.ReactNode }) => {
    useEffect(() => {
        document.body.classList.add('public-site', shopFont.variable);
        return () => document.body.classList.remove('public-site', shopFont.variable);
    }, []);

    return <div className={`public-site ${shopFont.variable}`}>{children}</div>;
};

export default PublicFont;
