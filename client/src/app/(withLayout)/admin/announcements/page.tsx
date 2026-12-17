"use client";

import {
    Alert,
    Button,
    ConfigProvider,
    Form,
    Image,
    Input,
    InputNumber,
    message,
    Modal,
    Popconfirm,
    Select,
    Space,
    Switch,
    Table,
    Tag,
    Upload,
} from "antd";
import frFR from "antd/locale/fr_FR";
import type { UploadFile } from "antd/es/upload/interface";
import { DeleteOutlined, EditOutlined, PlusOutlined, UploadOutlined } from "@ant-design/icons";
import Link from "next/link";
import { useState } from "react";
import {
    useAddAnnouncementMutation,
    useDeleteAnnouncementMutation,
    useGetAdminAnnouncementsQuery,
    useUpdateAnnouncementMutation,
} from "@/redux/api/announcementsApi";
import { Announcement, AnnouncementPlacement, announcementPlacementLabels } from "@/types/announcements";

const placementOptions = (Object.keys(announcementPlacementLabels) as AnnouncementPlacement[])
    .map((value) => ({ value, label: announcementPlacementLabels[value] }));
import CtaLinkPicker from "./CtaLinkPicker";

type AnnouncementFormValues = {
    title: string;
    subtitle?: string;
    badge?: string;
    ctaLabel?: string;
    ctaLink?: string;
    placement: AnnouncementPlacement;
    sortOrder: number;
    isActive: boolean;
};

const getErrorMessage = (error: unknown, fallback: string) => {
    if (typeof error === "object" && error !== null && "data" in error) {
        const data = (error as { data?: { message?: string } }).data;
        if (data?.message) return data.message;
    }
    return fallback;
};

