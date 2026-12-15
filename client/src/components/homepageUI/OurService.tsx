import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightOutlined } from '@ant-design/icons';
import smartphoneImage from '@/assets/img/repair-phone.jpg';
import computerImage from '@/assets/img/pc-with-person.webp';
import diagnosticImage from '@/assets/img/megnify-glass.webp';
import styles from './OurService.module.css';

const services = [
    {
        title: 'Smartphones & tablettes',
        description: 'Décrivez le souci rencontré et échangeons sur la prise en charge de votre appareil.',
        image: smartphoneImage,
        alt: 'Réparation d’un smartphone',
    },
    {
        title: 'PC & Mac',
        description: 'Un problème avec votre ordinateur ? Contactez-nous pour discuter des solutions.',
        image: computerImage,
        alt: 'Ordinateur en cours d’intervention',
    },
    {
        title: 'Diagnostic & réparation',
        description: 'Un accompagnement adapté à votre appareil et au problème signalé.',
        image: diagnosticImage,
        alt: 'Examen d’un appareil électronique',
    },
];

const OurService = () => (
    <section className={styles.section} aria-labelledby="services-title">
        <div className={styles.container}>
            <header className={styles.heading}>
                <span className={styles.eyebrow}>Nos services</span>
                <h2 id="services-title">Prenez soin de vos appareils</h2>
                <p>
                    Des conseils et des solutions pour vos smartphones, tablettes,
                    ordinateurs PC et Mac.
                </p>
            </header>

            <div className={styles.grid}>
                {services.map((service) => (
                    <article className={styles.card} key={service.title}>
                        <Link href="/get-appointment" className={styles.imageLink}>
                            <Image
                                src={service.image}
                                alt={service.alt}
                                fill
                                sizes="(max-width: 700px) 100vw, (max-width: 1000px) 50vw, 33vw"
                                className={styles.image}
                            />
                        </Link>
                        <div className={styles.cardBody}>
                            <h3>{service.title}</h3>
                            <p>{service.description}</p>
                            <Link href="/get-appointment" className={styles.cardLink}>
                                Nous contacter
                                <ArrowRightOutlined aria-hidden="true" />
                            </Link>
                        </div>
                    </article>
                ))}
            </div>
        </div>
    </section>
);

export default OurService;
