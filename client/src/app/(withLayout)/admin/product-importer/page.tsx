"use client";

import {
    Alert, AutoComplete, Button, Card, Checkbox, ConfigProvider, DatePicker, Empty, Image, Input, InputNumber, message,
    Progress, Select, Space, Switch, Table, Tabs, Tag, Tooltip, Typography, Upload,
} from "antd";
import frFR from "antd/locale/fr_FR";
import dayjs from "dayjs";
import {
    ArrowDownOutlined, CloudDownloadOutlined, CloudUploadOutlined, DeleteOutlined, DownloadOutlined, InboxOutlined, LinkOutlined, ReloadOutlined, SearchOutlined, WarningOutlined,
} from "@ant-design/icons";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    useCheckImportDuplicatesMutation, useGetAdminProductCategoriesQuery, useImportProductsMutation, useUploadImportImagesMutation,
} from "@/redux/api/productsApi";
import { ImportDraft, ImportProductPayload } from "@/types/productImport";
import {
    CSV_TEMPLATE, fetchPhone, loadPhoneIndex, matchOne, parseCsvNames, phoneToDraft, PhoneMatch, searchPhones,
} from "@/utils/techApi";

const MAX_LINES = 200;

/** Action bar that stays glued to the bottom of the screen (handy on phones with long result lists). */
const stickyBar: React.CSSProperties = {
    position: "sticky",
    bottom: 0,
    zIndex: 5,
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
    margin: "12px -12px -12px",
    padding: "10px 12px calc(10px + env(safe-area-inset-bottom))",
    borderTop: "1px solid var(--color-border-soft)",
    background: "rgb(255 255 255 / 96%)",
    backdropFilter: "blur(8px)",
    boxShadow: "0 -8px 18px -14px rgb(32 29 21 / 35%)",
};
const IMPORT_CHUNK = 5;
const DETAIL_CONCURRENCY = 4;

type LineMatch = {
    query: string;
    status: "matched" | "ambiguous" | "unmatched" | "error";
    results: PhoneMatch[];
    chosen?: string;
    include: boolean;
};

const matchSummary = (match: PhoneMatch) => [
    match.year,
    match.displayInch && `${match.displayInch}"`,
    match.ramGb && `${match.ramGb} Go RAM`,
    match.storageGb.length > 0 && match.storageGb.map((gb) => (gb >= 1000 ? `${gb / 1000} To` : `${gb} Go`)).join("/"),
    match.batteryMah && `${match.batteryMah} mAh`,
].filter(Boolean).join(" · ");

const statusTag: Record<LineMatch["status"], JSX.Element> = {
    matched: <Tag color="green">Trouvé</Tag>,
    ambiguous: <Tag color="orange">Ambigu</Tag>,
    unmatched: <Tag color="red">Introuvable</Tag>,
    error: <Tag color="red">Erreur</Tag>,
};

/** Runs `worker` over `items` with at most `limit` in flight (keeps TechAPI requests polite). */
const mapLimited = async <T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>) => {
    const results: R[] = new Array(items.length);
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (next < items.length) {
            const index = next++;
            results[index] = await worker(items[index]);
        }
    }));
    return results;
};

