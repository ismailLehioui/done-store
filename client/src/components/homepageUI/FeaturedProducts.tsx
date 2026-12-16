'use client';

import { Alert } from 'antd';
import { ArrowRightOutlined, MobileOutlined } from '@ant-design/icons';
import Image from 'next/image';
import Link from 'next/link';
import { useGetProductsQuery } from '@/redux/api/productsApi';
import { Product } from '@/types/products';
import styles from './FeaturedProducts.module.css';

const formatPrice = (price: number | string) =>
    new Intl.NumberFormat('fr-TN', { style: 'currency', currency: 'TND' }).format(Number(price));

const FeaturedProducts = () => {
    const { data, isLoading, isError } = useGetProductsQuery({
        page: 1,
        limit: 4,
        sortBy: 'createdAt',
        sortOrder: 'desc',
        available: 'true',
    });
    const products = data?.data ?? [];

    return (
        <section className={styles.section} aria-labelledby="featured-products-title">
            <div className={`container ${styles.container}`}>
                <header className={styles.heading}>
                    <div>
                        <span className={styles.eyebrow}>Disponibles en boutique</span>
                        <h2 id="featured-products-title">À découvrir maintenant</h2>
                    </div>
                    <Link href="/products" className={styles.allProducts}>
                        Tout le catalogue
                        <ArrowRightOutlined aria-hidden="true" />
                    </Link>
                </header>

                {isError && (
                    <Alert
                        type="error"
                        showIcon
                        message="Les produits ne sont pas disponibles pour le moment."
                    />
                )}

                {isLoading && (
                    <div className={styles.productGrid} role="status" aria-label="Chargement des produits">
                        {Array.from({ length: 4 }).map((_, index) => (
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
                        {products.map((product: Product) => (
                            <article className={styles.productCard} key={product.id}>
                                <Link
                                    href={`/products/${product.slug}`}
                                    className={styles.productLink}
                                    aria-label={`Voir ${product.name}`}
                                >
                                    <div className={styles.productImage}>
                                        {product.images?.[0] ? (
                                            <Image
                                                src={product.images[0]}
                                                alt={product.name}
                                                fill
                                                sizes="(max-width: 600px) 50vw, (max-width: 900px) 33vw, 25vw"
                                                className={styles.image}
                                            />
                                        ) : (
                                            <div className={styles.imagePlaceholder}>
                                                <MobileOutlined aria-hidden="true" />
                                            </div>
                                        )}
                                        <span className={styles.condition}>
                                            {product.condition === 'new' ? 'Neuf' : 'Occasion'}
                                        </span>
                                    </div>
                                    <div className={styles.productInfo}>
                                        <span className={styles.category}>{product.category?.name || 'Produit'}</span>
                                        <h3 className={styles.productName}>{product.name}</h3>
                                        <div className={styles.productFooter}>
                                            <strong>{formatPrice(product.price)}</strong>
                                            <span>En stock</span>
                                        </div>
                                        <span className={styles.discover}>
                                            Voir le produit
                                            <ArrowRightOutlined aria-hidden="true" />
                                        </span>
                                    </div>
                                </Link>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
};

export default FeaturedProducts;
