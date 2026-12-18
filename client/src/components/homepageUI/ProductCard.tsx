import { MobileOutlined } from '@ant-design/icons';
import { Inter } from 'next/font/google';
import Image from 'next/image';
import Link from 'next/link';
import { Product } from '@/types/products';
import { formatPrice, getActivePromo } from '@/utils/productPricing';
import { AddToCartButton, FavoriteButton } from './ShopButtons';
import styles from './FeaturedProducts.module.css';

/** Thin, clean typeface for product cards (self-hosted by Next at build time). */
const cardFont = Inter({ subsets: ['latin'], weight: ['400', '500'], display: 'swap' });

/** Below this, the card warns that stock is running out. */
const LOW_STOCK = 2;

/** Minimal product card: large image with heart / cart / promo on it, then name and price. */
const ProductCard = ({ product }: { product: Product }) => {
    const promo = getActivePromo(product);
    const inStock = product.stock > 0;
    const lowStock = inStock && product.stock <= LOW_STOCK;
    const href = `/products/${product.slug}`;

    return (
        <article className={`${styles.productCard} ${cardFont.className}`}>
            <div className={styles.productMedia}>
                <Link href={href} className={styles.productImage} aria-label={`Voir ${product.name}`}>
                    {product.images?.[0] ? (
                        <Image
                            src={product.images[0]}
                            alt={product.name}
                            fill
                            sizes="(max-width: 600px) 50vw, (max-width: 900px) 33vw, 25vw"
                            className={styles.image}
                        />
                    ) : (
                        <span className={styles.imagePlaceholder}>
                            <MobileOutlined aria-hidden="true" />
                        </span>
                    )}
                </Link>
                <div className={styles.badges}>
                    {promo && <span className={styles.discountBadge}>-{promo.percent} %</span>}
                    {product.condition !== 'new' && <span className={styles.condition}>Occasion</span>}
                </div>
                <FavoriteButton product={product} className={styles.favoriteButton} activeClassName={styles.favoriteActive} />
                <AddToCartButton product={product} className={styles.cartButton} label="Ajouter au panier" iconOnly />
            </div>
            <Link href={href} className={styles.productInfo}>
                <h3 className={styles.productName}>{product.name}</h3>
                <div className={styles.productFooter}>
                    <span className={styles.price}>{formatPrice(product.price)}</span>
                    {promo && <del className={styles.oldPrice}>{formatPrice(promo.oldPrice)}</del>}
                </div>
                {!inStock && <span className={styles.stockNote}>Épuisé</span>}
                {lowStock && <span className={styles.stockNote}>Plus que {product.stock} en stock</span>}
            </Link>
        </article>
    );
};

export default ProductCard;
