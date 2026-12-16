'use client';

import {
    ArrowRightOutlined,
    PhoneOutlined,
} from '@ant-design/icons';
import Link from 'next/link';
import { useGetProductCategoriesQuery } from '@/redux/api/productsApi';
import { ProductCategory } from '@/types/products';
import styles from './ShopByCategory.module.css';

const defaultCategories: ProductCategory[] = [
    { id: 'smartphones', name: 'Smartphones', slug: 'smartphones', isActive: true },
    { id: 'tablettes', name: 'Tablettes', slug: 'tablettes', isActive: true },
    { id: 'pc-portables', name: 'PC portables', slug: 'pc-portables', isActive: true },
    { id: 'mac', name: 'Mac', slug: 'mac', isActive: true },
    { id: 'accessoires', name: 'Accessoires', slug: 'accessoires', isActive: true },
];

const categoryOrder = ['smartphones', 'tablettes', 'pc-portables', 'mac', 'accessoires'];

const ShopByCategory = () => {
    const { data } = useGetProductCategoriesQuery();
    const availableCategories = data?.length ? data : defaultCategories;
    const categories = [...availableCategories].sort((first, second) => {
        const firstOrder = categoryOrder.indexOf(first.slug);
        const secondOrder = categoryOrder.indexOf(second.slug);
        return (firstOrder < 0 ? categoryOrder.length : firstOrder) -
            (secondOrder < 0 ? categoryOrder.length : secondOrder);
    });

    return (
        <section className={styles.section} id="categories" aria-labelledby="categories-title">
            <div className={styles.container}>
                <header className={styles.heading}>
                    <div>
                        <span className={styles.eyebrow}>La boutique DONE TECH</span>
                        <h2 id="categories-title">Que recherchez-vous ?</h2>
                        <p>Accédez directement aux produits qui vous intéressent.</p>
                    </div>
                    <Link href="/products" className={styles.allProducts}>
                        Tout le catalogue
                        <ArrowRightOutlined aria-hidden="true" />
                    </Link>
                </header>

                <nav className={styles.categoryGrid} aria-label="Catégories de produits">
                    {categories.map((category) => (
                        <Link
                            href={`/products?category=${encodeURIComponent(category.slug)}`}
                            className={styles.categoryCard}
                            key={category.id}
                        >
                            <span className={styles.categoryText}>
                                <strong>{category.name}</strong>
                                {category.description && <span>{category.description}</span>}
                            </span>
                            <ArrowRightOutlined className={styles.categoryArrow} aria-hidden="true" />
                        </Link>
                    ))}
                </nav>

                <div className={styles.trustBar}>
                    <div className={styles.trustMessage}>
                        <strong>Besoin d’un conseil avant de choisir ?</strong>
                        <span>Contactez directement notre équipe à Sahloul.</span>
                    </div>
                    <a href="tel:+21652548570" className={styles.callLink}>
                        <PhoneOutlined aria-hidden="true" />
                        +216 52 548 570
                    </a>
                </div>
            </div>
        </section>
    );
};

export default ShopByCategory;
