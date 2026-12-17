import { ArrowRightOutlined, MobileOutlined } from '@ant-design/icons';
import Image from 'next/image';
import Link from 'next/link';
import { Product } from '@/types/products';
import { formatPrice, getActivePromo } from '@/utils/productPricing';
import { AddToCartButton, FavoriteButton } from './ShopButtons';
import styles from './FeaturedProducts.module.css';

const ProductCard = ({ product }: { product: Product }) => {
    const promo = getActivePromo(product);
    const inStock = product.stock > 0;

    return (
        <article className={styles.productCard}>
            <Link href={`/products/${product.slug}`} className={styles.productLink} aria-label={`Voir ${product.name}`}>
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
                    <span className={styles.condition}>{product.condition === 'new' ? 'Neuf' : 'Occasion'}</span>
                    {promo && <span className={styles.discountBadge}>-{promo.percent}%</span>}
                </div>
                <div className={styles.productInfo}>
                    <span className={styles.category}>{product.brand || product.category?.name || 'Produit'}</span>
                    <h3 className={styles.productName}>{product.name}</h3>
                    <div className={styles.productFooter}>
                        <div className={styles.priceGroup}>
                            <strong className={promo ? styles.promoPrice : undefined}>{formatPrice(product.price)}</strong>
                            {promo && <del>{formatPrice(promo.oldPrice)}</del>}
                        </div>
                        <span className={inStock ? undefined : styles.outOfStock}>{inStock ? 'En stock' : 'Épuisé'}</span>
                    </div>
                    <span className={styles.discover}>
                        Voir le produit
                        <ArrowRightOutlined aria-hidden="true" />
                    </span>
                </div>
            </Link>
            <FavoriteButton product={product} className={styles.favoriteButton} activeClassName={styles.favoriteActive} />
            <AddToCartButton product={product} className={styles.cartButton} label="Ajouter" />
        </article>
    );
};

export default ProductCard;
