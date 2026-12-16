import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
    ArrowRightOutlined,
    CustomerServiceOutlined,
    EnvironmentOutlined,
    HeartOutlined,
    ShoppingOutlined,
    ToolOutlined,
    UserOutlined,
} from '@ant-design/icons';
import Blog from '@/components/homepageUI/Blog';
import pcImage from '@/assets/img/pc-with-person.webp';
import repairPenImage from '@/assets/img/repair-pen.jpg';
import checkPhoneImage from '@/assets/img/smartphone.jpg';
import diagnosticImage from '@/assets/img/megnify-glass.webp';
import newrepairByPenImage from '@/assets/img/done_tech_store_1.jpg';
import repairByPenImage from '@/assets/img/repair-by-pen.webp';
import smartphoneImage from '@/assets/img/repair-phone.jpg';
import styles from './about.module.css';

export const metadata: Metadata = {
    title: 'DONE TECH | À propos',
    description:
        'Découvrez DONE TECH à Sahloul, Sousse : vente de smartphones, accessoires et réparation d’appareils technologiques.',
};

const expertiseAreas = [
    {
        title: 'Vente de smartphones et produits électroniques',
        description:
            'Découvrez une sélection de smartphones et d’équipements électroniques pour différents besoins et budgets.',
        icon: <ShoppingOutlined aria-hidden="true" />,
    },
    {
        title: 'Accessoires technologiques',
        description:
            'Chargeurs, écouteurs, coques et bien plus pour protéger, équiper et profiter pleinement de vos appareils.',
        icon: <CustomerServiceOutlined aria-hidden="true" />,
    },
    {
        title: 'Réparation et assistance technique',
        description:
            'Nous sommes à votre écoute pour rechercher une solution adaptée au problème rencontré.',
        icon: <ToolOutlined aria-hidden="true" />,
        devices: ['Smartphones toutes marques', 'Tablettes', 'Ordinateurs et PC', 'Mac'],
    },
];

const advantages = [
    {
        title: 'Un service de proximité',
        description: 'Une boutique accessible à Sahloul, Sousse.',
        icon: <EnvironmentOutlined aria-hidden="true" />,
    },
    {
        title: 'Une offre diversifiée',
        description: 'Vente, accessoires et réparation au même endroit.',
        icon: <ShoppingOutlined aria-hidden="true" />,
    },
    {
        title: 'Une approche personnalisée',
        description: 'Des conseils adaptés à vos besoins.',
        icon: <UserOutlined aria-hidden="true" />,
    },
    {
        title: 'Un accompagnement client',
        description: 'Nous sommes à votre écoute avant et après votre achat.',
        icon: <HeartOutlined aria-hidden="true" />,
    },
];

const galleryImages = [
    { src: pcImage, alt: 'Ordinateur et équipement informatique', title: 'PC & informatique' },
    { src: repairPenImage, alt: 'Intervention sur un appareil électronique', title: 'Réparation' },
    { src: checkPhoneImage, alt: 'Vérification d’un smartphone', title: 'Smartphones' },
    { src: diagnosticImage, alt: 'Examen d’un appareil technologique', title: 'Diagnostic' },
    { src: repairByPenImage, alt: 'Outils utilisés lors d’une réparation', title: 'Assistance technique' },
    { src: smartphoneImage, alt: 'Réparation d’un téléphone mobile', title: 'Appareils mobiles' },
];

