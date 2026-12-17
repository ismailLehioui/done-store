"use client";

import { Input, Select } from "antd";
import { useMemo, useState } from "react";
import { useGetProductCategoriesQuery, useGetProductsQuery } from "@/redux/api/productsApi";

const CUSTOM = "__custom__";

type LinkOption = { value: string; label: string; buttonText: string };

const pageOptions: LinkOption[] = [
    { value: "/products?onSale=true", label: "Produits en promotion", buttonText: "Voir les promos" },
    { value: "/#flash-sale", label: "Vente flash", buttonText: "Profiter maintenant" },
    { value: "/products", label: "Tout le catalogue", buttonText: "Découvrir" },
    { value: "/get-appointment", label: "Prendre rendez-vous (réparation)", buttonText: "Prendre rendez-vous" },
    { value: "/contact", label: "Page contact", buttonText: "Nous contacter" },
];

interface CtaLinkPickerProps {
    value?: string;
    onChange?: (value: string) => void;
    /** Called with a suggested button text when a destination is chosen. */
    onSuggestLabel?: (label: string) => void;
}

/** Lets admins choose the button destination from a list instead of typing a URL. */
const CtaLinkPicker = ({ value, onChange, onSuggestLabel }: CtaLinkPickerProps) => {
    const { data: categories = [] } = useGetProductCategoriesQuery();
    const { data: products } = useGetProductsQuery({ page: 1, limit: 100, sortBy: "name", sortOrder: "asc" });
    const [customMode, setCustomMode] = useState(false);

    const options = useMemo(() => {
        const categoryOptions: LinkOption[] = categories.map((category) => ({
            value: `/products?category=${encodeURIComponent(category.slug)}`,
            label: category.name,
            buttonText: `Voir les ${category.name.toLowerCase()}`,
        }));
        const productOptions: LinkOption[] = (products?.data ?? []).map((product) => ({
            value: `/products/${product.slug}`,
            label: product.name,
            buttonText: "Acheter maintenant",
        }));
        return { categoryOptions, productOptions, all: [...pageOptions, ...categoryOptions, ...productOptions] };
    }, [categories, products]);

    const isKnown = !value || options.all.some((option) => option.value === value);
    const showCustom = customMode || !isKnown;

    const handleSelect = (selected: string) => {
        if (selected === CUSTOM) {
            setCustomMode(true);
            onChange?.("");
            return;
        }
        setCustomMode(false);
        onChange?.(selected ?? "");
        const option = options.all.find((item) => item.value === selected);
        if (option) onSuggestLabel?.(option.buttonText);
    };

    const toSelectOptions = (items: LinkOption[]) => items.map(({ value: optionValue, label }) => ({ value: optionValue, label }));

    return (
        <>
            <Select
                showSearch
                allowClear
                placeholder="Choisir où mène le bouton"
                optionFilterProp="label"
                value={showCustom ? CUSTOM : value || undefined}
                onChange={handleSelect}
                onClear={() => handleSelect("")}
                options={[
                    { label: "Pages", options: toSelectOptions(pageOptions) },
                    ...(options.categoryOptions.length ? [{ label: "Catégories", options: toSelectOptions(options.categoryOptions) }] : []),
                    ...(options.productOptions.length ? [{ label: "Produits", options: toSelectOptions(options.productOptions) }] : []),
                    { label: "Autre", options: [{ value: CUSTOM, label: "Autre lien (saisie manuelle)…" }] },
                ]}
            />
            {showCustom && (
                <Input
                    className="mt-2"
                    value={value}
                    onChange={(event) => onChange?.(event.target.value)}
                    placeholder="https://… ou /page"
                />
            )}
        </>
    );
};

export default CtaLinkPicker;
