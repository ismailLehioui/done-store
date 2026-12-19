"use client";

import { Alert, ConfigProvider, Empty } from "antd";
import frFR from "antd/locale/fr_FR";
import { MobileOutlined, PhoneOutlined, RightOutlined } from "@ant-design/icons";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useGetProductQuery, useGetProductUpgradesQuery } from "@/redux/api/productsApi";
import { Product } from "@/types/products";
import styles from "./product-detail.module.css";
import SimilarProducts from "@/components/homepageUI/SimilarProducts";
import { AddToCartButton, BuyNowButton, FavoriteButton } from "@/components/homepageUI/ShopButtons";

import { formatPrice, getActivePromo } from "@/utils/productPricing";
import { shopFont } from "@/utils/fonts";

export default function ProductDetailPage({ params }: { params: { slug: string } }) {
    const { data: product, isLoading, isError } = useGetProductQuery(params.slug);
    const [selectedImage, setSelectedImage] = useState(0);

    useEffect(() => {
        setSelectedImage(0);
    }, [params.slug]);

    return (
        <ConfigProvider locale={frFR}>
            <main className={`${styles.page} ${shopFont.className}`}>
                <div className={`container ${styles.container}`}>
                    <nav className={styles.breadcrumb} aria-label="Fil d’Ariane">
                        <Link href="/products">Boutique</Link>
                        {product?.category && (
                            <>
                                <span aria-hidden="true">/</span>
                                <Link href={`/products?category=${product.category.slug}`}>{product.category.name}</Link>
                            </>
                        )}
                        {product && (
                            <>
                                <span aria-hidden="true">/</span>
                                <span className={styles.breadcrumbCurrent}>{product.name}</span>
                            </>
                        )}
                    </nav>

                    {isLoading ? (
                        <div className={styles.loadingLayout} aria-label="Chargement du produit">
                            <div className={styles.loadingImage} />
                            <div className={styles.loadingInfo}>
                                <span />
                                <span />
                                <span />
                                <span />
                            </div>
                        </div>
                    ) : isError ? (
                        <Alert
                            className={styles.stateMessage}
                            type="error"
                            showIcon
                            message="Impossible de charger ce produit."
                            description="Vérifiez votre connexion ou revenez au catalogue."
                            action={<Link href="/products">Retour au catalogue</Link>}
                        />
                    ) : !product ? (
                        <div className={styles.stateMessage}>
                            <Empty description="Ce produit est introuvable ou n’est plus disponible." />
                            <Link href="/products" className={styles.backLink}>Voir le catalogue</Link>
                        </div>
                    ) : (
                        <ProductDetails
                            product={product}
                            selectedImage={selectedImage}
                            onSelectImage={setSelectedImage}
                        />
                    )}
                </div>
                {product && <SimilarProducts product={product} />}
            </main>
        </ConfigProvider>
    );
}

