'use client';

import { Alert } from 'antd';
import { ArrowRightOutlined } from '@ant-design/icons';
import Link from 'next/link';
import { useGetAnnouncementsQuery } from '@/redux/api/announcementsApi';
import { useGetProductsQuery } from '@/redux/api/productsApi';
import { AnnouncementPlacement } from '@/types/announcements';
import { ProductQuery } from '@/types/products';
import ProductCard from './ProductCard';
import SectionBanner from './SectionBanner';
import styles from './FeaturedProducts.module.css';

interface FeaturedProductsProps {
    id?: string;
    eyebrow?: string;
    title?: string;
    href?: string;
    linkLabel?: string;
    query?: ProductQuery;
    limit?: number;
    alt?: boolean;
    /** Hide the whole section when the query returns no product (e.g. no running promotion). */
    hideWhenEmpty?: boolean;
    /** Optional promo banner beside the products, managed from the admin announcements page. */
    bannerPlacement?: AnnouncementPlacement;
    bannerSide?: 'left' | 'right';
}

const FeaturedProducts = ({
    id = 'featured-products',
    eyebrow = 'Disponibles en boutique',
    title = 'À découvrir maintenant',
    href = '/products',
    linkLabel = 'Tout le catalogue',
    query = { sortBy: 'createdAt', sortOrder: 'desc', available: 'true' },
    limit = 4,
    alt = false,
    hideWhenEmpty = false,
    bannerPlacement,
    bannerSide = 'left',
}: FeaturedProductsProps) => {
    const { data, isLoading, isError } = useGetProductsQuery({ page: 1, limit, ...query });
    const { data: banners } = useGetAnnouncementsQuery(bannerPlacement, { skip: !bannerPlacement });
    const hasBanner = Boolean(bannerPlacement && banners?.length);
    // The banner's own button already leads further: avoid a duplicate section link.
    const bannerHasButton = hasBanner && Boolean(banners?.[0]?.ctaLink);
    // With a banner the grid has 3 columns: keep full rows (8 → 6, 4 → 3).
    const visibleCount = hasBanner ? Math.max(3, Math.floor((limit * 3) / 4)) : limit;
    const products = (data?.data ?? []).slice(0, visibleCount);

    if (hideWhenEmpty && !isLoading && !isError && products.length === 0) return null;

    return (
        <section
            className={`${styles.section} ${alt ? styles.sectionAlt : ''}`}
            id={id}
            aria-labelledby={`${id}-title`}
        >
            <div
                className={`container ${styles.container} ${hasBanner ? styles.withBanner : ''} ${
                    hasBanner && bannerSide === 'right' ? styles.bannerRight : ''
                }`}
            >
                {hasBanner && bannerPlacement && (
                    <div className={styles.sideBanner}><SectionBanner placement={bannerPlacement} /></div>
                )}
                <div className={styles.content}>
                <header className={styles.heading}>
                    <div>
                        <span className={styles.eyebrow}>{eyebrow}</span>
                        <h2 id={`${id}-title`}>{title}</h2>
                    </div>
                    {!bannerHasButton && (
                        <Link href={href} className={styles.allProducts}>
                            {linkLabel}
                            <ArrowRightOutlined aria-hidden="true" />
                        </Link>
                    )}
                </header>

                {isError && (
                    <Alert type="error" showIcon message="Les produits ne sont pas disponibles pour le moment." />
                )}

                {isLoading && (
                    <div className={styles.productGrid} role="status" aria-label="Chargement des produits">
                        {Array.from({ length: limit }).map((_, index) => (
                            <div className={styles.skeletonCard} key={index}>
                                <div className={styles.skeletonImage} />
                                <div className={styles.skeletonBody}>
                                    <span />
                                    <span />
                                    <span />
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {!isLoading && !isError && products.length === 0 && (
                    <p className={styles.emptyState}>Aucun produit disponible pour le moment.</p>
                )}

                {!isLoading && !isError && products.length > 0 && (
                    <div className={styles.productGrid}>
                        {products.map((product) => <ProductCard product={product} key={product.id} />)}
                    </div>
                )}
                </div>
            </div>
        </section>
    );
};

export default FeaturedProducts;
