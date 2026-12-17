'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowRightOutlined, ThunderboltOutlined } from '@ant-design/icons';
import Link from 'next/link';
import { useGetAnnouncementsQuery } from '@/redux/api/announcementsApi';
import { useGetProductsQuery } from '@/redux/api/productsApi';
import { getActivePromo } from '@/utils/productPricing';
import ProductCard from './ProductCard';
import SectionBanner from './SectionBanner';
import styles from './HomeSections.module.css';
import cardStyles from './FeaturedProducts.module.css';

const pad = (value: number) => String(value).padStart(2, '0');

const getRemaining = (endsAt: number, now: number) => {
    const total = Math.max(0, endsAt - now);
    return {
        days: Math.floor(total / 86_400_000),
        hours: Math.floor(total / 3_600_000) % 24,
        minutes: Math.floor(total / 60_000) % 60,
        seconds: Math.floor(total / 1000) % 60,
    };
};

/** Shows promotions that have an end date, with a countdown to the one ending first. */
const FlashSale = () => {
    const { data } = useGetProductsQuery({ page: 1, limit: 24, onSale: 'true', sortBy: 'createdAt', sortOrder: 'desc' });
    const { data: banners } = useGetAnnouncementsQuery('flash-sale');
    const hasBanner = Boolean(banners?.length);
    const bannerHasButton = hasBanner && Boolean(banners?.[0]?.ctaLink);
    const [now, setNow] = useState<number | null>(null);

    useEffect(() => {
        setNow(Date.now());
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, []);

    const flashProducts = useMemo(() => (data?.data ?? [])
        .filter((product) => getActivePromo(product)?.endsAt)
        .sort((first, second) => new Date(first.promoEndsAt!).getTime() - new Date(second.promoEndsAt!).getTime())
        .slice(0, hasBanner ? 3 : 4), [data, hasBanner]);

    if (now === null || flashProducts.length === 0) return null;

    const endsAt = new Date(flashProducts[0].promoEndsAt!).getTime();
    const remaining = getRemaining(endsAt, now);
    const units = [
        { value: remaining.days, label: 'jours' },
        { value: remaining.hours, label: 'h' },
        { value: remaining.minutes, label: 'min' },
        { value: remaining.seconds, label: 's' },
    ];

    return (
        <section className={styles.flashSection} id="flash-sale" aria-labelledby="flash-sale-title">
            <div className={`${styles.container} ${hasBanner ? `${cardStyles.withBanner} ${cardStyles.bannerRight}` : ''}`}>
                {hasBanner && <div className={cardStyles.sideBanner}><SectionBanner placement="flash-sale" /></div>}
                <div className={cardStyles.content}>
                <header className={styles.flashHeader}>
                    <div>
                        <span className={styles.flashEyebrow}>
                            <ThunderboltOutlined aria-hidden="true" /> Vente flash
                        </span>
                        <h2 id="flash-sale-title">Dépêchez-vous, l’offre se termine bientôt</h2>
                    </div>
                    <div className={styles.countdown} role="timer" aria-label="Temps restant avant la fin de l’offre">
                        {units.map((unit) => (
                            <span className={styles.countdownUnit} key={unit.label}>
                                <strong>{pad(unit.value)}</strong>
                                <small>{unit.label}</small>
                            </span>
                        ))}
                    </div>
                    {!bannerHasButton && (
                        <Link href="/products?onSale=true" className={styles.flashLink}>
                            Toutes les offres <ArrowRightOutlined aria-hidden="true" />
                        </Link>
                    )}
                </header>
                <div className={cardStyles.productGrid}>
                    {flashProducts.map((product) => <ProductCard product={product} key={product.id} />)}
                </div>
                </div>
            </div>
        </section>
    );
};

export default FlashSale;
