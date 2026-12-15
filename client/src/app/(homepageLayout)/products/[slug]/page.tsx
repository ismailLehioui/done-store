"use client";

import { Alert, Button, ConfigProvider, Empty, Skeleton } from "antd";
import frFR from "antd/locale/fr_FR";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useGetProductQuery } from "@/redux/api/productsApi";
import { Product } from "@/types/products";

const formatPrice = (price: number | string) =>
    new Intl.NumberFormat("fr-TN", { style: "currency", currency: "TND" }).format(Number(price));

export default function ProductDetailPage({ params }: { params: { slug: string } }) {
    const { data: product, isLoading, isError } = useGetProductQuery(params.slug);
    const [selectedImage, setSelectedImage] = useState(0);

    if (isLoading) return <ConfigProvider locale={frFR}><main className="container py-5"><Skeleton active /></main></ConfigProvider>;
    if (isError) return <ConfigProvider locale={frFR}><main className="container py-5"><Alert type="error" showIcon message="Impossible de charger ce produit." /></main></ConfigProvider>;
    if (!product) return <ConfigProvider locale={frFR}><main className="container py-5"><Empty description="Produit introuvable." /></main></ConfigProvider>;

    const image = product.images?.[selectedImage];
    return (
        <ConfigProvider locale={frFR}>
        <main className="container py-5">
            <p className="text-muted"><Link href="/products" className="text-decoration-none">Produits</Link> / {product.category?.name}</p>
            <div className="row g-5 mt-1">
                <div className="col-12 col-md-6">
                    <div className="position-relative rounded bg-light" style={{ height: 420 }}>
                        {image ? (
                            <Image src={image} alt={product.name} fill priority sizes="(max-width: 768px) 100vw, 50vw" className="object-fit-contain p-3" />
                        ) : (
                            <div className="h-100 d-flex align-items-center justify-content-center text-muted">Image à venir</div>
                        )}
                    </div>
                    {product.images?.length > 1 && (
                        <div className="d-flex gap-2 mt-3 overflow-auto">
                            {product.images.map((src, index) => (
                                <button
                                    type="button"
                                    aria-label={`Afficher l'image ${index + 1}`}
                                    onClick={() => setSelectedImage(index)}
                                    className={`position-relative border rounded bg-light p-0 ${selectedImage === index ? "border-warning border-2" : ""}`}
                                    style={{ width: 76, height: 76, flex: "0 0 76px" }}
                                    key={src}
                                >
                                    <Image src={src} alt="" fill sizes="76px" className="object-fit-contain p-1" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <section className="col-12 col-md-6">
                    <span className="text-uppercase small fw-semibold text-muted">{product.category?.name}</span>
                    <h1 className="fw-bold mt-2">{product.name}</h1>
                    <p className="h3 fw-bold my-3" style={{ color: "#b88600" }}>{formatPrice(product.price)}</p>
                    <div className="d-flex gap-2 mb-3">
                        <span className="badge bg-dark">{product.condition === "new" ? "Neuf" : "Occasion"}</span>
                        <span className={`badge ${product.stock > 0 ? "bg-success" : "bg-secondary"}`}>
                            {product.stock > 0 ? `${product.stock} en stock` : "Indisponible"}
                        </span>
                    </div>
                    <p className="text-muted">{product.description}</p>
                    <dl className="row mt-4">
                        {product.brand && <><dt className="col-4">Marque</dt><dd className="col-8">{product.brand}</dd></>}
                        {product.model && <><dt className="col-4">Modèle</dt><dd className="col-8">{product.model}</dd></>}
                        <dt className="col-4">Catégorie</dt><dd className="col-8">{product.category?.name}</dd>
                    </dl>
                    {product.stock > 0 ? (
                        <a href="tel:+21652548570" className="text-decoration-none">
                            <Button type="primary" size="large" className="bg-primary mt-2">
                                Appeler pour commander : 52 548 570
                            </Button>
                        </a>
                    ) : (
                        <Button type="primary" size="large" className="bg-primary mt-2" disabled>
                            Produit indisponible
                        </Button>
                    )}
                    <p className="small text-muted mt-2">Commande par téléphone. Aucun paiement en ligne n’est proposé pour les produits.</p>
                </section>
            </div>
        </main>
        </ConfigProvider>
    );
}
