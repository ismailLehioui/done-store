import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightOutlined, PhoneOutlined } from '@ant-design/icons';
import heroImage from '@/assets/img/repair-by-pen.webp';
import styles from './HeroSection.module.css';

const HeroSection = () => (
    <section className={styles.hero} aria-labelledby="home-hero-title">
        <Image
            src={heroImage}
            alt="Intervention sur un appareil électronique"
            fill
            priority
            sizes="100vw"
            className={styles.background}
        />
        <div className={styles.overlay} aria-hidden="true" />

        <div className={styles.container}>
            <div className={styles.content}>
                <p className={styles.eyebrow}>Vente · réparation · accessoires</p>
                <h1 className={styles.title} id="home-hero-title">
                    Votre technologie,
                    <span>entre de bonnes mains.</span>
                </h1>
                <p className={styles.description}>
                    Smartphones, tablettes, PC et Mac : DONE TECH vous accompagne pour
                    vous équiper, réparer et trouver les bons accessoires.
                </p>

                <div className={styles.actions}>
                    <Link href="/get-appointment" className={styles.primaryAction}>
                        Parler d’une réparation
                        <ArrowRightOutlined aria-hidden="true" />
                    </Link>
                    <Link href="/products" className={styles.secondaryAction}>
                        Découvrir les produits
                    </Link>
                </div>

                <a className={styles.phoneLink} href="tel:+21652548570">
                    <PhoneOutlined aria-hidden="true" />
                    Besoin d’un conseil ? <strong>52 548 570</strong>
                </a>
            </div>
        </div>
    </section>
);

export default HeroSection;
