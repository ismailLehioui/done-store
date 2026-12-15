"use client";

import { Alert, ConfigProvider, Empty, Input, InputNumber, Pagination, Select, Skeleton } from "antd";
import frFR from "antd/locale/fr_FR";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useDebounced } from "@/redux/hooks";
import { useGetProductCategoriesQuery, useGetProductsQuery } from "@/redux/api/productsApi";
import { Product } from "@/types/products";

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
        <main className="container py-5">
            <header className="mb-4">
                <p className="text-uppercase fw-bold mb-1" style={{ color: "#e5aa00" }}>DONE TECH</p>
                <h1 className="fw-bold">Nos produits</h1>
                <p className="text-muted">Découvrez notre sélection de smartphones, ordinateurs et accessoires.</p>
            </header>

            <div className="row g-4">
                <aside className="col-12 col-lg-3">
                    <div className="border rounded-3 p-3 bg-white">
                        <h2 className="h5 mb-3">Filtrer les produits</h2>
                        <label className="form-label fw-semibold" htmlFor="product-search">Recherche</label>
                        <Input
                            id="product-search"
                            placeholder="Nom, marque ou modèle"
                            value={search}
                            onChange={(event) => updateFilter(() => setSearch(event.target.value))}
                            className="mb-3"
                            allowClear
                        />
                        <label className="form-label fw-semibold">Catégorie</label>
                        <Select
                            aria-label="Catégorie"
                            value={category}
                            onChange={(value) => updateFilter(() => setCategory(value))}
                            options={categories.map((item) => ({ value: item.slug, label: item.name }))}
                            loading={categoriesLoading}
                            allowClear
                            placeholder="Toutes les catégories"
                            className="w-100 mb-3"
                        />
                        <label className="form-label fw-semibold">État</label>
                        <Select
                            aria-label="État du produit"
                            value={condition}
                            onChange={(value) => updateFilter(() => setCondition(value))}
                            options={[
                                { value: "new", label: "Neuf" },
                                { value: "used", label: "Occasion" },
                            ]}
                            allowClear
                            placeholder="Tous les états"
                            className="w-100 mb-3"
                        />
                        <label className="form-label fw-semibold">Disponibilité</label>
                        <Select
                            aria-label="Disponibilité"
                            value={availability}
                            onChange={(value) => updateFilter(() => setAvailability(value))}
                            options={[
                                { value: "true", label: "En stock" },
                                { value: "false", label: "Indisponible" },
                            ]}
                            allowClear
                            placeholder="Toutes"
                            className="w-100 mb-3"
                        />
                        <label className="form-label fw-semibold">Prix (TND)</label>
                        <div className="d-flex gap-2">
                            <InputNumber
                                aria-label="Prix minimum"
                                min={0}
                                precision={3}
                                controls={false}
                                placeholder="Min."
                                value={minPrice}
                                onChange={(value) => updateFilter(() => setMinPrice(value ?? undefined))}
                                className="w-50"
                            />
                            <InputNumber
                                aria-label="Prix maximum"
                                min={0}
                                precision={3}
                                controls={false}
                                placeholder="Max."
                                value={maxPrice}
                                onChange={(value) => updateFilter(() => setMaxPrice(value ?? undefined))}
                                className="w-50"
                            />
                        </div>
                    </div>
                </aside>

                <section className="col-12 col-lg-9">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                        <span className="text-muted">
                            {data ? `${data.meta.total} produit(s)` : isLoading ? "Chargement des produits…" : "0 produit"}
                        </span>
                        {hasActiveFilters && (
                            <button type="button" className="btn btn-link text-dark p-0" onClick={resetFilters}>
                                Réinitialiser les filtres
                            </button>
                        )}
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
                                { value: "createdAt-desc", label: "Plus récents" },
                                { value: "price-asc", label: "Prix croissant" },
                                { value: "price-desc", label: "Prix décroissant" },
                            ]}
                            style={{ minWidth: 190 }}
                        />
                    </div>

                    {isError && <Alert type="error" showIcon message="Impossible de charger les produits" description="Veuillez réessayer dans quelques instants." />}
                    {isLoading && (
                        <div className="row g-3">
                            {Array.from({ length: 6 }).map((_, index) => (
                                <div className="col-6 col-md-4" key={index}><Skeleton active /></div>
                            ))}
                        </div>
                    )}
                    {!isLoading && !isError && products.length === 0 && (
                        <div className="py-5">
                            <Empty
                                description={hasActiveFilters
                                    ? "Aucun produit ne correspond à votre recherche."
                                    : "Aucun produit n’est disponible pour le moment."}
                            />
                        </div>
                    )}
                    {!isLoading && !isError && products.length > 0 && (
                        <>
                            <div className="row g-3">
                                {products.map((product: Product) => (
                                    <div className="col-6 col-md-4" key={product.id}>
                                        <ProductCard product={product} />
                                    </div>
                                ))}
                            </div>
                            <div className="d-flex justify-content-center mt-4">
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
        </main>
        </ConfigProvider>
    );
}

function ProductCard({ product }: { product: Product }) {
    return (
        <article className="card h-100 border-0 shadow-sm">
            <Link href={`/products/${product.slug}`} className="text-decoration-none">
                <div className="position-relative bg-light" style={{ height: 190 }}>
                    {product.images?.[0] ? (
                        <Image src={product.images[0]} alt={product.name} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-fit-contain p-2" />
                    ) : (
                        <div className="h-100 d-flex align-items-center justify-content-center text-muted">Image à venir</div>
                    )}
                </div>
                <div className="card-body">
                    <span className="small text-muted">{product.category?.name}</span>
                    <h2 className="h6 text-dark mt-1 mb-2">{product.name}</h2>
                    {(product.brand || product.model) && <p className="small text-muted mb-2">{[product.brand, product.model].filter(Boolean).join(" · ")}</p>}
                    <p className="fw-bold mb-2" style={{ color: "#b88600" }}>{formatPrice(product.price)}</p>
                    <span className={`badge ${product.stock > 0 ? "bg-success" : "bg-secondary"}`}>
                        {product.stock > 0 ? "Disponible" : "Indisponible"}
                    </span>
                </div>
            </Link>
        </article>
    );
}
