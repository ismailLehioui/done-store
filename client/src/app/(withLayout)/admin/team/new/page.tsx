'use client';

import FBreadCrumb from "@/components/UI/FBreadCrumb";
import { USER_ROLE } from "@/constants/role";
import { usePromoteAdminMutation } from "@/redux/api/customersApi";
import { getUserInfo } from "@/service/auth.service";
import { UserAddOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Form, Input, Result, message } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function NewAdminPage() {
    const router = useRouter();
    const [promoteAdmin, { isLoading }] = usePromoteAdminMutation();
    const [role, setRole] = useState<string>();
    useEffect(() => setRole(getUserInfo()?.role as string | undefined), []);

    const submit = async ({ email }: { email: string }) => {
        try {
            const member = await promoteAdmin(email.trim()).unwrap();
            message.success(`${member?.name || email} est maintenant administrateur.`);
            router.push("/admin/team");
        } catch (error) {
            message.error((error as { data?: { message?: string } })?.data?.message || "Impossible d’ajouter cet administrateur.");
        }
    };

    return (
        <>
            <FBreadCrumb items={[
                { label: "Tableau de bord", link: "/admin/dashboard" },
                { label: "Équipe", link: "/admin/team" },
                { label: "Nouvel administrateur", link: "" },
            ]} />
            <Card style={{ marginTop: 12, maxWidth: 620 }} title="Nouvel administrateur">
                {role && role !== USER_ROLE.SUPER_ADMIN ? (
                    <Result
                        status="403"
                        title="Accès réservé"
                        subTitle="Seul un super admin peut ajouter un administrateur."
                        extra={<Link href="/admin/team"><Button>Retour à l’équipe</Button></Link>}
                    />
                ) : (
                    <>
                        <Alert
                            type="info"
                            showIcon
                            style={{ marginBottom: 20 }}
                            message="Comment ça marche ?"
                            description={<>
                                1. La personne crée d’abord son compte sur la page <b>Inscription</b> du site.<br />
                                2. Saisissez ici son adresse e-mail : son compte reçoit les droits d’administrateur.<br />
                                Vous ne connaissez jamais son mot de passe, et vous pourrez retirer ses droits à tout moment.
                            </>}
                        />
                        <Form layout="vertical" onFinish={submit} requiredMark={false}>
                            <Form.Item
                                name="email"
                                label="Adresse e-mail du compte"
                                rules={[
                                    { required: true, message: "Saisissez une adresse e-mail." },
                                    { type: "email", message: "Adresse e-mail invalide." },
                                ]}
                            >
                                <Input size="large" placeholder="prenom.nom@exemple.com" autoComplete="off" />
                            </Form.Item>
                            <div className="d-flex gap-2 justify-content-end">
                                <Link href="/admin/team"><Button size="large">Annuler</Button></Link>
                                <Button type="primary" size="large" htmlType="submit" loading={isLoading} icon={<UserAddOutlined />}>
                                    Donner les droits d’administrateur
                                </Button>
                            </div>
                        </Form>
                    </>
                )}
            </Card>
        </>
    );
}
