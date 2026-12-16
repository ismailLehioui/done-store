"use client";

import { Button, Col, Row, message } from "antd";
import loginImage from "@/assets/login-image.png";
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
import styles from "./Login.module.css";

type FormValues = {
    id: string;
    password: string;
};

const LoginPage = () => {
    const [errorMessage, setErrorMessage] = useState<string>();
    const router = useRouter();
    const [userLogin, { isError, isSuccess, error, data }] = useUserLoginMutation();
    const [googleLogin] = useGoogleLoginMutation();

    const onSubmit: SubmitHandler<FormValues> = async (data: any) => {
        message.success("Signing ...");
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
            setErrorMessage(error?.data?.message)
            //@ts-ignore
            message.error(error?.data?.message)
        }
        if (isSuccess && data) {
            message.success("Successfully Login");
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
                message.success("Successfully Login");
                const routing = result?.user?.role === 'customer' ? '/customer/dashboard' : '/admin/dashboard';
                router.push(routing);
            }
        } catch (err: any) {
            setErrorMessage(err?.data?.message || 'Google login failed');
            message.error(err?.data?.message || 'Google login failed');
        }
    };

    const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

    return (
      <GoogleOAuthProvider clientId={googleClientId || ''}>
        <Row
            justify="center"
            align="middle"
            gutter={[24, 24]}
            className={styles.loginLayout}
            style={{
                minHeight: "100vh",
            }}
        >
            <Col xs={0} sm={12} md={16} lg={10} className={styles.illustrationColumn}>
                <Image
                    src={loginImage}
                    width={500}
                    height={500}
                    alt="Illustration de connexion"
                    className={styles.illustration}
                    priority
                />
            </Col>
            <Col xs={24} sm={12} md={8} lg={8} className={styles.formColumn}>
                <h1 className={styles.heading}>
                    First login your account
                </h1>
                <div>
                    <Form submitHandler={onSubmit}>
                        <div>
                            <FormInput name="email" type="email" size="large" label="Email" />
                        </div>
                        <div style={{ margin: "15px 0px" }}>
                            <FormInput
                                name="password"
                                type="password"
                                size="large"
                                label="Password"
                            />
                        </div>
                        <Button className="bg-primary" type="primary" htmlType="submit">
                            Login
                        </Button>
                    </Form>
                    {googleClientId && (
                        <div className={styles.googleLogin}>
                            <GoogleLogin
                                onSuccess={handleGoogleSuccess}
                                onError={() => setErrorMessage('Google login was cancelled or failed')}
                                width="260"
                            />
                        </div>
                    )}
                </div>
                {errorMessage && <p className="form-text text-danger">{errorMessage}</p>}
                <p className="my-2">Alreay Have Account ? <Link href={'/signup'}>Signup</Link></p>
            </Col>
        </Row>
      </GoogleOAuthProvider>
    );
};

export default LoginPage;