"use client";

import {
    Button,
    Checkbox,
    ConfigProvider,
    DatePicker,
    Form,
    Image,
    Input,
    InputNumber,
    message,
    Modal,
    Popconfirm,
    Alert,
    Select,
    Spin,
    Space,
    Switch,
    Table,
    Tabs,
    Tag,
    Upload,
} from "antd";
import frFR from "antd/locale/fr_FR";
import dayjs, { Dayjs } from "dayjs";
import type { RcFile, UploadFile } from "antd/es/upload/interface";
import { CloudUploadOutlined, DeleteOutlined, EditOutlined, EyeOutlined, PlusOutlined, ReloadOutlined, SearchOutlined } from "@ant-design/icons";
import { useState } from "react";
import {
    useAddProductCategoryMutation,
    useAddProductMutation,
    useDeleteProductCategoryMutation,
    useDeleteProductMutation,
    useGetAdminProductCategoriesQuery,
    useGetAdminProductsQuery,
    useUpdateProductCategoryMutation,
    useUpdateProductMutation,
} from "@/redux/api/productsApi";
import { Product, ProductCategory, ProductQuery } from "@/types/products";
import { useDebounced } from "@/redux/hooks";
import { getUserInfo } from "@/service/auth.service";
import { useEffect } from "react";
import { useCustomerQuery } from "@/redux/api/customersApi";
import Link from "next/link";

type ProductFormValues = {
    name: string;
    slug?: string;
    description: string;
    brand?: string;
    model?: string;
    categoryId: string;
    price: number;
    oldPrice?: number | null;
    promoEndsAt?: Dayjs | null;
    condition: "new" | "used";
    stock: number;
    isPublished: boolean;
};

type CategoryFormValues = {
    name: string;
    slug?: string;
    description?: string;
    isActive: boolean;
};

