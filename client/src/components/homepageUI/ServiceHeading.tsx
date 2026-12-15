import {
    ArrowRightOutlined,
    CustomerServiceOutlined,
    ShoppingOutlined,
    ToolOutlined,
} from '@ant-design/icons';
import Link from 'next/link';
import styles from './ServiceHeading.module.css';

const shortcuts = [
    {
        title: 'Vente & échange',
        description: 'Choisissez votre prochain appareil.',
        href: '/products',
        icon: <ShoppingOutlined aria-hidden="true" />,
    },
    {
        title: 'Réparation',
        description: 'Parlons du problème rencontré.',
        href: '/get-appointment',
        icon: <ToolOutlined aria-hidden="true" />,
    },
    {
        title: 'Conseil en boutique',
        description: 'Contactez DONE TECH directement.',
        href: '/contact',
        icon: <CustomerServiceOutlined aria-hidden="true" />,
    },
];

const ServiceHeading = () => (
    <section className={styles.section} aria-label="Découvrir les services DONE TECH">
        <div className={styles.grid}>
            {shortcuts.map((item) => (
                <Link href={item.href} className={styles.card} key={item.title}>
                    <span className={styles.icon}>{item.icon}</span>
                    <span className={styles.copy}>
                        <strong>{item.title}</strong>
                        <span>{item.description}</span>
                    </span>
                    <ArrowRightOutlined className={styles.arrow} aria-hidden="true" />
                </Link>
            ))}
        </div>
    </section>
);

export default ServiceHeading;
