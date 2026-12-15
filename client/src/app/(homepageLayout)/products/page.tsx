"use client";

import { Alert, ConfigProvider, Empty, Input, InputNumber, Pagination, Select } from "antd";
import frFR from "antd/locale/fr_FR";
import {
    ArrowRightOutlined,
    FilterOutlined,
    HomeOutlined,
    MobileOutlined,
    PhoneOutlined,
    SearchOutlined,
} from "@ant-design/icons";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useDebounced } from "@/redux/hooks";
import { useGetProductCategoriesQuery, useGetProductsQuery } from "@/redux/api/productsApi";
import { Product } from "@/types/products";
import styles from "./products.module.css";

const formatPrice = (price: number | string) =>
    new Intl.NumberFormat("fr-TN", { style: "currency", currency: "TND" }).format(Number(price));

export default function ProductsPage() {
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState<string>();
    const [condition, setCondition] = useState<"new" | "used">();
    const [availability, setAvailability] = useState<"true" | "false">();
    const [minPrice, setMinPrice] = useState<number>();
    const [maxPrice, setMaxPrice] = useState<number>();
    const [sortBy, setSortBy] = useState<"createdAt" | "price">("createdAt");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
    const [page, setPage] = useState(1);
    const searchTerm = useDebounced({ searchQuery: search, delay: 400 });
    const { data: categories = [], isLoading: categoriesLoading } = useGetProductCategoriesQuery();
    const query = {
        page,
        limit: 12,
        sortBy,
        sortOrder,
        ...(searchTerm && { searchTerm }),
        ...(category && { category }),
        ...(condition && { condition }),
        ...(availability && { available: availability }),
        ...(minPrice !== undefined && { minPrice }),
        ...(maxPrice !== undefined && { maxPrice }),
    };
    const { data, isLoading, isError } = useGetProductsQuery(query);
    const products = data?.data || [];
    const hasActiveFilters = Boolean(
        searchTerm || category || condition || availability || minPrice !== undefined || maxPrice !== undefined,
    );

    const updateFilter = (callback: () => void) => {
        callback();
        setPage(1);
    };

    const resetFilters = () => {
        setSearch("");
        setCategory(undefined);
        setCondition(undefined);
        setAvailability(undefined);
        setMinPrice(undefined);
        setMaxPrice(undefined);
        setPage(1);
    };

    return (
        <ConfigProvider locale={frFR}>
            <main className={styles.page}>
                <section className={styles.hero}>
                    <div className={`container ${styles.heroInner}`}>
                        <nav className={styles.breadcrumbs} aria-label="Fil d’Ariane">
                            <Link href="/">
                                <HomeOutlined aria-hidden="true" />
                                Accueil
                            </Link>
                            <span aria-hidden="true">/</span>
                            <span aria-current="page">Produits</span>
                        </nav>

                        <div className={styles.heroContent}>
                            <div className={styles.heroCopy}>
                                <span className={styles.eyebrow}>La boutique DONE TECH</span>
                                <h1>
                                    Le bon équipement,
                                    <span> au bon endroit.</span>
                                </h1>
                                <p>
                                    Smartphones, tablettes, ordinateurs et accessoires sélectionnés pour vous.
                                </p>
                            </div>
                            <div className={styles.heroContactPanel}>
                                <p>Besoin d’un conseil ?</p>
                                <a className={styles.heroContact} href="tel:+21652548570">
                                    <PhoneOutlined aria-hidden="true" />
                                    <strong>52 548 570</strong>
                                    <ArrowRightOutlined aria-hidden="true" />
                                </a>
                                <span>Notre équipe vous aide à choisir l’équipement adapté.</span>
                            </div>
                        </div>
                    </div>
                </section>

                <div className={`container ${styles.catalogue}`}>
                    <div className={styles.catalogueHeading}>
                        <div>
                            <span className={styles.sectionEyebrow}>Notre sélection</span>
                            <h2>Explorez le catalogue</h2>
                        </div>
                        <p>Choisissez votre prochain appareil en quelques clics.</p>
                    </div>

                    <div className={styles.catalogueLayout}>
                        <aside className={styles.filterPanel} aria-label="Filtres des produits">
                            <div className={styles.filterHeading}>
                                <div>
                                    <FilterOutlined aria-hidden="true" />
                                    <h2>Filtres</h2>
                                </div>
                                {hasActiveFilters && (
                                    <button type="button" onClick={resetFilters} className={styles.resetLink}>
                                        Effacer
                                    </button>
                                )}
                            </div>

                            <label className={styles.fieldLabel} htmlFor="product-search">Recherche</label>
                            <Input
                                id="product-search"
                                placeholder="Nom, marque ou modèle"
                                prefix={<SearchOutlined className={styles.searchIcon} />}
                                value={search}
                                onChange={(event) => updateFilter(() => setSearch(event.target.value))}
                                allowClear
                                className={styles.searchInput}
                            />

                            <label className={styles.fieldLabel} htmlFor="product-category">Catégorie</label>
                            <Select
                                id="product-category"
                                aria-label="Catégorie"
                                value={category}
                                onChange={(value) => updateFilter(() => setCategory(value))}
                                options={categories.map((item) => ({ value: item.slug, label: item.name }))}
                                loading={categoriesLoading}
                                allowClear
                                placeholder="Toutes les catégories"
                                className={styles.select}
                            />

                            <label className={styles.fieldLabel} htmlFor="product-condition">État</label>
                            <Select
                                id="product-condition"
                                aria-label="État du produit"
                                value={condition}
                                onChange={(value) => updateFilter(() => setCondition(value))}
                                options={[
                                    { value: "new", label: "Neuf" },
                                    { value: "used", label: "Occasion" },
                                ]}
                                allowClear
                                placeholder="Tous les états"
                                className={styles.select}
                            />

                            <label className={styles.fieldLabel} htmlFor="product-availability">Disponibilité</label>
                            <Select
                                id="product-availability"
                                aria-label="Disponibilité"
                                value={availability}
                                onChange={(value) => updateFilter(() => setAvailability(value))}
                                options={[
                                    { value: "true", label: "En stock" },
                                    { value: "false", label: "Indisponible" },
                                ]}
                                allowClear
                                placeholder="Toutes"
                                className={styles.select}
                            />

                            <span className={styles.fieldLabel}>Budget (TND)</span>
                            <div className={styles.priceRange}>
                                <InputNumber
                                    aria-label="Prix minimum"
                                    min={0}
                                    precision={3}
                                    controls={false}
                                    placeholder="Min."
                                    value={minPrice}
                                    onChange={(value) => updateFilter(() => setMinPrice(value ?? undefined))}
                                    className={styles.priceInput}
                                />
                                <span aria-hidden="true">—</span>
                                <InputNumber
                                    aria-label="Prix maximum"
                                    min={0}
                                    precision={3}
                                    controls={false}
                                    placeholder="Max."
                                    value={maxPrice}
                                    onChange={(value) => updateFilter(() => setMaxPrice(value ?? undefined))}
                                    className={styles.priceInput}
                                />
                            </div>
                        </aside>

                        <section className={styles.results} aria-label="Résultats du catalogue">
                            <div className={styles.resultsToolbar}>
                                <div className={styles.resultsCount}>
                                    <strong>
                                        {data ? data.meta.total : isLoading ? "…" : "0"}
                                    </strong>
                                    <span>{data?.meta.total === 1 ? "produit trouvé" : "produits trouvés"}</span>
                                </div>
                                <label className={styles.sortControl}>
                                    <span>Trier par</span>
                                    <Select
                                        aria-label="Trier les produits"
                                        value={`${sortBy}-${sortOrder}`}
                                        onChange={(value) => {
                                            const [field, order] = value.split("-") as ["createdAt" | "price", "asc" | "desc"];
                                            setSortBy(field);
                                            setSortOrder(order);
                                            setPage(1);
                                        }}
                                        options={[
                                            { value: "createdAt-desc", label: "Nouveautés" },
                                            { value: "price-asc", label: "Prix croissant" },
                                            { value: "price-desc", label: "Prix décroissant" },
                                        ]}
                                    />
                                </label>
                            </div>

                            {isError && (
                                <Alert
                                    type="error"
                                    showIcon
                                    message="Le catalogue est momentanément indisponible."
                                    description="Veuillez réessayer dans quelques instants."
                                />
                            )}

                            {isLoading && (
                                <div className={styles.productGrid}>
                                    {Array.from({ length: 6 }).map((_, index) => (
                                        <div className={styles.skeletonCard} key={index}>
                                            <div className={styles.skeletonImage} />
                                            <div className={styles.skeletonBody}>
                                                <div className={styles.skeletonLine} />
                                                <div className={styles.skeletonLineShort} />
                                                <div className={styles.skeletonPrice} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {!isLoading && !isError && products.length === 0 && (
                                <div className={styles.emptyState}>
                                    <Empty
                                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                                        description={
                                            hasActiveFilters
                                                ? "Aucun produit ne correspond à ces critères."
                                                : "Notre catalogue se prépare. Revenez bientôt découvrir nos produits."
                                        }
                                    />
                                    <div className={styles.emptyActions}>
                                        {hasActiveFilters && (
                                            <button type="button" className={styles.emptyReset} onClick={resetFilters}>
                                                Effacer les filtres
                                            </button>
                                        )}
                                        <a href="tel:+21652548570" className={styles.emptyContact}>
                                            <PhoneOutlined aria-hidden="true" />
                                            Nous contacter
                                        </a>
                                    </div>
                                </div>
                            )}

                            {!isLoading && !isError && products.length > 0 && (
                                <>
                                    <div className={styles.productGrid}>
                                        {products.map((product: Product) => (
                                            <ProductCard product={product} key={product.id} />
                                        ))}
                                    </div>
                                    <div className={styles.pagination}>
                                        <Pagination
                                            current={page}
                                            pageSize={12}
                                            total={data?.meta.total || 0}
                                            onChange={setPage}
                                            showSizeChanger={false}
                                        />
                                    </div>
                                </>
                            )}
                        </section>
                    </div>
                </div>
            </main>
        </ConfigProvider>
    );
}

function ProductCard({ product }: { product: Product }) {
    return (
        <article className={styles.productCard}>
            <Link
                href={`/products/${product.slug}`}
                className={styles.productLink}
                aria-label={`Voir le produit ${product.name}`}
            >
                <div className={styles.productImage}>
                    {product.images?.[0] ? (
                        <Image
                            src={product.images[0]}
                            alt={product.name}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 25vw"
                            className={styles.productImageContent}
                        />
                    ) : (
                        <div className={styles.imagePlaceholder}>
                            <MobileOutlined aria-hidden="true" />
                            <span>Image à venir</span>
                        </div>
                    )}
                    <span className={styles.conditionBadge}>
                        {product.condition === "new" ? "Neuf" : "Occasion"}
                    </span>
                    {product.stock <= 0 && <span className={styles.outOfStockBadge}>Épuisé</span>}
                </div>

                <div className={styles.productInfo}>
                    <span className={styles.productCategory}>{product.category?.name || "Produit"}</span>
                    <h3 className={styles.productName}>{product.name}</h3>
                    {(product.brand || product.model) && (
                        <p className={styles.productModel}>
                            {[product.brand, product.model].filter(Boolean).join(" · ")}
                        </p>
                    )}
                    <div className={styles.productFooter}>
                        <strong className={styles.productPrice}>{formatPrice(product.price)}</strong>
                        <span className={product.stock > 0 ? styles.stockAvailable : styles.stockUnavailable}>
                            {product.stock > 0 ? "En stock" : "Indisponible"}
                        </span>
                    </div>
                    <span className={styles.viewProduct}>
                        Découvrir <ArrowRightOutlined aria-hidden="true" />
                    </span>
                </div>
            </Link>
        </article>
    );
}
