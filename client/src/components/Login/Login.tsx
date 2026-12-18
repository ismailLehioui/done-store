"use client";

import { message } from "antd";
import { ArrowLeftOutlined, CheckCircleFilled } from "@ant-design/icons";
import logo from "@/assets/logo-dark.png";
import Image from "next/image";
import FormInput from "@/components/Forms/FormInput";
import { SubmitHandler } from "react-hook-form";
import { useUserLoginMutation } from "@/redux/api/authApi";
import { setUserInfo } from "@/service/auth.service";
import { useRouter } from "next/navigation";
import Form from "../Forms/Form";
import Link from "next/link";
import { useEffect, useState } from "react";
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { useGoogleLoginMutation } from '@/redux/api/authApi';
// Same look as the sign-up page.
import styles from "../SignUp/signup.module.css";

const benefits = [
    "Retrouvez votre panier et vos favoris",
    "Suivez vos réparations en temps réel",
    "Profitez des offres réservées aux membres",
];

type FormValues = {
    id: string;
    password: string;
};

const LoginPage = () => {
    const [errorMessage, setErrorMessage] = useState<string>();
    const router = useRouter();
    const [userLogin, { isError, isSuccess, error, data, isLoading }] = useUserLoginMutation();
    const [googleLogin] = useGoogleLoginMutation();

    const onSubmit: SubmitHandler<FormValues> = async (data: any) => {
        setErrorMessage(undefined);
        try {
            const res = await userLogin(data).unwrap();
            if (res && res.accessToken) {
                setUserInfo({ accessToken: res.accessToken })
            }
        } catch (err: any) {

        }
    };
    useEffect(() => {
        if (isError && error) {
            //@ts-ignore
            setErrorMessage(error?.data?.message || "E-mail ou mot de passe incorrect")
        }
        if (isSuccess && data) {
            message.success("Connexion réussie");
            const routing = data?.user?.role === 'customer' ? '/customer/dashboard' : '/admin/dashboard'
            router.push(routing)
        }
    }, [isError, error, isSuccess, data, router])

    const handleGoogleSuccess = async (credentialResponse: any) => {
        if (!credentialResponse.credential) return;
        try {
            const response: any = await googleLogin(credentialResponse.credential).unwrap();
            const result = response?.data?.accessToken ? response.data : response?.data || response;
            if (result?.accessToken) {
                setUserInfo({ accessToken: result.accessToken });
                message.success("Connexion réussie");
                const routing = result?.user?.role === 'customer' ? '/customer/dashboard' : '/admin/dashboard';
                router.push(routing);
            }
        } catch (err: any) {
            setErrorMessage(err?.data?.message || "La connexion avec Google a échoué");
        }
    };

    const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

    return (
      <GoogleOAuthProvider clientId={googleClientId || ''} locale="fr">
        <main className={styles.page}>
            <aside className={styles.brandPanel}>
                <Link href="/" className={styles.logoLink} aria-label="DONE TECH, accueil">
                    <Image src={logo} alt="DONE TECH" width={150} height={77} priority />
                </Link>
                <div className={styles.brandText}>
                    <span className={styles.eyebrow}>Content de vous revoir</span>
                    <h2>Vente et réparation de vos appareils, au même endroit.</h2>
                    <ul className={styles.benefits}>
                        {benefits.map((benefit) => (
                            <li key={benefit}>
                                <CheckCircleFilled aria-hidden="true" />
                                {benefit}
                            </li>
                        ))}
                    </ul>
                </div>
                <p className={styles.brandFoot}>Sahloul, Sousse · 52 548 570</p>
            </aside>

            <section className={styles.formPanel}>
                <div className={styles.card}>
                    <Link href="/" className={styles.backLink}>
                        <ArrowLeftOutlined aria-hidden="true" /> Retour à la boutique
                    </Link>
                    <Link href="/" className={styles.mobileLogo} aria-label="DONE TECH, accueil">
                        <Image src={logo} alt="DONE TECH" width={110} height={56} />
                    </Link>
                    <h1 className={styles.title}>Se connecter</h1>
                    <p className={styles.subtitle}>Accédez à votre compte DONE TECH.</p>

                    {googleClientId && (
                        <>
                            <div className={styles.google}>
                                <GoogleLogin
                                    onSuccess={handleGoogleSuccess}
                                    onError={() => setErrorMessage("La connexion avec Google a été annulée ou a échoué")}
                                    text="signin_with"
                                    shape="pill"
                                    width="320"
                                />
                            </div>
                            <div className={styles.divider}><span>ou avec votre e-mail</span></div>
                        </>
                    )}

                    <Form submitHandler={onSubmit}>
                        <div className={styles.fields}>
                            <label className={styles.field}>
                                <FormInput name="email" type="email" size="large" label="Adresse e-mail" placeholder="vous@exemple.com" />
                            </label>
                            <label className={styles.field}>
                                <FormInput name="password" type="password" size="large" label="Mot de passe" />
                            </label>
                        </div>

                        {errorMessage && <p className={styles.error}>{errorMessage}</p>}

                        <button type="submit" className={styles.submit} disabled={isLoading}>
                            {isLoading ? "Connexion…" : "Se connecter"}
                        </button>
                    </Form>

                    <p className={styles.switch}>
                        Pas encore de compte ? <Link href="/signup">Créer un compte</Link>
                    </p>
                </div>
            </section>
        </main>
      </GoogleOAuthProvider>
    );
};

export default LoginPage;