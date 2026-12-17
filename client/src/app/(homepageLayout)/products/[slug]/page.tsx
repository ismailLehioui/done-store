"use client";

import { Alert, ConfigProvider, Empty } from "antd";
import frFR from "antd/locale/fr_FR";
import { ArrowLeftOutlined, CheckCircleOutlined, PhoneOutlined } from "@ant-design/icons";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useGetProductQuery } from "@/redux/api/productsApi";
import { Product } from "@/types/products";
import styles from "./product-detail.module.css";
import SimilarProducts from "@/components/homepageUI/SimilarProducts";
import { AddToCartButton, FavoriteButton } from "@/components/homepageUI/ShopButtons";

import { formatPrice, getActivePromo } from "@/utils/productPricing";

export default function ProductDetailPage({ params }: { params: { slug: string } }) {
    const { data: product, isLoading, isError } = useGetProductQuery(params.slug);
    const [selectedImage, setSelectedImage] = useState(0);

    useEffect(() => {
        setSelectedImage(0);
    }, [params.slug]);

    return (
        <ConfigProvider locale={frFR}>
            <main className={styles.page}>
                <div className={`container ${styles.container}`}>
                    <nav className={styles.breadcrumb} aria-label="Fil d’Ariane">
                        <Link href="/products">
                            <ArrowLeftOutlined aria-hidden="true" />
                            Retour au catalogue
                        </Link>
                        {product?.category?.name && (
                            <>
                                <span aria-hidden="true">/</span>
                                <span>{product.category.name}</span>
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
                            sizes="(max-width: 800px) 100vw, 52vw"
                            className={styles.mainImageContent}
                        />
                    ) : (
                        <div className={styles.imagePlaceholder}>
                            <span className={styles.placeholderIcon}>DT</span>
                            <span>Image bientôt disponible</span>
                        </div>
                    )}
                    <span className={styles.imageCount}>
                        {product.images?.length ? `${selectedImage + 1} / ${product.images.length}` : "DONE TECH"}
                    </span>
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
                                <Image
                                    src={src}
                                    alt=""
                                    fill
                                    sizes="76px"
                                    className={styles.thumbnailImage}
                                />
                            </button>
                        ))}
                    </div>
                )}
            </section>

            <section className={styles.details}>
                <div className={styles.productLabels}>
                    {product.category?.name && <span className={styles.categoryBadge}>{product.category.name}</span>}
                    <span className={styles.conditionBadge}>
                        {product.condition === "new" ? "Neuf" : "Occasion"}
                    </span>
                </div>

                <h1 className={styles.productName}>{product.name}</h1>
                {(product.brand || product.model) && (
                    <p className={styles.productModel}>
                        {[product.brand, product.model].filter(Boolean).join(" · ")}
                    </p>
                )}

                <div className={styles.pricePanel}>
                    <span>{promo ? `Promo -${promo.percent}%` : "Prix"}</span>
                    <strong className={promo ? styles.promoPrice : undefined}>{formatPrice(product.price)}</strong>
                    {promo && <del className={styles.oldPrice}>{formatPrice(promo.oldPrice)}</del>}
                    {promo?.endsAt && (
                        <small className={styles.promoEnds}>
                            Jusqu’au {promo.endsAt.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}
                        </small>
                    )}
                </div>

                <div className={`${styles.stockStatus} ${available ? styles.inStock : styles.outOfStock}`}>
                    <CheckCircleOutlined aria-hidden="true" />
                    <span>
                        {available ? `${product.stock} ${product.stock === 1 ? "unité disponible" : "unités disponibles"}` : "Actuellement indisponible"}
                    </span>
                </div>

                <div className={styles.descriptionBlock}>
                    <h2>Description</h2>
                    <p>{product.description}</p>
                </div>

                <dl className={styles.specifications}>
                    {product.brand && (
                        <>
                            <dt>Marque</dt>
                            <dd>{product.brand}</dd>
                        </>
                    )}
                    {product.model && (
                        <>
                            <dt>Modèle</dt>
                            <dd>{product.model}</dd>
                        </>
                    )}
                    <dt>État</dt>
                    <dd>{product.condition === "new" ? "Neuf" : "Occasion"}</dd>
                    {product.category?.name && (
                        <>
                            <dt>Catégorie</dt>
                            <dd>{product.category.name}</dd>
                        </>
                    )}
                </dl>

                <div className={styles.shopActions}>
                    <AddToCartButton product={product} className={styles.addToCart} />
                    <FavoriteButton product={product} className={styles.favorite} activeClassName={styles.favoriteActive} />
                </div>

                <div className={styles.orderPanel}>
                    <a href="tel:+21652548570" className={styles.orderButton}>
                        <PhoneOutlined aria-hidden="true" />
                        {available ? "Appeler pour commander" : "Demander la disponibilité"}
                        <span>52 548 570</span>
                    </a>
                    <p>Commande et renseignements directement par téléphone.</p>
                </div>
            </section>
        </div>
    );
}
