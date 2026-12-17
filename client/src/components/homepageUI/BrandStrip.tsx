import Link from 'next/link';
import styles from './HomeSections.module.css';

// Update this list to match the brands actually sold in the shop.
const brands = ['Apple', 'Samsung', 'Xiaomi', 'Oppo', 'Huawei', 'Honor', 'Realme', 'Infinix'];

const BrandStrip = () => (
    <section className={styles.brandSection} aria-labelledby="brands-title">
        <div className={styles.container}>
            <h2 id="brands-title" className={styles.smallTitle}>Nos marques</h2>
            <nav className={styles.brandGrid} aria-label="Marques">
                {brands.map((brand) => (
                    <Link
                        key={brand}
                        href={`/products?searchTerm=${encodeURIComponent(brand)}`}
                        className={styles.brand}
                    >
                        {brand}
                    </Link>
                ))}
            </nav>
        </div>
    </section>
);

export default BrandStrip;
