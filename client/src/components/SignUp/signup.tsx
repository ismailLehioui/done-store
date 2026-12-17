"use client";
import { message } from "antd";
import { ArrowLeftOutlined, CheckCircleFilled } from "@ant-design/icons";
import logo from "@/assets/logo-dark.png";
import Image from "next/image";
import FormInput from "@/components/Forms/FormInput";
import { useUserSignUpMutation } from "@/redux/api/authApi";
import { useRouter } from "next/navigation";
import Form from "../Forms/Form";
import Link from "next/link";
import { useEffect, useState } from "react";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { useGoogleLoginMutation } from "@/redux/api/authApi";
import { setUserInfo } from "@/service/auth.service";
import styles from "./signup.module.css";

const benefits = [
    "Panier et favoris sauvegardés sur tous vos appareils",
    "Suivi de vos réparations en temps réel",
    "Accès aux offres et promotions exclusives",
];

const SignUP = () => {
    const [errorMessage, setErrorMessage] = useState<string>();
    const router = useRouter();
    const [userSignUp, { isError, error, isSuccess, isLoading }] = useUserSignUpMutation();
    const [googleLogin] = useGoogleLoginMutation();
    const [isMatch, setIsMatch] = useState<boolean>(true);
    const onSubmit = async (data: any) => {
        setErrorMessage(undefined);
        if (data.password !== data.repassword) {
            setIsMatch(false);
        } else {
            setIsMatch(true);
            const { repassword, ...signUpData } = data;
            const obj = JSON.stringify(signUpData);
            const formData = new FormData();
            formData.append('data', obj)
            try {
                await userSignUp(formData).unwrap();
            } catch (err) { }
        }
    };

    const handleGoogleSuccess = async (credentialResponse: { credential?: string }) => {
        if (!credentialResponse.credential) return;

        try {
            const response: any = await googleLogin(credentialResponse.credential).unwrap();
            const result = response?.data?.accessToken ? response.data : response?.data || response;
            if (result?.accessToken) {
                setUserInfo({ accessToken: result.accessToken });
                message.success("Compte créé avec Google");
                const destination = result?.user?.role === "customer" ? "/customer/dashboard" : "/admin/dashboard";
                router.push(destination);
            }
        } catch (err: any) {
            const errorText = err?.data?.message || "L’inscription avec Google a échoué";
            setErrorMessage(errorText);
            message.error(errorText);
        }
    };

    const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

    useEffect(() => {
        if (isError && error) {
            //@ts-ignore
            setErrorMessage(error?.data?.message || "L’inscription a échoué")
        }
        if (isSuccess) {
            message.success("Compte créé ! Vous pouvez maintenant vous connecter.");
            router.push('/login')
        }
    }, [isError, error, isSuccess, router])

    return (
      <GoogleOAuthProvider clientId={googleClientId || ""}>
        <main className={styles.page}>
            <aside className={styles.brandPanel}>
                <Link href="/" className={styles.logoLink} aria-label="DONE TECH, accueil">
                    <Image src={logo} alt="DONE TECH" width={150} height={77} priority />
                </Link>
                <div className={styles.brandText}>
                    <span className={styles.eyebrow}>Bienvenue chez DONE TECH</span>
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
                    <h1 className={styles.title}>Créer un compte</h1>
                    <p className={styles.subtitle}>Quelques secondes suffisent pour commencer.</p>

                    {googleClientId && (
                        <>
                            <div className={styles.google}>
                                <GoogleLogin
                                    onSuccess={handleGoogleSuccess}
                                    onError={() => setErrorMessage("L’inscription avec Google a été annulée ou a échoué")}
                                    text="signup_with"
                                    locale="fr"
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
                                <FormInput name="name" type="text" size="large" label="Nom complet" placeholder="Ex. Ahmed Ben Ali" />
                            </label>
                            <label className={styles.field}>
                                <FormInput name="email" type="email" size="large" label="Adresse e-mail" placeholder="vous@exemple.com" />
                            </label>
                            <div className={styles.fieldRow}>
                                <label className={styles.field}>
                                    <FormInput name="password" type="password" size="large" label="Mot de passe" />
                                </label>
                                <label className={styles.field}>
                                    <FormInput name="repassword" type="password" size="large" label="Confirmation" />
                                </label>
                            </div>
                        </div>

                        {!isMatch && <p className={styles.error}>Les mots de passe ne correspondent pas.</p>}
                        {errorMessage && <p className={styles.error}>{errorMessage}</p>}

                        <button type="submit" className={styles.submit} disabled={isLoading}>
                            {isLoading ? "Création du compte…" : "Créer mon compte"}
                        </button>
                    </Form>

                    <p className={styles.switch}>
                        Vous avez déjà un compte ? <Link href="/login">Se connecter</Link>
                    </p>
                </div>
            </section>
        </main>
      </GoogleOAuthProvider>
    );
};

export default SignUP;