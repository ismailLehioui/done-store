import Link from 'next/link';
import { ArrowRightOutlined, PhoneOutlined } from '@ant-design/icons';
import styles from './NeedContact.module.css';

const NeedContact = () => (
    <section className={styles.section} aria-labelledby="contact-cta-title">
        <div className={styles.content}>
            <div className={styles.copy}>
                <span className={styles.eyebrow}>Nous sommes là pour vous aider</span>
                <h2 id="contact-cta-title">Un appareil à réparer ?</h2>
                <p>
                    Contactez DONE TECH pour parler de votre besoin ou prendre rendez-vous.
                </p>
            </div>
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
