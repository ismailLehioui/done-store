'use client';

import type { FormEvent } from 'react';
import {
    ArrowRightOutlined,
    EnvironmentOutlined,
    PhoneOutlined,
    WhatsAppOutlined,
} from '@ant-design/icons';
import {
    STORE_DIRECTIONS_URL,
    STORE_EMBED_URL,
    STORE_LOCATION,
    STORE_MAPS_URL,
} from '@/constants/store';
import styles from './ContactUs.module.css';

const PHONE_DISPLAY = '+216 52 548 570';
const PHONE_LINK = 'tel:+21652548570';
const WHATSAPP_NUMBER = '21652548570';

const channels = [
    {
        icon: <PhoneOutlined aria-hidden="true" />,
        label: 'Téléphone',
        value: PHONE_DISPLAY,
        action: 'Appeler',
        href: PHONE_LINK,
    },
    {
        icon: <WhatsAppOutlined aria-hidden="true" />,
        label: 'WhatsApp',
        value: PHONE_DISPLAY,
        action: 'Écrire sur WhatsApp',
        href: `https://wa.me/${WHATSAPP_NUMBER}`,
        external: true,
    },
    {
        icon: <EnvironmentOutlined aria-hidden="true" />,
        label: 'Boutique',
        value: STORE_LOCATION.address,
        action: 'Voir sur la carte',
        href: STORE_MAPS_URL,
        external: true,
    },
];

const ContactUs = () => {
    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const formData = new FormData(event.currentTarget);
        const message = [
            'Bonjour DONE TECH,',
            `Je m'appelle ${formData.get('name')}.`,
            formData.get('phone') ? `Mon téléphone : ${formData.get('phone')}.` : '',
            `Objet : ${formData.get('subject')}.`,
            '',
            String(formData.get('message')),
        ].filter((line, index) => line !== '' || index === 4).join('\n');

        window.location.assign(
            `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,
        );
    };

    return (
        <section className={styles.page} aria-labelledby="contact-title">
            <div className={styles.container}>
                <header className={styles.header}>
                    <p className={styles.eyebrow}>Contact</p>
                    <h1 id="contact-title">Contactez-nous</h1>
                    <p className={styles.lead}>
                        Une question sur un appareil, une réparation ou un produit ?
                        Appelez-nous, écrivez-nous ou passez en boutique.
                    </p>
                </header>

                <ul className={styles.channels}>
                    {channels.map((channel) => (
                        <li key={channel.label}>
                            <a
                                className={styles.channel}
                                href={channel.href}
                                {...(channel.external ? { target: '_blank', rel: 'noreferrer' } : {})}
                            >
                                <span className={styles.channelIcon}>{channel.icon}</span>
                                <span className={styles.channelLabel}>{channel.label}</span>
                                <span className={styles.channelValue}>{channel.value}</span>
                                <span className={styles.channelAction}>
                                    {channel.action} <ArrowRightOutlined aria-hidden="true" />
                                </span>
                            </a>
                        </li>
                    ))}
                </ul>

                <div className={styles.grid}>
                    <div className={styles.formCard}>
                        <h2>Envoyer un message</h2>
                        <p className={styles.formIntro}>
                            Votre message s’ouvrira dans WhatsApp, prêt à être envoyé.
                        </p>

                        <form className={styles.form} onSubmit={handleSubmit}>
                            <div className={styles.fieldRow}>
                                <label className={styles.field}>
                                    <span>Nom complet</span>
                                    <input autoComplete="name" name="name" placeholder="Ex. Amine Ben Ali" required />
                                </label>
                                <label className={styles.field}>
                                    <span>Téléphone <em>(facultatif)</em></span>
                                    <input autoComplete="tel" name="phone" placeholder="Ex. 52 000 000" type="tel" />
                                </label>
                            </div>

                            <label className={styles.field}>
                                <span>Objet</span>
                                <select name="subject" required defaultValue="">
                                    <option value="" disabled>Choisissez un sujet</option>
                                    <option>Réparation d’un appareil</option>
                                    <option>Achat d’un produit</option>
                                    <option>Disponibilité ou prix</option>
                                    <option>Autre demande</option>
                                </select>
                            </label>

                            <label className={styles.field}>
                                <span>Message</span>
                                <textarea name="message" placeholder="Décrivez votre demande…" required rows={5} />
                            </label>

                            <button className={styles.submitButton} type="submit">
                                <WhatsAppOutlined aria-hidden="true" />
                                Envoyer via WhatsApp
                            </button>
                        </form>
                    </div>

                    <div className={styles.mapCard}>
                        <div className={styles.mapFrame}>
                            <iframe
                                src={STORE_EMBED_URL}
                                title={`Carte : ${STORE_LOCATION.name}, ${STORE_LOCATION.address}`}
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                allowFullScreen
                            />
                        </div>
                        <div className={styles.mapFooter}>
                            <div>
                                <strong>{STORE_LOCATION.name}</strong>
                                <span>{STORE_LOCATION.address}</span>
                            </div>
                            <a href={STORE_DIRECTIONS_URL} target="_blank" rel="noreferrer" className={styles.directions}>
                                Itinéraire
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default ContactUs;