function ProductDetails({
    product,
    selectedImage,
    onSelectImage,
}: {
    product: Product;
    selectedImage: number;
    onSelectImage: (index: number) => void;
}) {
    const selectedSrc = product.images?.[selectedImage];
    const available = product.stock > 0;
    const promo = getActivePromo(product);
    const specs = [
        { label: "Marque", value: product.brand },
        { label: "Modèle", value: product.model },
        { label: "État", value: product.condition === "new" ? "Neuf" : "Occasion" },
        { label: "Catégorie", value: product.category?.name },
    ].filter((spec) => spec.value);

    return (
        <div className={styles.productLayout}>
            <section className={styles.gallery} aria-label={`Images de ${product.name}`}>
                <div className={styles.mainImage}>
                    {selectedSrc ? (
                        <Image
                            src={selectedSrc}
                            alt={product.name}
                            fill
                            priority
                            sizes="(max-width: 900px) 100vw, 50vw"
                            className={styles.mainImageContent}
                        />
                    ) : (
                        <div className={styles.imagePlaceholder}>
                            <MobileOutlined aria-hidden="true" />
                        </div>
                    )}
                    {promo && <span className={styles.discountBadge}>-{promo.percent} %</span>}
                </div>
                {product.images?.length > 1 && (
                    <div className={styles.thumbnails} aria-label="Choisir une image">
                        {product.images.map((src, index) => (
                            <button
                                type="button"
                                aria-label={`Afficher l’image ${index + 1}`}
                                aria-pressed={selectedImage === index}
                                onClick={() => onSelectImage(index)}
                                className={`${styles.thumbnail} ${selectedImage === index ? styles.thumbnailSelected : ""}`}
                                key={`${src}-${index}`}
                            >
                                <Image src={src} alt="" fill sizes="72px" className={styles.thumbnailImage} />
                            </button>
                        ))}
                    </div>
                )}
            </section>

            <section className={styles.details}>
                <p className={styles.eyebrow}>
                    {[product.brand, product.condition === "new" ? "Neuf" : "Occasion"].filter(Boolean).join(" · ")}
                </p>
                <h1 className={styles.productName}>{product.name}</h1>

                <div className={styles.priceRow}>
                    <span className={styles.price}>{formatPrice(product.price)}</span>
                    {promo && <del className={styles.oldPrice}>{formatPrice(promo.oldPrice)}</del>}
                </div>
                {promo?.endsAt && (
                    <p className={styles.promoEnds}>
                        Offre valable jusqu’au {promo.endsAt.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}
                    </p>
                )}

                <p className={`${styles.stockStatus} ${available ? styles.inStock : styles.outOfStock}`}>
                    <span className={styles.stockDot} aria-hidden="true" />
                    {available
                        ? product.stock <= 2 ? `Plus que ${product.stock} en stock` : "En stock"
                        : "Actuellement indisponible"}
                </p>

                <div className={styles.shopActions}>
                    <AddToCartButton product={product} className={styles.addToCart} />
                    <FavoriteButton product={product} className={styles.favorite} activeClassName={styles.favoriteActive} />
                </div>
                {available ? (
                    <BuyNowButton product={product} className={styles.orderButton} />
                ) : (
                    <a href="tel:+21652548570" className={styles.orderButton}>
                        <PhoneOutlined aria-hidden="true" />
                        Demander la disponibilité · 52 548 570
                    </a>
                )}

                <UpgradeOffer product={product} />

                {product.description && (
                    <div className={styles.section}>
                        <h2>Description</h2>
                        <p className={styles.description}>{product.description}</p>
                    </div>
                )}

                {specs.length > 0 && (
                    <div className={styles.section}>
                        <h2>Caractéristiques</h2>
                        <dl className={styles.specifications}>
                            {specs.map((spec) => (
                                <div key={spec.label}>
                                    <dt>{spec.label}</dt>
                                    <dd>{spec.value}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                )}
            </section>
        </div>
    );
}

/** Upsell: "Version supérieure" — a better product of the same brand, with the price difference. */
function UpgradeOffer({ product }: { product: Product }) {
    const { data: upgrades } = useGetProductUpgradesQuery(product.slug);
    if (!upgrades?.length) return null;

    return (
        <div className={styles.upgrade}>
            <p className={styles.upgradeTitle}>Envisagez la version supérieure</p>
            {upgrades.map((upgrade) => {
                const difference = Number(upgrade.price) - Number(product.price);
                return (
                    <Link key={upgrade.id} href={`/products/${upgrade.slug}`} className={styles.upgradeItem}>
                        <span className={styles.upgradeImage}>
                            {upgrade.images?.[0] ? (
                                <Image src={upgrade.images[0]} alt="" fill sizes="56px" className={styles.upgradeImageContent} />
                            ) : (
                                <MobileOutlined aria-hidden="true" />
                            )}
                        </span>
                        <span className={styles.upgradeText}>
                            <span className={styles.upgradeName}>{upgrade.name}</span>
                            <span className={styles.upgradePrice}>
                                {formatPrice(upgrade.price)}
                                <em>+{formatPrice(difference)}</em>
                            </span>
                        </span>
                        <RightOutlined className={styles.upgradeArrow} aria-hidden="true" />
                    </Link>
                );
            })}
        </div>
    );
}
