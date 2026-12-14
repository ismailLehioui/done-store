import LoginPage from "@/components/Login/Login";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: 'DONE TECH | Connexion',
    description: 'Connexion à DONE TECH',
  }
const Login = () => {
    return (
        <>
            <LoginPage />
        </>
    )
}

export default Login;