import SignUP from "@/components/SignUp/signup";
import { Metadata } from "next";

export const metadata: Metadata = {
    title: 'DONE TECH | Inscription',
    description: 'Créer un compte DONE TECH',
  }
const SignUpPage = () => {
    return (
        <>
          <SignUP/>
        </>
    )
}

export default SignUpPage;