const AboutUs = () => (
    <main className={styles.page}>
        <div className={styles.container}>
            <section className={styles.hero} aria-labelledby="about-title">
                <div className={styles.heroCopy}>
                    <span className={styles.eyebrow}>Qui sommes-nous ?</span>
                    <h1 id="about-title">
                        Votre partenaire dans
                        <span> l’univers de la technologie.</span>
                    </h1>
                    <p className={styles.heroDescription}>
                        Bienvenue chez <strong>DONE TECH</strong>, votre boutique spécialisée
                        dans la vente de produits électroniques, d’accessoires et la réparation
                        d’appareils technologiques à Sahloul, Sousse.
                    </p>
                    <p className={styles.heroDescription}>
                        Notre objectif : proposer des solutions adaptées à vos besoins, avec
                        proximité, professionnalisme et écoute.
                    </p>
                    <div className={styles.heroActions}>
                        <a className={styles.primaryAction} href="#expertises">
                            Nos domaines d’expertise
                            <ArrowRightOutlined aria-hidden="true" />
                        </a>
                        <Link className={styles.secondaryAction} href="/contact">
                            Nous contacter
                        </Link>
                    </div>
                </div>

                <div className={styles.heroVisual}>
                    <Image
                        src={newrepairByPenImage}
                        alt="Intervention technique sur un appareil"
                        fill
                        priority
                        sizes="(max-width: 800px) 100vw, 48vw"
                        className={styles.heroImage}
                    />
                    <div className={styles.locationBadge}>
                        <EnvironmentOutlined aria-hidden="true" />
                        <span>
                            <strong>DONE TECH</strong>
                            Sahloul, Sousse
                        </span>
                    </div>
                </div>
            </section>

            <section className={styles.expertiseSection} id="expertises" aria-labelledby="expertise-title">
                <header className={styles.sectionHeading}>
                    <span className={styles.eyebrow}>Ce que nous faisons</span>
                    <h2 id="expertise-title">Nos domaines d’expertise</h2>
                    <p>
                        Des solutions technologiques pour vous équiper, protéger et accompagner
                        vos appareils.
                    </p>
                </header>

                <div className={styles.expertiseGrid}>
                    {expertiseAreas.map((area) => (
                        <article className={styles.expertiseCard} key={area.title}>
                            <span className={styles.iconBadge}>{area.icon}</span>
                            <h3>{area.title}</h3>
                            <p>{area.description}</p>
                            {area.devices && (
                                <ul className={styles.deviceList}>
                                    {area.devices.map((device) => (
                                        <li key={device}>{device}</li>
                                    ))}
                                </ul>
                            )}
                        </article>
                    ))}
                </div>
            </section>

            <section className={styles.whySection} aria-labelledby="why-title">
                <header className={styles.sectionHeading}>
                    <span className={styles.eyebrow}>L’expérience DONE TECH</span>
                    <h2 id="why-title">Pourquoi choisir DONE TECH ?</h2>
                </header>
                <div className={styles.advantagesGrid}>
                    {advantages.map((advantage) => (
                        <article className={styles.advantageCard} key={advantage.title}>
                            <span className={styles.advantageIcon}>{advantage.icon}</span>
                            <h3>{advantage.title}</h3>
                            <p>{advantage.description}</p>
                        </article>
                    ))}
                </div>
            </section>

            <section className={styles.commitment} aria-labelledby="commitment-title">
                <div className={styles.commitmentMark} aria-hidden="true">DT</div>
                <div className={styles.commitmentCopy}>
                    <span className={styles.eyebrow}>Notre engagement</span>
                    <h2 id="commitment-title">La technologie doit être accessible, pratique et fiable.</h2>
                    <p>
                        Nous souhaitons construire une relation durable avec nos clients en
                        privilégiant la satisfaction, la confiance et la qualité du service.
                    </p>
                    <strong>DONE TECH — Vente · Réparation · Accessoires</strong>
                    <span className={styles.signature}>Votre technologie, notre passion !</span>
                </div>
            </section>

            <section className={styles.gallerySection} aria-labelledby="gallery-title">
                <header className={styles.sectionHeading}>
                    <span className={styles.eyebrow}>En images</span>
                    <h2 id="gallery-title">La technologie au quotidien</h2>
                </header>
                <div className={styles.galleryGrid}>
                    {galleryImages.map((image) => (
                        <figure className={styles.galleryCard} key={image.title}>
                            <div className={styles.galleryImageFrame}>
                                <Image
                                    src={image.src}
                                    alt={image.alt}
                                    fill
                                    sizes="(max-width: 600px) 100vw, (max-width: 900px) 50vw, 33vw"
                                    className={styles.galleryImage}
                                />
                            </div>
                            <figcaption>{image.title}</figcaption>
                        </figure>
                    ))}
                </div>
            </section>
        </div>

        <div className={styles.blogSection}>
            <Blog />
        </div>
    </main>
);

export default AboutUs;
