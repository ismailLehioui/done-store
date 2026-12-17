'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AppstoreOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons';
import Image from 'next/image';
import Link from 'next/link';
import { useGetProductCategoriesQuery } from '@/redux/api/productsApi';
import styles from './ShopByCategory.module.css';

const categoryOrder = ['smartphones', 'tablettes', 'pc-portables', 'mac', 'accessoires'];
const rank = (slug: string) => {
    const index = categoryOrder.indexOf(slug);
    return index < 0 ? categoryOrder.length : index;
};

/** "Nos catégories": manual horizontal scroller with category images and product counts. */
const ShopByCategory = () => {
    const { data = [], isLoading } = useGetProductCategoriesQuery();
    const categories = [...data].sort((first, second) => rank(first.slug) - rank(second.slug));
    const trackRef = useRef<HTMLDivElement>(null);
    const [canPrev, setCanPrev] = useState(false);
    const [canNext, setCanNext] = useState(false);

    const updateArrows = useCallback(() => {
        const track = trackRef.current;
        if (!track) return;
        setCanPrev(track.scrollLeft > 4);
        setCanNext(track.scrollLeft + track.clientWidth < track.scrollWidth - 4);
    }, []);

    useEffect(() => {
        updateArrows();
        window.addEventListener('resize', updateArrows);
        return () => window.removeEventListener('resize', updateArrows);
    }, [updateArrows, categories.length]);

    const scrollBy = (direction: 1 | -1) => {
        const track = trackRef.current;
        if (track) track.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: 'smooth' });
    };

    if (!isLoading && categories.length === 0) return null;

    return (
        <section className={styles.section} id="categories" aria-labelledby="categories-title">
            <div className={styles.container}>
                <header className={styles.heading}>
                    <h2 id="categories-title">Nos catégories</h2>
                    <div className={styles.arrows}>
                        <button type="button" onClick={() => scrollBy(-1)} disabled={!canPrev} aria-label="Catégories précédentes">
                            <LeftOutlined />
                        </button>
                        <button type="button" onClick={() => scrollBy(1)} disabled={!canNext} aria-label="Catégories suivantes">
                            <RightOutlined />
                        </button>
                    </div>
                </header>

                <div className={styles.track} ref={trackRef} onScroll={updateArrows}>
                    {isLoading
                        ? Array.from({ length: 6 }).map((_, index) => (
                            <div className={styles.card} key={index} aria-hidden="true">
                                <div className={`${styles.thumb} ${styles.skeleton}`} />
                            </div>
                        ))
                        : categories.map((category) => {
                            const count = category._count?.products ?? 0;
                            return (
                                <Link
                                    href={`/products?category=${encodeURIComponent(category.slug)}`}
                                    className={styles.card}
                                    key={category.id}
                                >
                                    <div className={styles.thumb}>
                                        {category.image ? (
                                            <Image
                                                src={category.image}
                                                alt=""
                                                fill
                                                sizes="(max-width: 600px) 42vw, 220px"
                                                className={styles.image}
                                            />
                                        ) : (
                                            <span className={styles.placeholder}>
                                                <AppstoreOutlined aria-hidden="true" />
                                            </span>
                                        )}
                                    </div>
                                    <strong className={styles.name}>{category.name}</strong>
                                    <span className={styles.count}>
                                        {count} {count > 1 ? 'produits' : 'produit'}
                                    </span>
                                </Link>
                            );
                        })}
                </div>
            </div>
        </section>
    );
};

export default ShopByCategory;