/** Table shared by the "several products" and "CSV" tabs: review matches before adding them. */
const MatchTable = ({ lines, onChange, onAdd, adding, reviewButton }: {
    lines: LineMatch[];
    onChange: (lines: LineMatch[]) => void;
    onAdd: (slugs: string[]) => void;
    adding: boolean;
    reviewButton?: React.ReactNode;
}) => {
    const update = (index: number, patch: Partial<LineMatch>) => onChange(lines.map((line, i) => (i === index ? { ...line, ...patch } : line)));
    const selectable = lines.filter((line) => line.chosen);
    const included = selectable.filter((line) => line.include);
    const counts = {
        matched: lines.filter((line) => line.status === "matched").length,
        ambiguous: lines.filter((line) => line.status === "ambiguous").length,
        unmatched: lines.filter((line) => line.status === "unmatched" || line.status === "error").length,
    };
    if (!lines.length) return null;
    return (
        <>
            <Space wrap className="mb-2 mt-3">
                <Tag color="green">{counts.matched} trouvé(s)</Tag>
                <Tag color="orange">{counts.ambiguous} ambigu(s) à vérifier</Tag>
                <Tag color="red">{counts.unmatched} introuvable(s)</Tag>
                <Button size="small" onClick={() => onChange(lines.map((line) => ({ ...line, include: Boolean(line.chosen) })))}>Tout sélectionner</Button>
                <Button size="small" onClick={() => onChange(lines.map((line) => ({ ...line, include: false })))}>Tout désélectionner</Button>
            </Space>
            <Table
                size="small"
                rowKey={(line) => line.query}
                dataSource={lines}
                pagination={lines.length > 20 ? { pageSize: 20 } : false}
                scroll={{ x: 720 }}
                columns={[
                    {
                        title: "",
                        width: 44,
                        render: (_: unknown, line: LineMatch, index: number) => (
                            <Checkbox checked={line.include} disabled={!line.chosen} onChange={(event) => update(index, { include: event.target.checked })} />
                        ),
                    },
                    { title: "Recherche", dataIndex: "query", width: 220 },
                    { title: "Statut", dataIndex: "status", width: 110, render: (status: LineMatch["status"]) => statusTag[status] },
                    {
                        title: "Correspondance",
                        render: (_: unknown, line: LineMatch, index: number) => line.results.length ? (
                            <Select
                                style={{ width: "100%" }}
                                value={line.chosen}
                                onChange={(slug) => update(index, { chosen: slug, include: true })}
                                options={line.results.map((result) => ({
                                    value: result.slug,
                                    label: `${result.name}${matchSummary(result) ? ` — ${matchSummary(result)}` : ""}`,
                                }))}
                            />
                        ) : <Typography.Text type="secondary">Aucun résultat — corrigez le nom et relancez</Typography.Text>,
                    },
                ]}
            />
            <div style={stickyBar}>
                <Button
                    type="primary"
                    size="large"
                    block
                    icon={<CloudDownloadOutlined />}
                    loading={adding}
                    disabled={!included.length}
                    onClick={() => onAdd(included.map((line) => line.chosen!))}
                >
                    Ajouter à la revue ({included.length})
                </Button>
                {reviewButton}
            </div>
        </>
    );
};

