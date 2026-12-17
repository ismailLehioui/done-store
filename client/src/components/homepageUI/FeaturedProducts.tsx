'use client';

import { Alert } from 'antd';
import { ArrowRightOutlined } from '@ant-design/icons';
import Link from 'next/link';
import { useGetProductsQuery } from '@/redux/api/productsApi';
import { ProductQuery } from '@/types/products';
import ProductCard from './ProductCard';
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
}: FeaturedProductsProps) => {
    const { data, isLoading, isError } = useGetProductsQuery({ page: 1, limit, ...query });
    const products = data?.data ?? [];

    if (hideWhenEmpty && !isLoading && !isError && products.length === 0) return null;

    return (
        <section
            className={`${styles.section} ${alt ? styles.sectionAlt : ''}`}
            id={id}
            aria-labelledby={`${id}-title`}
        >
            <div className={`container ${styles.container}`}>
                <header className={styles.heading}>
                    <div>
                        <span className={styles.eyebrow}>{eyebrow}</span>
                        <h2 id={`${id}-title`}>{title}</h2>
                    </div>
                    <Link href={href} className={styles.allProducts}>
                        {linkLabel}
                        <ArrowRightOutlined aria-hidden="true" />
                    </Link>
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
        </section>
    );
};

export default FeaturedProducts;
