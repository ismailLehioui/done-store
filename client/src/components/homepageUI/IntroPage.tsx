import { ArrowRightOutlined, CheckCircleFilled } from '@ant-design/icons';
import Image from 'next/image';
import Link from 'next/link';
import repairImage from '@/assets/homepage/phone repair.png';
import styles from './IntroPage.module.css';

const highlights = [
    'Smartphones, tablettes, PC et Mac',
    'Vente, échange et accessoires',
    'Une équipe à votre écoute',
];

const IntroPage = () => (
    <section className={styles.section} aria-labelledby="welcome-title">
        <div className={styles.container}>
            <div className={styles.imagePanel}>
                <Image
                    src={repairImage}
                    alt="Technicien réparant un smartphone"
                    fill
                    sizes="(max-width: 800px) 100vw, 50vw"
                    className={styles.image}
                />
                <div className={styles.imageCaption}>
                    <span className={styles.captionDot} />
                    <span>DONE TECH · Vente & réparation</span>
                </div>
            </div>

            <div className={styles.content}>
                <span className={styles.eyebrow}>Bienvenue chez DONE TECH</span>
                <h2 id="welcome-title">
                    La technologie, <span>en toute simplicité.</span>
                </h2>
                <p className={styles.description}>
                    Besoin d’un nouvel appareil, d’un accessoire ou d’aide pour une
                    réparation ? DONE TECH vous accompagne avec des solutions adaptées
                    à votre quotidien.
                </p>

                <ul className={styles.highlights}>
                    {highlights.map((highlight) => (
                        <li key={highlight}>
                            <CheckCircleFilled aria-hidden="true" />
                            {highlight}
                        </li>
                    ))}
                </ul>

                <Link href="/about" className={styles.aboutLink}>
                    En savoir plus sur DONE TECH
                    <ArrowRightOutlined aria-hidden="true" />
                </Link>
            </div>
        </div>
    </section>
);

export default IntroPage;
