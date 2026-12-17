'use client';

import { ArrowRightOutlined } from '@ant-design/icons';
import Link from 'next/link';
import { useGetProductsQuery } from '@/redux/api/productsApi';
import { Product } from '@/types/products';
import ProductCard from './ProductCard';
import styles from './FeaturedProducts.module.css';

const MAX_ITEMS = 4;

/** Other published products from the same category, shown under a product's details. */
const SimilarProducts = ({ product }: { product: Product }) => {
    const categorySlug = product.category?.slug;
    const { data, isLoading } = useGetProductsQuery(
        { page: 1, limit: MAX_ITEMS + 1, category: categorySlug, sortBy: 'createdAt', sortOrder: 'desc' },
        { skip: !categorySlug },
    );
    const similar = (data?.data ?? []).filter((item) => item.id !== product.id).slice(0, MAX_ITEMS);

    if (!categorySlug || (!isLoading && similar.length === 0)) return null;

    return (
        <section className={styles.section} aria-labelledby="similar-products-title">
            <div className={`container ${styles.container}`}>
                <header className={styles.heading}>
                    <div>
                        <span className={styles.eyebrow}>{product.category.name}</span>
                        <h2 id="similar-products-title">Produits similaires</h2>
                    </div>
                    <Link href={`/products?category=${encodeURIComponent(categorySlug)}`} className={styles.allProducts}>
                        Voir la catégorie
                        <ArrowRightOutlined aria-hidden="true" />
                    </Link>
                </header>
                {isLoading ? (
                    <div className={styles.productGrid} role="status" aria-label="Chargement des produits similaires">
                        {Array.from({ length: MAX_ITEMS }).map((_, index) => (
                            <div className={styles.skeletonCard} key={index}>
                                <div className={styles.skeletonImage} />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className={styles.productGrid}>
                        {similar.map((item) => <ProductCard product={item} key={item.id} />)}
                    </div>
                )}
            </div>
        </section>
    );
};

export default SimilarProducts;
