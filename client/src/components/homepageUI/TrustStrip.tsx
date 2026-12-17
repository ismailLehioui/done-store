import { CustomerServiceOutlined, SafetyCertificateOutlined, ShopOutlined, ToolOutlined } from '@ant-design/icons';
import styles from './HomeSections.module.css';

const items = [
    { icon: <SafetyCertificateOutlined aria-hidden="true" />, title: 'Produits contrôlés', text: 'Neuf et occasion vérifiés' },
    { icon: <ToolOutlined aria-hidden="true" />, title: 'Réparation rapide', text: 'Diagnostic en boutique' },
    { icon: <ShopOutlined aria-hidden="true" />, title: 'Boutique à Sahloul', text: 'Retrait et paiement sur place' },
    { icon: <CustomerServiceOutlined aria-hidden="true" />, title: 'Conseil', text: '+216 52 548 570' },
];

const TrustStrip = () => (
    <section className={styles.trustSection} aria-label="Nos engagements">
        <div className={`${styles.container} ${styles.trustGrid}`}>
            {items.map((item) => (
                <div className={styles.trustItem} key={item.title}>
                    <span className={styles.trustIcon}>{item.icon}</span>
                    <span>
                        <strong>{item.title}</strong>
                        <small>{item.text}</small>
                    </span>
                </div>
            ))}
        </div>
    </section>
);

export default TrustStrip;
