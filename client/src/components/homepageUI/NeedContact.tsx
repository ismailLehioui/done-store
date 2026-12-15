import Image from 'next/image';
import Link from 'next/link';
import { ArrowRightOutlined, PhoneOutlined } from '@ant-design/icons';
import bgImage from '@/assets/img/repair-phone.jpg';
import styles from './NeedContact.module.css';

const NeedContact = () => (
    <section className={styles.section} aria-labelledby="contact-cta-title">
        <Image
            src={bgImage}
            alt=""
            fill
            sizes="100vw"
            className={styles.background}
        />
        <div className={styles.overlay} aria-hidden="true" />
        <div className={styles.content}>
            <span className={styles.eyebrow}>Nous sommes là pour vous aider</span>
            <h2 id="contact-cta-title">Un appareil à réparer ?</h2>
            <p>
                Contactez DONE TECH pour parler de votre besoin ou prendre rendez-vous.
            </p>
            <div className={styles.actions}>
                <Link href="/get-appointment" className={styles.primaryAction}>
                    Prendre rendez-vous
                    <ArrowRightOutlined aria-hidden="true" />
                </Link>
                <a href="tel:+21652548570" className={styles.phoneAction}>
                    <PhoneOutlined aria-hidden="true" />
                    52 548 570
                </a>
            </div>
        </div>
    </section>
);

export default NeedContact;
