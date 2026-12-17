'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useGetAnnouncementsQuery } from '@/redux/api/announcementsApi';
import { AnnouncementPlacement } from '@/types/announcements';
import styles from './SectionBanner.module.css';

/** Tall promo banner shown beside a product section; managed from /admin/announcements. Renders nothing when none is active. */
const SectionBanner = ({ placement }: { placement: AnnouncementPlacement }) => {
    const { data } = useGetAnnouncementsQuery(placement);
    const banner = data?.[0];
    if (!banner) return null;

    const external = banner.ctaLink && !banner.ctaLink.startsWith('/');
    const content = (
        <>
            <Image src={banner.image} alt="" fill sizes="(max-width: 900px) 100vw, 320px" className={styles.image} />
            <span className={styles.shade} aria-hidden="true" />
            {banner.badge && <span className={styles.badge}>{banner.badge}</span>}
            <span className={styles.text}>
                {banner.subtitle && <small>{banner.subtitle}</small>}
                <strong>{banner.title}</strong>
                {banner.ctaLink && <span className={styles.button}>{banner.ctaLabel || 'Profiter'}</span>}
            </span>
        </>
    );

    if (!banner.ctaLink) return <div className={styles.banner}>{content}</div>;
    return external ? (
        <a href={banner.ctaLink} className={styles.banner} target="_blank" rel="noreferrer">{content}</a>
    ) : (
        <Link href={banner.ctaLink} className={styles.banner}>{content}</Link>
    );
};

export default SectionBanner;