const ProductImporterPage = () => {
    const { data: categories = [] } = useGetAdminProductCategoriesQuery();
    const activeCategories = categories.filter((category) => category.isActive);
    const [checkDuplicates] = useCheckImportDuplicatesMutation();
    const [importProducts] = useImportProductsMutation();
    const [uploadImportImages] = useUploadImportImagesMutation();
    const [uploadingKey, setUploadingKey] = useState<string>();
    const [pasteKey, setPasteKey] = useState<string>();
    const reviewRef = useRef<HTMLDivElement>(null);
    const scrollToReview = () => window.setTimeout(() => reviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);

    // search tab
    const [query, setQuery] = useState("");
    const [searching, setSearching] = useState(false);
    const [results, setResults] = useState<PhoneMatch[]>([]);
    const [picked, setPicked] = useState<string[]>([]);
    const [indexError, setIndexError] = useState<string>();
    const searchTimer = useRef<number>();

    // several / csv tabs
    const [bulkText, setBulkText] = useState("");
    const [bulkLines, setBulkLines] = useState<LineMatch[]>([]);
    const [csvLines, setCsvLines] = useState<LineMatch[]>([]);
    const [matching, setMatching] = useState(false);

    // review + import
    const [drafts, setDrafts] = useState<ImportDraft[]>([]);
    const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
    const [adding, setAdding] = useState(false);
    const [importing, setImporting] = useState(false);
    const [progress, setProgress] = useState({ done: 0, total: 0 });
    const [bulkCategory, setBulkCategory] = useState<string>();
    const [imageUrlInput, setImageUrlInput] = useState<Record<string, string>>({});

    const runSearch = (value: string) => {
        setQuery(value);
        window.clearTimeout(searchTimer.current);
        if (value.trim().length < 2) { setResults([]); return; }
        searchTimer.current = window.setTimeout(async () => {
            setSearching(true);
            try {
                setResults(await searchPhones(value, 24));
                setIndexError(undefined);
            } catch (error) {
                setIndexError((error as Error).message);
            } finally {
                setSearching(false);
            }
        }, 300);
    };

    const matchLines = async (names: string[], setLines: (lines: LineMatch[]) => void) => {
        const unique = Array.from(new Set(names.map((name) => name.trim()).filter(Boolean)));
        if (!unique.length) { message.warning("Saisissez au moins un nom de produit."); return; }
        if (unique.length > MAX_LINES) { message.error(`Maximum ${MAX_LINES} produits à la fois.`); return; }
        setMatching(true);
        try {
            await loadPhoneIndex();
            const lines = await Promise.all(unique.map(async (name): Promise<LineMatch> => {
                try {
                    const match = await matchOne(name);
                    const chosen = match.results[0]?.slug;
                    return { query: name, status: match.status, results: match.results, chosen, include: match.status === "matched" };
                } catch {
                    return { query: name, status: "error", results: [], include: false };
                }
            }));
            setLines(lines);
            setIndexError(undefined);
        } catch (error) {
            setIndexError((error as Error).message);
        } finally {
            setMatching(false);
        }
    };

    /** Fetches full records, turns them into editable drafts and flags existing similar products. */
    const addToReview = async (slugs: string[]) => {
        const existing = new Set(drafts.map((draft) => draft.sourceSlug));
        const fresh = Array.from(new Set(slugs)).filter((slug) => !existing.has(slug));
        if (!fresh.length) { message.info("Ces produits sont déjà dans la revue."); return; }
        setAdding(true);
        try {
            const loaded = await mapLimited(fresh, DETAIL_CONCURRENCY, async (slug) => {
                try {
                    return phoneToDraft(await fetchPhone(slug), `${slug}-${Date.now()}`);
                } catch {
                    return null;
                }
            });
            const newDrafts = loaded.filter((draft): draft is ImportDraft => Boolean(draft))
                .map((draft) => ({ ...draft, categoryId: bulkCategory ?? activeCategories.find((category) => category.slug === "smartphones")?.id }));
            const failed = loaded.length - newDrafts.length;
            if (failed) message.warning(`${failed} fiche(s) n’ont pas pu être chargées depuis TechAPI.`);
            if (!newDrafts.length) return;

            try {
                const similar = await checkDuplicates({
                    items: newDrafts.map((draft) => ({ key: draft.key, name: draft.name, brand: draft.brand, model: draft.model })),
                }).unwrap();
                newDrafts.forEach((draft) => { draft.similar = similar[draft.key]; });
            } catch {
                message.warning("La vérification des doublons a échoué ; elle sera refaite à l’import.");
            }
            setDrafts((current) => [...current, ...newDrafts]);
            setSelectedKeys((current) => [...current, ...newDrafts.map((draft) => draft.key)]);
            setPicked([]);
            message.success(`${newDrafts.length} produit(s) ajouté(s) à la revue.`);
            scrollToReview();
        } finally {
            setAdding(false);
        }
    };

    const updateDraft = (key: string, patch: Partial<ImportDraft>) =>
        setDrafts((current) => current.map((draft) => (draft.key === key ? { ...draft, ...patch } : draft)));

    /** Dropped, picked or pasted image files: sent to Cloudinary now, then selected for the product. */
    const addImageFiles = async (draft: ImportDraft, files: File[]) => {
        const images = files.filter((file) => file.type.startsWith("image/"));
        if (!images.length) { message.error("Seules les images sont acceptées."); return; }
        if (images.some((file) => file.size > 8 * 1024 * 1024)) { message.error("8 Mo maximum par image."); return; }
        const room = 8 - draft.selectedImages.length;
        if (room <= 0) { message.error("8 images maximum par produit."); return; }
        const formData = new FormData();
        images.slice(0, room).forEach((file) => formData.append("images", file));
        setUploadingKey(draft.key);
        try {
            const urls = await uploadImportImages(formData).unwrap();
            setDrafts((current) => current.map((item) => item.key !== draft.key ? item : {
                ...item,
                images: [...item.images, ...urls.map((url) => ({ url, license: "Ajoutée par l’administrateur" }))],
                selectedImages: [...item.selectedImages, ...urls].slice(0, 8),
            }));
            message.success(`${urls.length} image(s) ajoutée(s).`);
        } catch {
            message.error("L’envoi des images a échoué.");
        } finally {
            setUploadingKey(undefined);
        }
    };

    const removeDraft = (key: string) => {
        setDrafts((current) => current.filter((draft) => draft.key !== key));
        setSelectedKeys((current) => current.filter((selected) => selected !== key));
    };

    // Ctrl+V (no click needed) sends the copied image to the product card under the mouse.
    useEffect(() => {
        const onPaste = (event: ClipboardEvent) => {
            const files = Array.from(event.clipboardData?.files || []);
            const target = drafts.find((draft) => draft.key === pasteKey && draft.status !== "created");
            if (!files.length || !target) return;
            event.preventDefault();
            addImageFiles(target, files);
        };
        window.addEventListener("paste", onPaste);
        return () => window.removeEventListener("paste", onPaste);
    });

    const missingFields = (draft: ImportDraft) => [
        !draft.name.trim() && "nom",
        !draft.price && "prix",
        !draft.categoryId && "catégorie",
        !draft.description.trim() && "description",
        Boolean(draft.oldPrice && draft.price && draft.oldPrice <= draft.price) && "ancien prix > prix",
    ].filter(Boolean) as string[];

    const pending = useMemo(() => drafts.filter((draft) => draft.status !== "created"), [drafts]);

    const runImport = async (keys: string[]) => {
        if (importing) return; // no double submission
        const toImport = drafts.filter((draft) => keys.includes(draft.key) && draft.status !== "created");
        const invalid = toImport.filter((draft) => missingFields(draft).length);
        if (invalid.length) {
            message.error(`${invalid.length} produit(s) incomplet(s) : renseignez prix, catégorie et description.`);
            return;
        }
        if (!toImport.length) { message.info("Aucun produit à importer."); return; }

        setImporting(true);
        setProgress({ done: 0, total: toImport.length });
        let created = 0;
        try {
            for (let start = 0; start < toImport.length; start += IMPORT_CHUNK) {
                const chunk = toImport.slice(start, start + IMPORT_CHUNK);
                const payload: ImportProductPayload[] = chunk.map((draft) => ({
                    key: draft.key,
                    name: draft.name.trim(),
                    brand: draft.brand || undefined,
                    model: draft.model || undefined,
                    description: draft.description.trim().slice(0, 5000),
                    price: draft.price!,
                    oldPrice: draft.oldPrice || null,
                    promoEndsAt: draft.oldPrice && draft.promoEndsAt ? draft.promoEndsAt : null,
                    stock: draft.stock,
                    condition: draft.condition,
                    categoryId: draft.categoryId!,
                    isPublished: draft.isPublished,
                    imageUrls: draft.selectedImages.slice(0, 8),
                    allowSimilar: draft.allowSimilar,
                }));
                try {
                    const response = await importProducts({ products: payload }).unwrap();
                    response.forEach((result) => {
                        if (result.status === "created") created += 1;
                        updateDraft(result.key, {
                            status: result.status,
                            message: result.message,
                            createdSlug: result.slug,
                            ...(result.similar && { similar: result.similar }),
                        });
                    });
                } catch (error) {
                    const text = (error as { data?: { message?: string } })?.data?.message || "Erreur réseau ou serveur";
                    chunk.forEach((draft) => updateDraft(draft.key, { status: "failed", message: text }));
                }
                setProgress({ done: Math.min(start + IMPORT_CHUNK, toImport.length), total: toImport.length });
            }
            message.success(`${created} produit(s) importé(s).`);
        } finally {
            setImporting(false);
        }
    };

    const counts = {
        created: drafts.filter((draft) => draft.status === "created").length,
        duplicate: drafts.filter((draft) => draft.status === "duplicate").length,
        failed: drafts.filter((draft) => draft.status === "failed").length,
    };
    const retryKeys = drafts.filter((draft) => draft.status === "failed" || (draft.status === "duplicate" && draft.allowSimilar)).map((draft) => draft.key);

    const readCsv = (file: File) => {
        if (!/\.csv$/i.test(file.name)) { message.error("Le fichier doit être au format .csv"); return false; }
        if (file.size > 200 * 1024) { message.error("Fichier trop volumineux (200 Ko maximum)."); return false; }
        file.text().then((content) => {
            const names = parseCsvNames(content);
            if (!names.length) { message.error("Aucun nom de produit trouvé dans le fichier."); return; }
            matchLines(names, setCsvLines);
        });
        return false; // never uploaded: parsed in the browser
    };

    const downloadTemplate = () => {
        const url = URL.createObjectURL(new Blob([CSV_TEMPLATE], { type: "text/csv;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "modele-import-produits.csv";
        link.click();
        URL.revokeObjectURL(url);
    };

    /** "Go to the review" shortcut shown beside the add button once something is in the review. */
    const reviewButton = drafts.length > 0 ? (
        <Button size="large" block icon={<ArrowDownOutlined />} onClick={scrollToReview}>
            Voir la revue ({pending.length} à importer)
        </Button>
    ) : null;

    return (
        <ConfigProvider locale={frFR}>
            <div style={{ maxWidth: 1200 }}>
                <Typography.Title level={3} style={{ marginBottom: 4 }}>Import de produits</Typography.Title>
                <Typography.Paragraph type="secondary">
                    Recherchez des smartphones dans la base ouverte TechAPI, vérifiez les fiches, puis importez-les dans le catalogue.
                    Les caractéristiques inconnues restent vides ; rien n’est publié sans votre accord.
                </Typography.Paragraph>
                {indexError && <Alert className="mb-3" type="error" showIcon message={indexError} />}

                <Card className="mb-4">
                    <Tabs
                        items={[
                            {
                                key: "search",
                                label: "Recherche",
                                children: (
                                    <>
                                        <AutoComplete
                                            style={{ width: "100%", maxWidth: 560 }}
                                            value={query}
                                            onSearch={runSearch}
                                            onChange={runSearch}
                                            options={results.slice(0, 8).map((result) => ({ value: result.name }))}
                                        >
                                            <Input
                                                size="large"
                                                allowClear
                                                prefix={<SearchOutlined />}
                                                suffix={searching ? <ReloadOutlined spin /> : null}
                                                placeholder="Marque, modèle ou nom : ex. iphone 15 pro, galaxy a55…"
                                            />
                                        </AutoComplete>
                                        <Typography.Paragraph type="secondary" className="mt-2 mb-3" style={{ fontSize: 12 }}>
                                            La première recherche charge l’index TechAPI (~1,3 Mo), ensuite tout est instantané.
                                        </Typography.Paragraph>
                                        {results.length > 0 ? (
                                            <>
                                                <Space className="mb-2" wrap>
                                                    <Button size="small" onClick={() => setPicked(results.map((result) => result.slug))}>Tout sélectionner</Button>
                                                    <Button size="small" onClick={() => setPicked([])}>Tout désélectionner</Button>
                                                </Space>
                                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: 10 }}>
                                                    {results.map((result) => {
                                                        const checked = picked.includes(result.slug);
                                                        return (
                                                            <Card
                                                                key={result.slug}
                                                                size="small"
                                                                hoverable
                                                                onClick={() => setPicked((current) => checked ? current.filter((slug) => slug !== result.slug) : [...current, result.slug])}
                                                                style={{ borderColor: checked ? "var(--color-text)" : undefined, background: checked ? "var(--color-primary-softer)" : undefined }}
                                                            >
                                                                <Checkbox checked={checked} style={{ float: "right" }} />
                                                                <Typography.Text type="secondary" style={{ fontSize: 11, textTransform: "uppercase" }}>{result.brand}</Typography.Text>
                                                                <div style={{ fontWeight: 700 }}>{result.name}</div>
                                                                <Typography.Text type="secondary" style={{ fontSize: 12 }}>{matchSummary(result) || "Caractéristiques limitées"}</Typography.Text>
                                                            </Card>
                                                        );
                                                    })}
                                                </div>
                                                <div style={stickyBar}>
                                                    <Button
                                                        type="primary"
                                                        size="large"
                                                        block
                                                        icon={<CloudDownloadOutlined />}
                                                        disabled={!picked.length}
                                                        loading={adding}
                                                        onClick={() => addToReview(picked)}
                                                    >
                                                        Ajouter à la revue ({picked.length})
                                                    </Button>
                                                    {reviewButton}
                                                </div>
                                            </>
                                        ) : query.trim().length >= 2 && !searching ? <Empty description="Aucun résultat" /> : null}
                                    </>
                                ),
                            },
                            {
                                key: "bulk",
                                label: "Plusieurs produits",
                                children: (
                                    <>
                                        <Input.TextArea
                                            rows={6}
                                            value={bulkText}
                                            onChange={(event) => setBulkText(event.target.value)}
                                            placeholder={"Un produit par ligne :\niPhone 15 Pro\nGalaxy S24 Ultra\nRedmi Note 13"}
                                            style={{ maxWidth: 560 }}
                                        />
                                        <div className="mt-2">
                                            <Button icon={<SearchOutlined />} loading={matching} onClick={() => matchLines(bulkText.split(/\r?\n/), setBulkLines)}>
                                                Rechercher tous les modèles
                                            </Button>
                                        </div>
                                        <MatchTable lines={bulkLines} onChange={setBulkLines} onAdd={addToReview} adding={adding} reviewButton={reviewButton} />
                                    </>
                                ),
                            },
                            {
                                key: "csv",
                                label: "Fichier CSV",
                                children: (
                                    <>
                                        <Space className="mb-3" wrap>
                                            <Button icon={<DownloadOutlined />} onClick={downloadTemplate}>Télécharger le modèle CSV</Button>
                                            <Typography.Text type="secondary">Une colonne « nom » (ou la 1re colonne), 200 lignes maximum.</Typography.Text>
                                        </Space>
                                        <Upload.Dragger accept=".csv,text/csv" multiple={false} showUploadList={false} beforeUpload={readCsv} disabled={matching}>
                                            <p className="ant-upload-drag-icon"><InboxOutlined /></p>
                                            <p className="ant-upload-text">{matching ? "Analyse en cours…" : "Cliquez ou déposez votre fichier CSV ici"}</p>
                                        </Upload.Dragger>
                                        <MatchTable lines={csvLines} onChange={setCsvLines} onAdd={addToReview} adding={adding} reviewButton={reviewButton} />
                                    </>
                                ),
                            },
                        ]}
                    />
                </Card>

                {drafts.length > 0 && (
                    <div ref={reviewRef} style={{ scrollMarginTop: 80 }}>
                    <Card
                        title={`Revue avant import (${drafts.length})`}
                        extra={
                            <Space wrap>
                                <Select
                                    allowClear
                                    placeholder="Catégorie pour tous"
                                    style={{ width: 180 }}
                                    value={bulkCategory}
                                    onChange={(value) => {
                                        setBulkCategory(value);
                                        if (value) setDrafts((current) => current.map((draft) => draft.status === "created" ? draft : { ...draft, categoryId: value }));
                                    }}
                                    options={activeCategories.map((category) => ({ value: category.id, label: category.name }))}
                                />
                                <Button onClick={() => setSelectedKeys(pending.map((draft) => draft.key))}>Tout sélectionner</Button>
                                <Button onClick={() => setSelectedKeys([])}>Tout désélectionner</Button>
                            </Space>
                        }
                    >
                        {(importing || progress.total > 0) && (
                            <div className="mb-3">
                                <Progress percent={progress.total ? Math.round((progress.done / progress.total) * 100) : 0} status={importing ? "active" : "normal"} strokeColor="#171717" />
                                <Space wrap>
                                    <Tag color="green">{counts.created} importé(s)</Tag>
                                    <Tag color="orange">{counts.duplicate} doublon(s) bloqué(s)</Tag>
                                    <Tag color="red">{counts.failed} échec(s)</Tag>
                                    {retryKeys.length > 0 && !importing && (
                                        <Button size="small" icon={<ReloadOutlined />} onClick={() => runImport(retryKeys)}>
                                            Réessayer ({retryKeys.length})
                                        </Button>
                                    )}
                                </Space>
                            </div>
                        )}

                        <Space direction="vertical" size={14} style={{ width: "100%" }}>
                            {drafts.map((draft) => {
                                const missing = missingFields(draft);
                                const done = draft.status === "created";
                                return (
                                    <Card
                                        key={draft.key}
                                        size="small"
                                        onMouseEnter={() => setPasteKey(draft.key)}
                                        style={{ borderColor: done ? "var(--color-success-border)" : draft.status ? "var(--color-error-border)" : undefined, opacity: done ? 0.75 : 1 }}
                                        title={
                                            <Space wrap>
                                                <Checkbox
                                                    disabled={done || importing}
                                                    checked={selectedKeys.includes(draft.key)}
                                                    onChange={(event) => setSelectedKeys((current) => event.target.checked ? [...current, draft.key] : current.filter((key) => key !== draft.key))}
                                                />
                                                <span>{draft.name || "Sans nom"}</span>
                                                {done && <Tag color="green">Importé</Tag>}
                                                {draft.status === "duplicate" && <Tag color="orange">Doublon</Tag>}
                                                {draft.status === "failed" && <Tag color="red">Échec</Tag>}
                                                {!done && missing.length > 0 && <Tag>À compléter : {missing.join(", ")}</Tag>}
                                            </Space>
                                        }
                                        extra={done && draft.createdSlug ? (
                                            <Link href={`/products/${draft.createdSlug}`} target="_blank">Voir</Link>
                                        ) : (
                                            <Button type="text" danger icon={<DeleteOutlined />} aria-label="Retirer de la revue" onClick={() => removeDraft(draft.key)} disabled={importing} />
                                        )}
                                    >
                                        {draft.message && !done && <Alert className="mb-2" type={draft.status === "duplicate" ? "warning" : "error"} showIcon message={draft.message} />}
                                        {draft.similar && draft.similar.length > 0 && !done && (
                                            <Alert
                                                className="mb-2"
                                                type="warning"
                                                icon={<WarningOutlined />}
                                                showIcon
                                                message={
                                                    <span>
                                                        Produit(s) similaire(s) déjà dans le catalogue :{" "}
                                                        {draft.similar.map((product, index) => (
                                                            <span key={product.id}>{index > 0 && ", "}<Link href={`/products/${product.slug}`} target="_blank">{product.name}</Link></span>
                                                        ))}
                                                    </span>
                                                }
                                                description={
                                                    <Checkbox checked={draft.allowSimilar} onChange={(event) => updateDraft(draft.key, { allowSimilar: event.target.checked })}>
                                                        Créer quand même un nouveau produit (l’existant n’est jamais modifié)
                                                    </Checkbox>
                                                }
                                            />
                                        )}

                                        <fieldset disabled={done} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
                                            <label>Nom<Input value={draft.name} onChange={(event) => updateDraft(draft.key, { name: event.target.value })} /></label>
                                            <label>Marque<Input value={draft.brand} onChange={(event) => updateDraft(draft.key, { brand: event.target.value })} /></label>
                                            <label>Modèle<Input value={draft.model} onChange={(event) => updateDraft(draft.key, { model: event.target.value })} /></label>
                                            <label>Catégorie
                                                <Select
                                                    style={{ width: "100%" }}
                                                    value={draft.categoryId}
                                                    onChange={(value) => updateDraft(draft.key, { categoryId: value })}
                                                    options={activeCategories.map((category) => ({ value: category.id, label: category.name }))}
                                                    placeholder="Choisir"
                                                    status={!draft.categoryId ? "error" : undefined}
                                                />
                                            </label>
                                            <label>Prix de vente (DT)
                                                <InputNumber style={{ width: "100%" }} min={0.001} precision={3} value={draft.price} onChange={(value) => updateDraft(draft.key, { price: value ?? undefined })} status={!draft.price ? "error" : undefined} />
                                            </label>
                                            <label>Ancien prix barré (promo)
                                                <InputNumber
                                                    style={{ width: "100%" }}
                                                    min={0.001}
                                                    precision={3}
                                                    placeholder="Vide = pas de promo"
                                                    value={draft.oldPrice}
                                                    status={draft.oldPrice && draft.price && draft.oldPrice <= draft.price ? "error" : undefined}
                                                    onChange={(value) => updateDraft(draft.key, { oldPrice: value ?? undefined, ...(value ? {} : { promoEndsAt: undefined }) })}
                                                />
                                                <small style={{ color: "var(--color-text-subtle)" }}>Laisser vide s’il n’y a pas de promotion.</small>
                                            </label>
                                            <label>Fin de la promo (vente flash)
                                                <DatePicker
                                                    style={{ width: "100%" }}
                                                    showTime={{ format: "HH:mm" }}
                                                    format="DD/MM/YYYY HH:mm"
                                                    disabled={done || !draft.oldPrice}
                                                    disabledDate={(date) => date.isBefore(dayjs(), "day")}
                                                    value={draft.promoEndsAt ? dayjs(draft.promoEndsAt) : null}
                                                    onChange={(value) => updateDraft(draft.key, { promoEndsAt: value ? value.toISOString() : undefined })}
                                                />
                                                <small style={{ color: "var(--color-text-subtle)" }}>Optionnel : affiche un compte à rebours.</small>
                                            </label>
                                            <label>Stock<InputNumber style={{ width: "100%" }} min={0} precision={0} value={draft.stock} onChange={(value) => updateDraft(draft.key, { stock: Number(value ?? 0) })} /></label>
                                            <label>État
                                                <Select style={{ width: "100%" }} value={draft.condition} onChange={(value) => updateDraft(draft.key, { condition: value })}
                                                    options={[{ value: "new", label: "Neuf" }, { value: "used", label: "Occasion" }]} />
                                            </label>
                                            <label>Publier
                                                <div><Switch checked={draft.isPublished} onChange={(checked) => updateDraft(draft.key, { isPublished: checked })} checkedChildren="Oui" unCheckedChildren="Non" /></div>
                                            </label>
                                        </fieldset>

                                        <label className="mt-2" style={{ display: "block" }}>
                                            Description et caractéristiques (modifiables)
                                            <Input.TextArea autoSize={{ minRows: 4, maxRows: 14 }} value={draft.description} disabled={done}
                                                onChange={(event) => updateDraft(draft.key, { description: event.target.value })} />
                                        </label>

                                        <div className="mt-2">
                                            <Typography.Text strong>Images</Typography.Text>{" "}
                                            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                                                Les images cochées sont copiées dans votre stockage (Cloudinary) à l’import. Vérifiez la licence avant de les utiliser.
                                            </Typography.Text>
                                            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 8 }}>
                                                {draft.images.length === 0 && <Typography.Text type="secondary">Aucune image libre fournie par la source : ajoutez un lien ci-dessous ou des photos plus tard depuis Produits.</Typography.Text>}
                                                {draft.images.map((image) => {
                                                    const checked = draft.selectedImages.includes(image.url);
                                                    const isMain = draft.selectedImages[0] === image.url;
                                                    return (
                                                        <div key={image.url} style={{ width: 112, border: `2px solid ${isMain ? "var(--color-primary)" : checked ? "var(--color-text)" : "var(--color-border-soft)"}`, borderRadius: 10, padding: 4 }}>
                                                            <Image src={image.url} alt="" width={100} height={100} style={{ objectFit: "contain" }} />
                                                            <Checkbox disabled={done} checked={checked} onChange={(event) => updateDraft(draft.key, {
                                                                selectedImages: event.target.checked ? [...draft.selectedImages, image.url] : draft.selectedImages.filter((url) => url !== image.url),
                                                            })}>Utiliser</Checkbox>
                                                            {checked && !isMain && !done && (
                                                                <Button size="small" type="link" style={{ padding: 0 }} onClick={() => updateDraft(draft.key, {
                                                                    selectedImages: [image.url, ...draft.selectedImages.filter((url) => url !== image.url)],
                                                                })}>Principale</Button>
                                                            )}
                                                            {isMain && <Tag color="gold" style={{ marginTop: 2 }}>Principale</Tag>}
                                                            <Tooltip title={image.attribution || "Licence non précisée"}>
                                                                <div style={{ fontSize: 10, color: "var(--color-text-subtle)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{image.license || "Licence inconnue"}</div>
                                                            </Tooltip>
                                                            {!done && (
                                                                <Button size="small" type="text" danger style={{ padding: 0 }} onClick={() => updateDraft(draft.key, {
                                                                    images: draft.images.filter((item) => item.url !== image.url),
                                                                    selectedImages: draft.selectedImages.filter((url) => url !== image.url),
                                                                })}>Retirer</Button>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                            {!done && (
                                                <div style={{ marginTop: 10 }}>
                                                    <Upload.Dragger
                                                        accept="image/*"
                                                        multiple
                                                        showUploadList={false}
                                                        disabled={uploadingKey === draft.key}
                                                        beforeUpload={(file, fileList) => {
                                                            // called once per file: send the whole batch on the first one
                                                            if (file === fileList[0]) addImageFiles(draft, fileList as File[]);
                                                            return false;
                                                        }}
                                                        style={{ background: "var(--color-bg)" }}
                                                    >
                                                        <p className="ant-upload-drag-icon" style={{ marginBottom: 6 }}>
                                                            {uploadingKey === draft.key ? <ReloadOutlined spin /> : <CloudUploadOutlined />}
                                                        </p>
                                                        <p className="ant-upload-text" style={{ fontSize: 14 }}>
                                                            {uploadingKey === draft.key ? "Envoi des images…" : "Glissez-déposez vos images ici ou cliquez pour choisir"}
                                                        </p>
                                                        <p className="ant-upload-hint" style={{ fontSize: 12 }}>
                                                            {pasteKey === draft.key ? "Ctrl+V colle l’image copiée dans ce produit" : "Survolez ce produit puis faites Ctrl+V pour coller une image"} · 8 Mo max
                                                        </p>
                                                    </Upload.Dragger>
                                                </div>
                                            )}
                                            {!done && (
                                                <Space.Compact style={{ maxWidth: 520, width: "100%", marginTop: 8 }}>
                                                    <Input
                                                        prefix={<LinkOutlined />}
                                                        placeholder="Ajouter une image par lien https:// (dont vous avez les droits)"
                                                        value={imageUrlInput[draft.key] || ""}
                                                        onChange={(event) => setImageUrlInput((current) => ({ ...current, [draft.key]: event.target.value }))}
                                                    />
                                                    <Button onClick={() => {
                                                        const url = (imageUrlInput[draft.key] || "").trim();
                                                        if (!/^https:\/\/\S+$/.test(url)) { message.error("Lien d’image invalide (https:// requis)."); return; }
                                                        if (draft.selectedImages.length >= 8) { message.error("8 images maximum."); return; }
                                                        updateDraft(draft.key, {
                                                            images: [...draft.images, { url, license: "Fournie par l’administrateur" }],
                                                            selectedImages: [...draft.selectedImages, url],
                                                        });
                                                        setImageUrlInput((current) => ({ ...current, [draft.key]: "" }));
                                                    }}>Ajouter</Button>
                                                </Space.Compact>
                                            )}
                                        </div>
                                    </Card>
                                );
                            })}
                        </Space>

                        <div style={stickyBar}>
                            <Button type="primary" size="large" loading={importing} disabled={!selectedKeys.length}
                                onClick={() => runImport(selectedKeys)}>
                                Importer la sélection ({drafts.filter((draft) => selectedKeys.includes(draft.key) && draft.status !== "created").length})
                            </Button>
                            <Button size="large" loading={importing} disabled={!pending.length} onClick={() => runImport(pending.map((draft) => draft.key))}>
                                Importer tout ({pending.length})
                            </Button>
                        </div>
                    </Card>
                    </div>
                )}
            </div>
        </ConfigProvider>
    );
};

export default ProductImporterPage;
