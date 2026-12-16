import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightOutlined, EnvironmentOutlined, PhoneOutlined, ToolOutlined } from '@ant-design/icons';
import heroImage from '@/assets/img/done_tech_store_1.jpg';
import styles from './HeroSection.module.css';

const HeroSection = () => (
    <section className={styles.hero} aria-labelledby="home-hero-title">
        <div className={styles.container}>
            <div className={styles.content}>
                <p className={styles.eyebrow}>DONE TECH · Sahloul, Sousse</p>
                <h1 className={styles.title} id="home-hero-title">
                    Trouvez votre prochain appareil.
                </h1>
                <p className={styles.description}>
                    Smartphones, tablettes, PC et accessoires : comparez les prix et la disponibilité.
                </p>

                <div className={styles.actions}>
                    <Link href="/products" className={styles.primaryAction}>
                        Voir les produits
                        <ArrowRightOutlined aria-hidden="true" />
                    </Link>
                    <Link href="/products?category=smartphones" className={styles.secondaryAction}>
                        Smartphones
                    </Link>
                </div>

                <div className={styles.quickLinks}>
                    <a className={styles.phoneLink} href="tel:+21652548570">
                        <PhoneOutlined aria-hidden="true" />
                        Conseil : <strong>52 548 570</strong>
                    </a>
                    <Link className={styles.repairLink} href="/get-appointment">
                        <ToolOutlined aria-hidden="true" />
                        Besoin d’une réparation ?
                    </Link>
                </div>
            </div>

            <div className={styles.visual}>
                <Image
                    src={heroImage}
                    alt="Smartphone présenté dans la boutique DONE TECH"
                    fill
                    sizes="(max-width: 760px) 100vw, 48vw"
                    className={styles.background}
                />
                <a
                    className={styles.locationBadge}
                    href="https://www.google.com/maps/search/?api=1&query=Yasser+Arafet%2C+rond-point+mosqu%C3%A9e+Errahmen"
                    target="_blank"
                    rel="noreferrer"
                >
                    <EnvironmentOutlined aria-hidden="true" />
                    Boutique à Sahloul, Sousse
                </a>
            </div>
        </div>
    </section>
);

export default HeroSection;
