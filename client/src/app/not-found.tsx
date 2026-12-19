import Image from "next/image";
import Link from "next/link";
import logoDark from "@/assets/logo-dark.png";
import PublicFont from "@/components/UI/PublicFont";
import styles from "./not-found.module.css";

const quickLinks = [
  { href: "/products", label: "Boutique", icon: "ri-store-2-line" },
  { href: "/get-appointment", label: "Réparation", icon: "ri-tools-line" },
  { href: "/contact", label: "Contact", icon: "ri-chat-3-line" },
];

const NotFound = () => {
  return (
    <PublicFont>
      <main className={styles.page}>
        <Link href="/" className={styles.logo} aria-label="DONE TECH, accueil">
          <Image src={logoDark} alt="DONE TECH" height={44} priority />
        </Link>

        <section className={styles.card}>
          <p className={styles.code} aria-hidden="true">404</p>
          <p className={styles.eyebrow}>Page introuvable</p>
          <h1 className={styles.title}>Cette page n&apos;existe pas ou a été déplacée</h1>
          <p className={styles.lead}>
            Le lien est peut-être incorrect ou le produit n&apos;est plus disponible.
          </p>

          <div className={styles.actions}>
            <Link href="/" className={styles.primary}>
              <i className="ri-home-4-line" aria-hidden="true" /> Retour à l&apos;accueil
            </Link>
            <Link href="/products" className={styles.secondary}>
              Voir la boutique
            </Link>
          </div>

          <nav className={styles.links} aria-label="Liens utiles">
            {quickLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <i className={link.icon} aria-hidden="true" /> {link.label}
              </Link>
            ))}
            <a href="tel:+21652548570">
              <i className="ri-phone-line" aria-hidden="true" /> 52 548 570
            </a>
          </nav>
        </section>
      </main>
    </PublicFont>
  );
};

export default NotFound;
