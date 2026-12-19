import Image from 'next/image';
import Link from 'next/link';
import { EnvironmentOutlined, PhoneOutlined } from '@ant-design/icons';
import logoDark from '@/assets/logo-dark.png';
import styles from './Footer.module.css';
import { STORE_MAPS_URL } from "@/constants/store";

const discoveryLinks = [
    { label: 'Nos produits', href: '/products' },
    { label: 'Actualités', href: '/blog' },
    { label: 'À propos', href: '/about' },
    { label: 'Conditions générales de vente', href: '/cgv' },
];

const accountLinks = [
    { label: 'Se connecter', href: '/login' },
    { label: 'Créer un compte', href: '/signup' },
    { label: 'Prendre rendez-vous', href: '/get-appointment' },
];

const Footer = () => (
    <footer className={styles.footer}>
        <div className={styles.container}>
            <div className={styles.main}>
                <div className={styles.brand}>
                    <Link href="/" className={styles.logoBox} aria-label="DONE TECH, accueil">
                        <Image src={logoDark} width={150} height={77} alt="DONE TECH" />
                    </Link>
                    <p>
                        Vente, échange, accessoires et réparation de smartphones, tablettes,
                        PC et Mac.
                    </p>
                    <strong className={styles.tagline}>
                        Votre technologie, notre passion !
                    </strong>
                </div>

                <nav className={styles.column} aria-label="Découvrir DONE TECH">
                    <h2>Découvrir</h2>
                    <ul>
                        {discoveryLinks.map((item) => (
                            <li key={item.href}>
                                <Link href={item.href}>{item.label}</Link>
                            </li>
                        ))}
                    </ul>
                </nav>

                <nav className={styles.column} aria-label="Espace client">
                    <h2>Espace client</h2>
                    <ul>
                        {accountLinks.map((item) => (
                            <li key={item.href}>
                                <Link href={item.href}>{item.label}</Link>
                            </li>
                        ))}
                    </ul>
                </nav>

                <div className={styles.column}>
                    <h2>Nous contacter</h2>
                    <a
                        className={styles.contactLink}
                        href={STORE_MAPS_URL}
                        target="_blank"
                        rel="noreferrer"
                    >
                        <EnvironmentOutlined aria-hidden="true" />
                        <span>Yasser Arafet, rond-point mosquée Errahmen</span>
                    </a>
                    <a className={styles.contactLink} href="tel:+21652548570">
                        <PhoneOutlined aria-hidden="true" />
                        <span>+216 52 548 570</span>
                    </a>
                    <div className={styles.socialLinks} aria-label="Réseaux sociaux">
                        <a
                            href="https://www.facebook.com/DONETECHSAHLOUL"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Facebook"
                        >
                            <i className="ri-facebook-fill" aria-hidden="true" />
                        </a>
                        <a
                            href="https://www.instagram.com/done_tech_sahloull/"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Instagram"
                        >
                            <i className="ri-instagram-line" aria-hidden="true" />
                        </a>
                    </div>
                </div>
            </div>

            <div className={styles.bottom}>
                <span>© {new Date().getFullYear()} DONE TECH. Tous droits réservés.</span>
                <span>Vente · Réparation · Accessoires</span>
            </div>
        </div>
    </footer>
);

export default Footer;