export default function AdminAnnouncementsPage() {
    const [form] = Form.useForm<AnnouncementFormValues>();
    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<Announcement | null>(null);
    const [imageFiles, setImageFiles] = useState<UploadFile[]>([]);
    const { data: announcements = [], isLoading, error } = useGetAdminAnnouncementsQuery();
    const [addAnnouncement, { isLoading: creating }] = useAddAnnouncementMutation();
    const [updateAnnouncement, { isLoading: updating }] = useUpdateAnnouncementMutation();
    const [deleteAnnouncement] = useDeleteAnnouncementMutation();
    const unauthorized = typeof error === "object" && error !== null && "status" in error
        && (error.status === 401 || error.status === 403);

    const openCreate = () => {
        setEditing(null);
        setImageFiles([]);
        form.resetFields();
        form.setFieldsValue({ sortOrder: announcements.length, isActive: true, placement: "slider" });
        setModalOpen(true);
    };

    const openEdit = (announcement: Announcement) => {
        setEditing(announcement);
        setImageFiles([]);
        form.setFieldsValue({
            title: announcement.title,
            subtitle: announcement.subtitle || "",
            badge: announcement.badge || "",
            ctaLabel: announcement.ctaLabel || "",
            ctaLink: announcement.ctaLink || "",
            placement: announcement.placement,
            sortOrder: announcement.sortOrder,
            isActive: announcement.isActive,
        });
        setModalOpen(true);
    };

    const submit = async (values: AnnouncementFormValues) => {
        const file = imageFiles[0]?.originFileObj;
        if (!editing && !file) {
            message.error("Ajoutez une image pour l’annonce.");
            return;
        }
        const formData = new FormData();
        formData.append("data", JSON.stringify(values));
        if (file) formData.append("image", file);

        try {
            if (editing) await updateAnnouncement({ id: editing.id, data: formData }).unwrap();
            else await addAnnouncement(formData).unwrap();
            message.success(editing ? "Annonce mise à jour." : "Annonce créée.");
            setModalOpen(false);
        } catch (err) {
            message.error(getErrorMessage(err, "Impossible d’enregistrer l’annonce."));
        }
    };

    const toggleActive = async (announcement: Announcement, isActive: boolean) => {
        const formData = new FormData();
        formData.append("data", JSON.stringify({ isActive }));
        try {
            await updateAnnouncement({ id: announcement.id, data: formData }).unwrap();
        } catch (err) {
            message.error(getErrorMessage(err, "Impossible de modifier l’annonce."));
        }
    };

    const remove = async (id: string) => {
        try {
            await deleteAnnouncement(id).unwrap();
            message.success("Annonce supprimée.");
        } catch (err) {
            message.error(getErrorMessage(err, "Impossible de supprimer l’annonce."));
        }
    };

    const columns = [
        {
            title: "Image",
            dataIndex: "image",
            key: "image",
            width: 130,
            render: (image: string) => <Image src={image} alt="" width={110} height={60} style={{ objectFit: "cover", borderRadius: 6 }} />,
        },
        {
            title: "Annonce",
            key: "title",
            render: (_: unknown, item: Announcement) => (
                <div>
                    {item.badge && <Tag color="red">{item.badge}</Tag>}
                    <strong>{item.title}</strong>
                    {item.subtitle && <div className="text-muted small">{item.subtitle}</div>}
                </div>
            ),
        },
        {
            title: "Emplacement",
            dataIndex: "placement",
            key: "placement",
            width: 210,
            filters: placementOptions.map(({ value, label }) => ({ value, text: label })),
            onFilter: (value: unknown, item: Announcement) => item.placement === value,
            render: (placement: AnnouncementPlacement) => (
                <Tag color={placement === "slider" ? "gold" : "blue"}>{announcementPlacementLabels[placement]}</Tag>
            ),
        },
        { title: "Ordre", dataIndex: "sortOrder", key: "sortOrder", width: 80 },
        {
            title: "Visible",
            key: "isActive",
            width: 90,
            render: (_: unknown, item: Announcement) => (
                <Switch checked={item.isActive} onChange={(checked) => toggleActive(item, checked)} />
            ),
        },
        {
            title: "Actions",
            key: "actions",
            width: 120,
            render: (_: unknown, item: Announcement) => (
                <Space>
                    <Button icon={<EditOutlined />} onClick={() => openEdit(item)} aria-label="Modifier" />
                    <Popconfirm title="Supprimer cette annonce ?" okText="Supprimer" cancelText="Annuler" onConfirm={() => remove(item.id)}>
                        <Button danger icon={<DeleteOutlined />} aria-label="Supprimer" />
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <ConfigProvider locale={frFR}>
            <div className="container-fluid py-3">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                    <h1 className="h3 fw-bold m-0">Annonces de l’accueil</h1>
                    <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Nouvelle annonce</Button>
                </div>
                <p className="text-muted mb-3">
                    Carrousel d’accueil : image produit détourée (PNG transparent) conseillée. Bannières de section : image verticale (environ 600 × 900 px).
                </p>
                {Boolean(error) && (
                    <Alert
                        className="mb-3"
                        type="error"
                        showIcon
                        message={unauthorized
                            ? "Reconnectez-vous avec un compte administrateur pour gérer les annonces."
                            : "Impossible de charger les annonces."}
                        action={unauthorized && <Link href="/login">Se connecter</Link>}
                    />
                )}
                <div className="table-responsive">
                    <Table rowKey="id" loading={isLoading} columns={columns} dataSource={announcements} pagination={false} />
                </div>

                <Modal
                    title={editing ? "Modifier l’annonce" : "Nouvelle annonce"}
                    open={modalOpen}
                    onCancel={() => setModalOpen(false)}
                    onOk={() => form.submit()}
                    okText="Enregistrer"
                    cancelText="Annuler"
                    confirmLoading={creating || updating}
                    destroyOnClose
                >
                    <Form form={form} layout="vertical" onFinish={submit}>
                        <Form.Item
                            name="placement"
                            label="Emplacement"
                            extra="Carrousel en haut de l’accueil, ou bannière verticale à côté d’une section produits (seule la 1re bannière active de chaque section s’affiche)."
                            rules={[{ required: true }]}
                        >
                            <Select options={placementOptions} />
                        </Form.Item>
                        <Form.Item name="title" label="Titre" rules={[{ required: true, min: 2, message: "Saisissez un titre." }]}>
                            <Input maxLength={120} showCount />
                        </Form.Item>
                        <Form.Item name="subtitle" label="Sous-titre">
                            <Input.TextArea maxLength={300} showCount rows={2} />
                        </Form.Item>
                        <Form.Item name="badge" label="Étiquette (ex. -20, Nouveau)">
                            <Input maxLength={40} />
                        </Form.Item>
                        <Form.Item
                            name="ctaLink"
                            label="Le bouton mène vers"
                            extra="Choisissez une page, une catégorie ou un produit. Laissez vide pour ne pas afficher de bouton."
                            rules={[{
                                pattern: /^(\/|https?:\/\/)/,
                                message: "Le lien doit commencer par / ou https://",
                            }]}
                        >
                            <CtaLinkPicker
                                onSuggestLabel={(label) => {
                                    if (!form.getFieldValue("ctaLabel")) form.setFieldValue("ctaLabel", label);
                                }}
                            />
                        </Form.Item>
                        <Form.Item name="ctaLabel" label="Texte du bouton">
                            <Input maxLength={40} placeholder="Découvrir" />
                        </Form.Item>
                        <div className="row">
                            <Form.Item className="col-6" name="sortOrder" label="Ordre d’affichage">
                                <InputNumber min={0} max={1000} precision={0} className="w-100" />
                            </Form.Item>
                            <Form.Item className="col-6" name="isActive" label="Visible" valuePropName="checked">
                                <Switch />
                            </Form.Item>
                        </div>
                        <Form.Item label={editing ? "Remplacer l’image (optionnel)" : "Image"} required={!editing}>
                            {editing && !imageFiles.length && (
                                <Image src={editing.image} alt="" width={160} height={70} style={{ objectFit: "cover", borderRadius: 6 }} className="mb-2" />
                            )}
                            <Upload
                                accept="image/*"
                                listType="picture"
                                maxCount={1}
                                fileList={imageFiles}
                                beforeUpload={() => false}
                                onChange={({ fileList }) => setImageFiles(fileList.slice(-1))}
                            >
                                <Button icon={<UploadOutlined />}>Choisir une image</Button>
                            </Upload>
                        </Form.Item>
                    </Form>
                </Modal>
            </div>
        </ConfigProvider>
    );
}
