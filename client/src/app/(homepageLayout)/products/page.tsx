"use client";

import { Alert, ConfigProvider, Empty, InputNumber, Pagination, Select, Slider } from "antd";
import frFR from "antd/locale/fr_FR";
import {
    ArrowRightOutlined,
    FilterOutlined,
    MobileOutlined,
    PhoneOutlined,
} from "@ant-design/icons";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebounced } from "@/redux/hooks";
import { useGetProductCategoriesQuery, useGetProductsQuery } from "@/redux/api/productsApi";
import { Product } from "@/types/products";
import styles from "./products.module.css";

import { formatPrice, getActivePromo } from "@/utils/productPricing";

export default function ProductsPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const queryCategory = searchParams.get("category");
    const querySearch = searchParams.get("searchTerm");
    const onSale = searchParams.get("onSale") === "true";
    const queryMinPrice = searchParams.get("minPrice");
    const queryMaxPrice = searchParams.get("maxPrice");
    const [search, setSearch] = useState("");
    const [filtersOpen, setFiltersOpen] = useState(false);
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

    useEffect(() => {
        setCategory(queryCategory || undefined);
        setPage(1);
    }, [queryCategory]);

    // price range coming from the mobile filters drawer
    useEffect(() => {
        setMinPrice(queryMinPrice ? Number(queryMinPrice) : undefined);
        setMaxPrice(queryMaxPrice ? Number(queryMaxPrice) : undefined);
        setPage(1);
    }, [queryMinPrice, queryMaxPrice]);

    useEffect(() => {
        setSearch(querySearch || "");
        setPage(1);
    }, [querySearch]);

    const query = {
        page,
        limit: 12,
        sortBy,
        sortOrder,
        ...(searchTerm && { searchTerm }),
        ...(category && { category }),
        ...(condition && { condition }),
        ...(availability && { available: availability }),
        ...(onSale && { onSale: "true" as const }),
        ...(minPrice !== undefined && { minPrice }),
        ...(maxPrice !== undefined && { maxPrice }),
    };
    const { data, isLoading, isError } = useGetProductsQuery(query);
    const products = data?.data || [];
    const hasActiveFilters = Boolean(
        searchTerm || category || condition || availability || onSale || minPrice !== undefined || maxPrice !== undefined,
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
        router.replace("/products", { scroll: false });
    };

    // Highest published price bounds the price slider.
    const { data: priciest } = useGetProductsQuery({ page: 1, limit: 1, sortBy: "price", sortOrder: "desc" });
    const priceCeiling = Math.ceil(Number(priciest?.data?.[0]?.price ?? 10000));
    const [priceDraft, setPriceDraft] = useState<[number, number]>([0, priceCeiling]);

    useEffect(() => {
        setPriceDraft([minPrice ?? 0, maxPrice ?? priceCeiling]);
    }, [minPrice, maxPrice, priceCeiling]);

    const applyPrice = () => {
        const [low, high] = priceDraft;
        const params = new URLSearchParams(window.location.search);
        if (low > 0) params.set("minPrice", String(low)); else params.delete("minPrice");
        if (high < priceCeiling) params.set("maxPrice", String(high)); else params.delete("maxPrice");
        const queryString = params.toString();
        router.replace(queryString ? `/products?${queryString}` : "/products", { scroll: false });
    };

    const updateCategory = (value?: string) => {
        setCategory(value);
        setPage(1);
        const params = new URLSearchParams(window.location.search);
        if (value) {
            params.set("category", value);
        } else {
            params.delete("category");
        }
        const queryString = params.toString();
        router.replace(queryString ? `/products?${queryString}` : "/products", { scroll: false });
    };

    return (
        <ConfigProvider locale={frFR}>
            <main className={styles.page}>
                <div className={`container ${styles.catalogue}`}>
                    <h1 className={styles.catalogueTitle}>Produits</h1>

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
                                <button
                                    type="button"
                                    className={styles.mobileFilterToggle}
                                    aria-expanded={filtersOpen}
                                    aria-controls="product-filters"
                                    onClick={() => setFiltersOpen((open) => !open)}
                                >
                                    {filtersOpen ? "Masquer" : "Filtrer"}
                                </button>
                            </div>

                            <div
                                id="product-filters"
                                className={`${styles.filterFields} ${filtersOpen ? styles.filterFieldsOpen : ""}`}
                            >
                                <section className={styles.filterBlock}>
                                    <h3>Filtrer par prix</h3>
                                    <Slider
                                        range
                                        min={0}
                                        max={priceCeiling}
                                        step={10}
                                        value={priceDraft}
                                        onChange={(value) => setPriceDraft(value as [number, number])}
                                        aria-label="Fourchette de prix"
                                    />
                                    <div className={styles.priceRange}>
                                        <InputNumber
                                            aria-label="Prix minimum"
                                            min={0}
                                            max={priceDraft[1]}
                                            controls={false}
                                            value={priceDraft[0]}
                                            onChange={(value) => setPriceDraft([Number(value ?? 0), priceDraft[1]])}
                                            addonAfter="DT"
                                            className={styles.priceInput}
                                        />
                                        <InputNumber
                                            aria-label="Prix maximum"
                                            min={priceDraft[0]}
                                            max={priceCeiling}
                                            controls={false}
                                            value={priceDraft[1]}
                                            onChange={(value) => setPriceDraft([priceDraft[0], Number(value ?? priceCeiling)])}
                                            addonAfter="DT"
                                            className={styles.priceInput}
                                        />
                                    </div>
                                    <button type="button" className={styles.applyButton} onClick={applyPrice}>
                                        Filtrer
                                    </button>
                                </section>

                                <section className={styles.filterBlock}>
                                    <h3>Catégories de produits</h3>
                                    <ul className={styles.optionList}>
                                        <li>
                                            <button
                                                type="button"
                                                className={!category ? styles.optionActive : undefined}
                                                onClick={() => updateCategory(undefined)}
                                            >
                                                <span>Toutes les catégories</span>
                                            </button>
                                        </li>
                                        {categories.map((item) => (
                                            <li key={item.id}>
                                                <button
                                                    type="button"
                                                    className={category === item.slug ? styles.optionActive : undefined}
                                                    aria-pressed={category === item.slug}
                                                    onClick={() => updateCategory(item.slug)}
                                                >
                                                    <span>{item.name}</span>
                                                    {item._count && <span className={styles.optionCount}>{item._count.products}</span>}
                                                </button>
                                            </li>
                                        ))}
                                        {categoriesLoading && <li className={styles.optionHint}>Chargement…</li>}
                                    </ul>
                                </section>

                                <section className={styles.filterBlock}>
                                    <h3>État</h3>
                                    <div className={styles.chips}>
                                        {[
                                            { value: undefined, label: "Tous" },
                                            { value: "new", label: "Neuf" },
                                            { value: "used", label: "Occasion" },
                                        ].map((option) => (
                                            <button
                                                type="button"
                                                key={option.label}
                                                className={condition === option.value ? styles.chipActive : undefined}
                                                onClick={() => updateFilter(() => setCondition(option.value as typeof condition))}
                                            >
                                                {option.label}
                                            </button>
                                        ))}
                                    </div>
                                </section>

                                <section className={styles.filterBlock}>
                                    <h3>Disponibilité</h3>
                                    <div className={styles.chips}>
                                        {[
                                            { value: undefined, label: "Tous" },
                                            { value: "true", label: "En stock" },
                                            { value: "false", label: "Indisponible" },
                                        ].map((option) => (
                                            <button
                                                type="button"
                                                key={option.label}
                                                className={availability === option.value ? styles.chipActive : undefined}
                                                onClick={() => updateFilter(() => setAvailability(option.value as typeof availability))}
                                            >
                                                {option.label}
                                            </button>
                                        ))}
                                    </div>
                                </section>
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
    const promo = getActivePromo(product);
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
                    {promo && <span className={styles.discountBadge}>-{promo.percent}%</span>}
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
                        <span className={styles.priceGroup}>
                            <strong className={`${styles.productPrice} ${promo ? styles.promoPrice : ""}`}>
                                {formatPrice(product.price)}
                            </strong>
                            {promo && <del className={styles.oldPrice}>{formatPrice(promo.oldPrice)}</del>}
                        </span>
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
