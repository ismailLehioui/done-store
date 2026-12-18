'use client';

import type { FormEvent } from 'react';
import Image from 'next/image';
import {
    ArrowRightOutlined,
    EnvironmentOutlined,
    PhoneOutlined,
} from '@ant-design/icons';
import contactImage from '@/assets/homepage/contact.png';
import styles from './ContactUs.module.css';
import StoreMap from './StoreMap';
import { STORE_MAPS_URL } from '@/constants/store';

const ContactUs = () => {
    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const formData = new FormData(event.currentTarget);
        const message = [
            'Bonjour DONE TECH,',
            `Je m'appelle ${formData.get('name')}.`,
            `Mon e-mail : ${formData.get('email')}.`,
            `Objet : ${formData.get('subject')}.`,
            '',
            String(formData.get('message')),
        ].join('\n');

        window.location.assign(
            `https://wa.me/21652548570?text=${encodeURIComponent(message)}`,
        );
    };

    return (
        <section className={styles.page} aria-labelledby="contact-title">
            <div className={styles.container}>
                <header className={styles.hero}>
                    <div className={styles.heroCopy}>
                        <span className={styles.eyebrow}>Contact & accompagnement</span>
                        <h1 id="contact-title">
                            Parlons de <span>votre besoin.</span>
                        </h1>
                        <p>
                            Une question sur un appareil, une réparation ou un produit ?
                            L’équipe DONE TECH est à votre écoute.
                        </p>
                    </div>
                    <div className={styles.heroVisual}>
                        <Image
                            src={contactImage}
                            alt="Illustration du service client DONE TECH"
                            fill
                            priority
                            sizes="(max-width: 800px) 100vw, 42vw"
                            className={styles.heroImage}
                        />
                    </div>
                </header>

                <div className={styles.contactGrid}>
                    <aside className={styles.details} aria-label="Coordonnées DONE TECH">
                        <h2>Nos coordonnées</h2>
                        <a className={styles.detailCard} href="tel:+21652548570">
                            <span className={styles.detailIcon}>
                                <PhoneOutlined aria-hidden="true" />
                            </span>
                            <span className={styles.detailCopy}>
                                <span>Téléphone</span>
                                <strong>+216 52 548 570</strong>
                            </span>
                            <ArrowRightOutlined className={styles.detailArrow} aria-hidden="true" />
                        </a>

                        <a
                            className={styles.detailCard}
                            href={STORE_MAPS_URL}
                            target="_blank"
                            rel="noreferrer"
                        >
                            <span className={styles.detailIcon}>
                                <EnvironmentOutlined aria-hidden="true" />
                            </span>
                            <span className={styles.detailCopy}>
                                <span>Adresse</span>
                                <strong>Yasser Arafet, rond-point mosquée Errahmen</strong>
                            </span>
                            <ArrowRightOutlined className={styles.detailArrow} aria-hidden="true" />
                        </a>
                    </aside>

                    <div className={styles.formCard}>
                        <div className={styles.formHeading}>
                            <h2>Écrivez-nous</h2>
                        </div>

                        <form className={styles.form} onSubmit={handleSubmit}>
                            <div className={styles.fieldGrid}>
                                <label className={styles.field}>
                                    <span>Nom complet</span>
                                    <input
                                        autoComplete="name"
                                        name="name"
                                        placeholder="Ex. Amine Ben Ali"
                                        required
                                    />
                                </label>
                                <label className={styles.field}>
                                    <span>Adresse e-mail</span>
                                    <input
                                        autoComplete="email"
                                        name="email"
                                        placeholder="vous@exemple.com"
                                        required
                                        type="email"
                                    />
                                </label>
                            </div>

                            <label className={styles.field}>
                                <span>Objet</span>
                                <input
                                    name="subject"
                                    placeholder="Comment pouvons-nous vous aider ?"
                                    required
                                />
                            </label>

                            <label className={styles.field}>
                                <span>Votre message</span>
                                <textarea
                                    name="message"
                                    placeholder="Décrivez votre demande..."
                                    required
                                    rows={5}
                                />
                            </label>

                            <button className={styles.submitButton} type="submit">
                                Continuer sur WhatsApp
                                <ArrowRightOutlined aria-hidden="true" />
                            </button>
                            <p className={styles.formNote}>
                                WhatsApp s’ouvrira avec votre message prérempli. Vérifiez-le avant
                                l’envoi.
                            </p>
                        </form>
                    </div>
                </div>
                <StoreMap />
            </div>
        </section>
    );
};

export default ContactUs;