export default function AdminProductsPage() {
    const [productForm] = Form.useForm<ProductFormValues>();
    const [categoryForm] = Form.useForm<CategoryFormValues>();
    const [productModalOpen, setProductModalOpen] = useState(false);
    const [categoryModalOpen, setCategoryModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [editingCategory, setEditingCategory] = useState<ProductCategory | null>(null);
    const [currentImages, setCurrentImages] = useState<string[]>([]);
    const [newImages, setNewImages] = useState<UploadFile[]>([]);
    const [categoryImage, setCategoryImage] = useState<UploadFile[]>([]);
    const [productPage, setProductPage] = useState(1);
    const [productPageSize, setProductPageSize] = useState(10);
    // catalogue toolbar
    const [productSearch, setProductSearch] = useState("");
    const [filterCategory, setFilterCategory] = useState<string>();
    const [filterStatus, setFilterStatus] = useState<"true" | "false">();
    const [filterStock, setFilterStock] = useState<"true" | "false">();
    const [filterPromo, setFilterPromo] = useState(false);
    const [productSort, setProductSort] = useState("createdAt-desc");
    const debouncedSearch = useDebounced({ searchQuery: productSearch.trim(), delay: 350 });
    const [togglingId, setTogglingId] = useState<string>();
    const [userId, setUserId] = useState<string>();
    const [accessChecked, setAccessChecked] = useState(false);
    const [activeTab, setActiveTab] = useState("products");

    // Ctrl+V anywhere while the product form is open adds the copied image(s), no click needed.
    useEffect(() => {
        if (!productModalOpen) return;
        const onPaste = (event: ClipboardEvent) => {
            const files = Array.from(event.clipboardData?.files || []).filter((file) => file.type.startsWith("image/"));
            if (!files.length) return; // plain text paste in a field: leave it alone
            event.preventDefault();
            setNewImages((current) => {
                const room = 8 - currentImages.length - current.length;
                if (room <= 0) { message.error("8 images maximum par produit."); return current; }
                return [
                    ...current,
                    ...files.slice(0, room).map((file, index) => {
                        const uid = `paste-${Date.now()}-${index}`;
                        return {
                            uid,
                            name: file.name || `image-collee-${index + 1}.png`,
                            status: "done" as const,
                            originFileObj: Object.assign(file, { uid }) as RcFile,
                            thumbUrl: URL.createObjectURL(file),
                        };
                    }),
                ];
            });
            message.success("Image collée.");
        };
        window.addEventListener("paste", onPaste);
        return () => window.removeEventListener("paste", onPaste);
    }, [productModalOpen, currentImages.length]);
    useEffect(() => {
        const id = getUserInfo()?.id;
        if (id) setUserId(id);
        else setAccessChecked(true);
    }, []);
    const { data: currentUser, isLoading: checkingUser, isError: userError, error: userQueryError } =
        useCustomerQuery(userId, { skip: !userId });
    useEffect(() => {
        if (userId && !checkingUser) setAccessChecked(true);
    }, [userId, checkingUser]);
    const isAdmin = currentUser?.role === "admin" || currentUser?.role === "super_admin";
    const isUnauthorized = typeof userQueryError === "object"
        && userQueryError !== null
        && "status" in userQueryError
        && userQueryError.status === 401;
    const {
        data: productResponse,
        isLoading: productsLoading,
        isError: productsError,
        error: productsQueryError,
    } =
        useGetAdminProductsQuery(
            {
                page: productPage,
                limit: productPageSize,
                sortBy: productSort.split("-")[0] as ProductQuery["sortBy"],
                sortOrder: productSort.split("-")[1] as ProductQuery["sortOrder"],
                ...(debouncedSearch && { searchTerm: debouncedSearch }),
                ...(filterCategory && { category: filterCategory }),
                ...(filterStatus && { isPublished: filterStatus }),
                ...(filterStock && { available: filterStock }),
                ...(filterPromo && { onSale: "true" as const }),
            },
            { skip: !isAdmin },
        );
    const {
        data: categories = [],
        isLoading: categoriesLoading,
        isError: categoriesError,
        error: categoriesQueryError,
    } =
        useGetAdminProductCategoriesQuery(undefined, { skip: !isAdmin });
    const catalogUnauthorized = [productsQueryError, categoriesQueryError].some((error) =>
        typeof error === "object"
        && error !== null
        && "status" in error
        && error.status === 401,
    );
    const [addProduct, { isLoading: creatingProduct }] = useAddProductMutation();
    const [updateProduct, { isLoading: updatingProduct }] = useUpdateProductMutation();
    const [deleteProduct] = useDeleteProductMutation();
    const [addCategory, { isLoading: creatingCategory }] = useAddProductCategoryMutation();
    const [updateCategory, { isLoading: updatingCategory }] = useUpdateProductCategoryMutation();
    const [deleteCategory] = useDeleteProductCategoryMutation();
    const productRows = productResponse?.data || [];

    const startCreateProduct = () => {
        setEditingProduct(null);
        setCurrentImages([]);
        setNewImages([]);
        productForm.resetFields();
        productForm.setFieldsValue({ condition: "new", stock: 0, isPublished: false });
        setProductModalOpen(true);
    };

    const startEditProduct = (product: Product) => {
        setEditingProduct(product);
        setCurrentImages(product.images || []);
        setNewImages([]);
        productForm.setFieldsValue({
            name: product.name,
            slug: product.slug,
            description: product.description,
            brand: product.brand || "",
            model: product.model || "",
            categoryId: product.categoryId,
            price: Number(product.price),
            oldPrice: product.oldPrice ? Number(product.oldPrice) : null,
            promoEndsAt: product.promoEndsAt ? dayjs(product.promoEndsAt) : null,
            condition: product.condition,
            stock: product.stock,
            isPublished: product.isPublished,
        });
        setProductModalOpen(true);
    };

    const submitProduct = async (values: ProductFormValues) => {
        const formData = new FormData();
        formData.append("data", JSON.stringify({
            ...values,
            price: Number(values.price),
            oldPrice: values.oldPrice ? Number(values.oldPrice) : null,
            promoEndsAt: values.oldPrice && values.promoEndsAt ? values.promoEndsAt.toISOString() : null,
            stock: Number(values.stock),
            images: currentImages,
        }));
        newImages.forEach((file) => {
            if (file.originFileObj) formData.append("images", file.originFileObj);
        });

        try {
            if (editingProduct) {
                await updateProduct({ id: editingProduct.id, data: formData }).unwrap();
                message.success("Produit mis à jour.");
            } else {
                await addProduct(formData).unwrap();
                message.success("Produit créé.");
            }
            setProductModalOpen(false);
            productForm.resetFields();
        } catch {
            message.error("Échec de l’enregistrement du produit.");
        }
    };

    const removeProduct = async (id: string) => {
        try {
            await deleteProduct(id).unwrap();
            message.success("Produit supprimé.");
        } catch {
            message.error("Impossible de supprimer ce produit.");
        }
    };

    const startCreateCategory = () => {
        setEditingCategory(null);
        setCategoryImage([]);
        categoryForm.resetFields();
        categoryForm.setFieldsValue({ isActive: true });
        setCategoryModalOpen(true);
    };

    const startEditCategory = (category: ProductCategory) => {
        setEditingCategory(category);
        setCategoryImage([]);
        categoryForm.setFieldsValue({
            name: category.name,
            slug: category.slug,
            description: category.description || "",
            isActive: category.isActive,
        });
        setCategoryModalOpen(true);
    };

    const submitCategory = async (values: CategoryFormValues) => {
        const formData = new FormData();
        formData.append("data", JSON.stringify(values));
        const imageFile = categoryImage[0]?.originFileObj;
        if (imageFile) formData.append("image", imageFile);
        try {
            if (editingCategory) {
                await updateCategory({ id: editingCategory.id, data: formData }).unwrap();
                message.success("Catégorie mise à jour.");
            } else {
                await addCategory(formData).unwrap();
                message.success("Catégorie créée.");
            }
            setCategoryModalOpen(false);
            categoryForm.resetFields();
        } catch {
            message.error("Échec de l’enregistrement de la catégorie.");
        }
    };

    const removeCategory = async (id: string) => {
        try {
            await deleteCategory(id).unwrap();
            message.success("Catégorie supprimée.");
        } catch {
            message.error("Impossible de supprimer cette catégorie. Vérifiez qu’elle ne contient aucun produit.");
        }
    };

    const hasProductFilters = Boolean(productSearch || filterCategory || filterStatus || filterStock || filterPromo);

    /** Wraps a toolbar change so the table goes back to page 1. */
    const withFirstPage = <T,>(setter: (value: T) => void) => (value: T) => {
        setter(value);
        setProductPage(1);
    };

    const resetProductFilters = () => {
        setProductSearch("");
        setFilterCategory(undefined);
        setFilterStatus(undefined);
        setFilterStock(undefined);
        setFilterPromo(false);
        setProductSort("createdAt-desc");
        setProductPage(1);
    };

    /** Publish / unpublish straight from the table (partial update, other fields untouched). */
    const togglePublished = async (product: Product, isPublished: boolean) => {
        const formData = new FormData();
        formData.append("data", JSON.stringify({ isPublished }));
        setTogglingId(product.id);
        try {
            await updateProduct({ id: product.id, data: formData }).unwrap();
            message.success(isPublished ? "Produit publié." : "Produit retiré du site.");
        } catch {
            message.error("Impossible de modifier la publication.");
        } finally {
            setTogglingId(undefined);
        }
    };

    const productColumns = [
        {
            title: "Produit",
            dataIndex: "name",
            key: "name",
            render: (name: string, product: Product) => (
                <Space size={12}>
                    {product.images?.[0] ? (
                        <Image src={product.images[0]} alt="" width={44} height={44} style={{ objectFit: "cover", borderRadius: 8 }} preview={false} />
                    ) : (
                        <span style={{ display: "inline-block", width: 44, height: 44, borderRadius: 8, background: "#f4f3ef" }} />
                    )}
                    <span>
                        <strong style={{ display: "block" }}>{name}</strong>
                        <small style={{ color: "#8a8780" }}>{[product.brand, product.model].filter(Boolean).join(" · ") || product.slug}</small>
                    </span>
                </Space>
            ),
        },
        { title: "Catégorie", dataIndex: ["category", "name"], key: "category" },
        {
            title: "Prix (TND)",
            dataIndex: "price",
            key: "price",
            render: (price: string | number, product: Product) => (
                <>
                    {Number(price).toFixed(3)}
                    {product.oldPrice && <Tag color="red" className="ms-2">Promo</Tag>}
                </>
            ),
        },
        {
            title: "Stock",
            dataIndex: "stock",
            key: "stock",
            render: (stock: number) => (
                <Tag color={stock <= 0 ? "red" : stock <= 3 ? "orange" : "default"}>
                    {stock <= 0 ? "Épuisé" : stock}
                </Tag>
            ),
        },
        {
            title: "Publié",
            dataIndex: "isPublished",
            key: "isPublished",
            render: (published: boolean, product: Product) => (
                <Switch
                    size="small"
                    checked={published}
                    loading={togglingId === product.id}
                    onChange={(checked) => togglePublished(product, checked)}
                    aria-label={published ? `Retirer ${product.name} du site` : `Publier ${product.name}`}
                />
            ),
        },
        {
            title: "Actions",
            key: "actions",
            render: (_: unknown, product: Product) => (
                <Space>
                    <Button
                        aria-label={`Voir ${product.name} sur le site`}
                        icon={<EyeOutlined />}
                        href={`/products/${product.slug}`}
                        target="_blank"
                        disabled={!product.isPublished}
                    />
                    <Button aria-label={`Modifier ${product.name}`} icon={<EditOutlined />} onClick={() => startEditProduct(product)} />
                    <Popconfirm title="Supprimer ce produit ?" onConfirm={() => removeProduct(product.id)} okText="Supprimer" cancelText="Annuler">
                        <Button aria-label={`Supprimer ${product.name}`} danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    const categoryColumns = [
        {
            title: "Image",
            dataIndex: "image",
            key: "image",
            width: 80,
            render: (image?: string | null) => image
                ? <Image src={image} alt="" width={52} height={52} style={{ objectFit: "cover", borderRadius: 8 }} />
                : <span className="text-muted">—</span>,
        },
        { title: "Nom", dataIndex: "name", key: "name" },
        {
            title: "Produits",
            key: "count",
            width: 90,
            render: (_: unknown, category: ProductCategory) => category._count?.products ?? 0,
        },
        { title: "Slug", dataIndex: "slug", key: "slug" },
        {
            title: "Statut",
            dataIndex: "isActive",
            key: "isActive",
            render: (active: boolean) => <Tag color={active ? "green" : "default"}>{active ? "Active" : "Inactive"}</Tag>,
        },
        {
            title: "Actions",
            key: "actions",
            render: (_: unknown, category: ProductCategory) => (
                <Space>
                    <Button aria-label={`Modifier ${category.name}`} icon={<EditOutlined />} onClick={() => startEditCategory(category)} />
                    <Popconfirm title="Supprimer cette catégorie ?" onConfirm={() => removeCategory(category.id)} okText="Supprimer" cancelText="Annuler">
                        <Button aria-label={`Supprimer ${category.name}`} danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    if (!accessChecked) return <div className="text-center py-5"><Spin size="large" /></div>;
    if (userError) {
        return isUnauthorized ? (
            <Alert
                type="warning"
                showIcon
                message="Votre session a expiré. Reconnectez-vous pour gérer le catalogue."
                action={<Link href="/login">Se reconnecter</Link>}
            />
        ) : (
            <Alert type="error" showIcon message="Impossible de vérifier les droits du compte." />
        );
    }
    if (!userId) return <Alert type="error" showIcon message="Connexion requise pour accéder à l’administration." />;
    if (!isAdmin) return <Alert type="error" showIcon message="Accès réservé à l’administration." />;

    return (
        <div className="container-fluid py-3">
            <h1 className="h3 fw-bold mb-4">Catalogue produits</h1>
            {(productsError || categoriesError) && (
                <Alert
                    className="mb-3"
                    type="error"
                    showIcon
                    message={catalogUnauthorized
                        ? "Reconnectez-vous avec un compte administrateur pour gérer le catalogue."
                        : "Impossible de charger les données. Réessayez dans quelques instants."}
                    action={catalogUnauthorized && <Link href="/login">Se connecter</Link>}
                />
            )}
            <ConfigProvider locale={frFR}>
                <Tabs
                    activeKey={activeTab}
                    onChange={setActiveTab}
                    items={[
                    {
                        key: "products",
                        label: "Produits",
                        children: (
                            <>
                                {!catalogUnauthorized && !categoriesLoading && !categories.some((category) => category.isActive) && (
                                    <Alert
                                        className="mb-3"
                                        type="info"
                                        showIcon
                                        message="Créez d’abord une catégorie pour pouvoir ajouter des produits."
                                        action={<Button type="link" onClick={() => setActiveTab("categories")}>Gérer les catégories</Button>}
                                    />
                                )}
                                <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
                                    <Input
                                        allowClear
                                        prefix={<SearchOutlined style={{ color: "#8a8780" }} />}
                                        placeholder="Rechercher : nom, marque, modèle…"
                                        value={productSearch}
                                        onChange={(event) => withFirstPage(setProductSearch)(event.target.value)}
                                        style={{ width: 280 }}
                                    />
                                    <Select
                                        allowClear
                                        placeholder="Catégorie"
                                        value={filterCategory}
                                        onChange={withFirstPage(setFilterCategory)}
                                        options={categories.map((category) => ({ value: category.slug, label: category.name }))}
                                        style={{ width: 170 }}
                                    />
                                    <Select
                                        allowClear
                                        placeholder="Publication"
                                        value={filterStatus}
                                        onChange={withFirstPage(setFilterStatus)}
                                        options={[{ value: "true", label: "Publiés" }, { value: "false", label: "Brouillons" }]}
                                        style={{ width: 140 }}
                                    />
                                    <Select
                                        allowClear
                                        placeholder="Stock"
                                        value={filterStock}
                                        onChange={withFirstPage(setFilterStock)}
                                        options={[{ value: "true", label: "En stock" }, { value: "false", label: "Épuisés" }]}
                                        style={{ width: 130 }}
                                    />
                                    <Checkbox checked={filterPromo} onChange={(event) => withFirstPage(setFilterPromo)(event.target.checked)}>
                                        En promo
                                    </Checkbox>
                                    <Select
                                        value={productSort}
                                        onChange={withFirstPage(setProductSort)}
                                        options={[
                                            { value: "createdAt-desc", label: "Plus récents" },
                                            { value: "createdAt-asc", label: "Plus anciens" },
                                            { value: "name-asc", label: "Nom A → Z" },
                                            { value: "price-asc", label: "Prix croissant" },
                                            { value: "price-desc", label: "Prix décroissant" },
                                        ]}
                                        style={{ width: 160 }}
                                    />
                                    {hasProductFilters && (
                                        <Button type="text" icon={<ReloadOutlined />} onClick={resetProductFilters}>
                                            Réinitialiser
                                        </Button>
                                    )}
                                    <span className="ms-auto" style={{ color: "#6b685f" }}>
                                        {productResponse?.meta.total ?? 0} produit(s)
                                    </span>
                                    <Button type="primary" icon={<PlusOutlined />} onClick={startCreateProduct} disabled={catalogUnauthorized}>
                                        Ajouter un produit
                                    </Button>
                                </div>
                                <Table
                                    rowKey="id"
                                    loading={productsLoading}
                                    dataSource={productRows}
                                    locale={{ emptyText: hasProductFilters ? "Aucun produit ne correspond à ces critères." : "Aucun produit pour le moment." }}
                                    columns={productColumns}
                                    scroll={{ x: 700 }}
                                    pagination={{
                                        current: productPage,
                                        pageSize: productPageSize,
                                        total: productResponse?.meta.total || 0,
                                        showSizeChanger: true,
                                        onChange: (page, pageSize) => {
                                            setProductPage(page);
                                            setProductPageSize(pageSize);
                                        },
                                    }}
                                />
                            </>
                        ),
                    },
                    {
                        key: "categories",
                        label: "Catégories",
                        children: (
                            <>
                                <div className="d-flex justify-content-end mb-3">
                                    <Button type="primary" className="bg-primary" icon={<PlusOutlined />} onClick={startCreateCategory} disabled={catalogUnauthorized}>
                                        Ajouter une catégorie
                                    </Button>
                                </div>
                                <Table
                                    rowKey="id"
                                    loading={categoriesLoading}
                                    dataSource={categories}
                                    columns={categoryColumns}
                                    pagination={{ pageSize: 10 }}
                                />
                            </>
                        ),
                    },
                    ]}
                />
            </ConfigProvider>

            <Modal
                title={editingProduct ? "Modifier le produit" : "Ajouter un produit"}
                open={productModalOpen}
                onCancel={() => setProductModalOpen(false)}
                footer={null}
                destroyOnClose
            >
                <Form form={productForm} layout="vertical" onFinish={submitProduct}>
                    <Form.Item name="name" label="Nom" rules={[{ required: true, min: 2, message: "Saisissez le nom du produit." }]}>
                        <Input maxLength={160} />
                    </Form.Item>
                    <Form.Item name="slug" label="Slug (facultatif)">
                        <Input maxLength={180} placeholder="Généré automatiquement si vide" />
                    </Form.Item>
                    <Form.Item name="description" label="Description" rules={[{ required: true, message: "Saisissez une description." }]}>
                        <Input.TextArea rows={4} maxLength={5000} />
                    </Form.Item>
                    <div className="row">
                        <Form.Item className="col-md-6" name="brand" label="Marque"><Input maxLength={120} /></Form.Item>
                        <Form.Item className="col-md-6" name="model" label="Modèle"><Input maxLength={120} /></Form.Item>
                    </div>
                    <Form.Item name="categoryId" label="Catégorie" rules={[{ required: true, message: "Choisissez une catégorie." }]}>
                        <Select
                            options={categories
                                .filter((category) => category.isActive || category.id === editingProduct?.categoryId)
                                .map((category) => ({ value: category.id, label: category.name }))}
                            placeholder="Sélectionner une catégorie"
                        />
                    </Form.Item>
                    <div className="row">
                        <Form.Item className="col-md-6" name="price" label="Prix (TND)" rules={[{ required: true, message: "Saisissez le prix." }]}>
                            <InputNumber min={0.001} precision={3} className="w-100" />
                        </Form.Item>
                        <Form.Item className="col-md-6" name="stock" label="Quantité en stock" rules={[{ required: true, message: "Saisissez le stock." }]}>
                            <InputNumber min={0} precision={0} className="w-100" />
                        </Form.Item>
                    </div>
                    <div className="row">
                        <Form.Item
                            className="col-md-6"
                            name="oldPrice"
                            label="Ancien prix barré (promo)"
                            extra="Laisser vide s'il n'y a pas de promotion."
                            dependencies={["price"]}
                            rules={[({ getFieldValue }) => ({
                                validator: (_, value) => !value || Number(value) > Number(getFieldValue("price"))
                                    ? Promise.resolve()
                                    : Promise.reject(new Error("L'ancien prix doit être supérieur au prix actuel.")),
                            })]}
                        >
                            <InputNumber min={0.001} precision={3} className="w-100" />
                        </Form.Item>
                        <Form.Item
                            className="col-md-6"
                            name="promoEndsAt"
                            label="Fin de la promo (vente flash)"
                            extra="Optionnel : affiche un compte à rebours."
                        >
                            <DatePicker
                                showTime
                                format="DD/MM/YYYY HH:mm"
                                className="w-100"
                                disabledDate={(date) => date.isBefore(dayjs(), "day")}
                            />
                        </Form.Item>
                    </div>
                    <Form.Item name="condition" label="État" rules={[{ required: true }]}>
                        <Select options={[{ value: "new", label: "Neuf" }, { value: "used", label: "Occasion" }]} />
                    </Form.Item>
                    <Form.Item name="isPublished" valuePropName="checked">
                        <Checkbox>Publier dans le catalogue public</Checkbox>
                    </Form.Item>
                    <div className="mb-2 fw-semibold">Images (maximum 8)</div>
                    <Space wrap className="mb-3">
                        {currentImages.map((src) => (
                            <span className="position-relative" key={src}>
                                <Image src={src} alt="Image du produit" width={76} height={76} style={{ objectFit: "cover", borderRadius: 4 }} />
                                <Button
                                    size="small"
                                    danger
                                    className="position-absolute top-0 end-0"
                                    aria-label="Retirer l’image"
                                    htmlType="button"
                                    onClick={() => setCurrentImages((images) => images.filter((image) => image !== src))}
                                >×</Button>
                            </span>
                        ))}
                    </Space>
                    {/* drop or pick images here; Ctrl+V anywhere in the open form pastes one (see effect above) */}
                    <div>
                        <Upload.Dragger
                            accept="image/*"
                            listType="picture"
                            multiple
                            maxCount={8 - currentImages.length}
                            fileList={newImages}
                            disabled={currentImages.length + newImages.length >= 8}
                            beforeUpload={() => false}
                            onChange={({ fileList }) => setNewImages(fileList)}
                            onRemove={(file) => {
                                setNewImages((files) => files.filter((item) => item.uid !== file.uid));
                                return true;
                            }}
                            style={{ background: "#fbfaf7" }}
                        >
                            <p className="ant-upload-drag-icon" style={{ marginBottom: 6 }}><CloudUploadOutlined /></p>
                            <p className="ant-upload-text" style={{ fontSize: 14 }}>Glissez-déposez vos images ici ou cliquez pour choisir</p>
                            <p className="ant-upload-hint" style={{ fontSize: 12 }}>
                                Ou faites simplement Ctrl+V pour coller une image · 8 images max ({currentImages.length + newImages.length}/8)
                            </p>
                        </Upload.Dragger>
                    </div>
                    <div className="d-flex justify-content-end gap-2 mt-4">
                        <Button onClick={() => setProductModalOpen(false)}>Annuler</Button>
                        <Button type="primary" htmlType="submit" className="bg-primary" loading={creatingProduct || updatingProduct}>
                            Enregistrer
                        </Button>
                    </div>
                </Form>
            </Modal>

            <Modal
                title={editingCategory ? "Modifier la catégorie" : "Ajouter une catégorie"}
                open={categoryModalOpen}
                onCancel={() => setCategoryModalOpen(false)}
                footer={null}
                destroyOnClose
            >
                <Form form={categoryForm} layout="vertical" onFinish={submitCategory}>
                    <Form.Item name="name" label="Nom" rules={[{ required: true, min: 2, message: "Saisissez le nom de la catégorie." }]}>
                        <Input maxLength={100} />
                    </Form.Item>
                    <Form.Item name="slug" label="Slug (facultatif)">
                        <Input maxLength={120} placeholder="Généré automatiquement si vide" />
                    </Form.Item>
                    <Form.Item name="description" label="Description">
                        <Input.TextArea rows={3} maxLength={500} />
                    </Form.Item>
                    <Form.Item label="Image de la catégorie" extra="Format carré conseillé (600 × 600 px).">
                        {editingCategory?.image && !categoryImage.length && (
                            <Image src={editingCategory.image} alt="" width={90} height={90} style={{ objectFit: "cover", borderRadius: 10 }} className="mb-2" />
                        )}
                        <Upload
                            accept="image/*"
                            listType="picture"
                            maxCount={1}
                            fileList={categoryImage}
                            beforeUpload={() => false}
                            onChange={({ fileList }) => setCategoryImage(fileList.slice(-1))}
                        >
                            <Button icon={<PlusOutlined />}>{editingCategory?.image ? "Remplacer l’image" : "Choisir une image"}</Button>
                        </Upload>
                    </Form.Item>
                    <Form.Item name="isActive" valuePropName="checked">
                        <Switch checkedChildren="Active" unCheckedChildren="Inactive" />
                    </Form.Item>
                    <div className="d-flex justify-content-end gap-2">
                        <Button onClick={() => setCategoryModalOpen(false)}>Annuler</Button>
                        <Button type="primary" htmlType="submit" className="bg-primary" loading={creatingCategory || updatingCategory}>
                            Enregistrer
                        </Button>
                    </div>
                </Form>
            </Modal>
        </div>
    );
}
