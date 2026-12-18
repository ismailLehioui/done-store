'use client';

import FBreadCrumb from "@/components/UI/FBreadCrumb";
import { USER_ROLE } from "@/constants/role";
import { useGetAdminsQuery, useRevokeAdminMutation } from "@/redux/api/customersApi";
import { getUserInfo } from "@/service/auth.service";
import { CrownOutlined, UserAddOutlined, UserDeleteOutlined, UserOutlined } from "@ant-design/icons";
import { Avatar, Button, Card, Popconfirm, Space, Table, Tag, Typography, message } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useEffect, useState } from "react";

type TeamMember = {
    id: string;
    name: string;
    email: string;
    role: USER_ROLE;
    profileImg?: string | null;
    createdAt: string;
};

const errorMessage = (error: unknown, fallback: string) =>
    (error as { data?: { message?: string } })?.data?.message || (error as { message?: string })?.message || fallback;

export default function TeamPage() {
    const { data, isLoading } = useGetAdminsQuery({});
    const [revokeAdmin] = useRevokeAdminMutation();
    const [me, setMe] = useState<{ id?: string; role?: string }>({});
    const [revokingId, setRevokingId] = useState<string>();
    useEffect(() => {
        const info = getUserInfo();
        setMe({ id: info?.id, role: info?.role as string | undefined });
    }, []);
    const isSuperAdmin = me.role === USER_ROLE.SUPER_ADMIN;
    const members: TeamMember[] = Array.isArray(data) ? data : [];

    const revoke = async (member: TeamMember) => {
        setRevokingId(member.id);
        try {
            await revokeAdmin(member.id).unwrap();
            message.success(`${member.name} n’est plus administrateur.`);
        } catch (error) {
            message.error(errorMessage(error, "Impossible de retirer les droits."));
        } finally {
            setRevokingId(undefined);
        }
    };

    const columns = [
        {
            title: "Membre",
            key: "member",
            render: (_: unknown, member: TeamMember) => (
                <Space>
                    <Avatar src={member.profileImg || undefined} icon={<UserOutlined />} />
                    <div>
                        <div style={{ fontWeight: 600 }}>
                            {member.name}{member.id === me.id && <Tag style={{ marginLeft: 8 }}>Vous</Tag>}
                        </div>
                        <Typography.Text type="secondary" style={{ fontSize: 13 }}>{member.email}</Typography.Text>
                    </div>
                </Space>
            ),
        },
        {
            title: "Rôle",
            dataIndex: "role",
            key: "role",
            render: (role: USER_ROLE) => role === USER_ROLE.SUPER_ADMIN
                ? <Tag color="gold" icon={<CrownOutlined />}>Super admin</Tag>
                : <Tag>Administrateur</Tag>,
        },
        {
            title: "Membre depuis",
            dataIndex: "createdAt",
            key: "createdAt",
            responsive: ["md" as const],
            render: (date: string) => dayjs(date).format("DD/MM/YYYY"),
        },
        ...(isSuperAdmin ? [{
            title: "",
            key: "actions",
            align: "right" as const,
            render: (_: unknown, member: TeamMember) => member.role === USER_ROLE.ADMIN && member.id !== me.id ? (
                <Popconfirm
                    title="Retirer les droits d’administrateur ?"
                    description="Son compte redevient un compte client. Rien n’est supprimé."
                    okText="Retirer"
                    cancelText="Annuler"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => revoke(member)}
                >
                    <Button danger icon={<UserDeleteOutlined />} loading={revokingId === member.id}>Retirer les droits</Button>
                </Popconfirm>
            ) : null,
        }] : []),
    ];

    return (
        <>
            <FBreadCrumb items={[{ label: "Tableau de bord", link: "/admin/dashboard" }, { label: "Équipe", link: "" }]} />
            <Card
                style={{ marginTop: 12 }}
                title={<span>Équipe <Typography.Text type="secondary" style={{ fontWeight: 400 }}>· {members.length} membre(s)</Typography.Text></span>}
                extra={isSuperAdmin && (
                    <Link href="/admin/team/new">
                        <Button type="primary" icon={<UserAddOutlined />}>Ajouter un administrateur</Button>
                    </Link>
                )}
            >
                {!isSuperAdmin && me.role && (
                    <Typography.Paragraph type="secondary">
                        Seul un super admin peut ajouter un administrateur ou retirer ses droits.
                    </Typography.Paragraph>
                )}
                <Table
                    rowKey="id"
                    loading={isLoading}
                    columns={columns}
                    dataSource={members}
                    pagination={false}
                    scroll={{ x: 560 }}
                />
            </Card>
        </>
    );
}
