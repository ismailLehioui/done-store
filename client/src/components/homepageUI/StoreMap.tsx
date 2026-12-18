import { EnvironmentOutlined } from '@ant-design/icons';
import { STORE_DIRECTIONS_URL, STORE_EMBED_URL, STORE_LOCATION, STORE_MAPS_URL } from '@/constants/store';
import styles from './StoreMap.module.css';

/** Shop location: embedded Google map (loaded only when scrolled into view) + directions link. */
const StoreMap = ({ title = 'Notre boutique' }: { title?: string }) => (
    <section className={styles.mapSection} aria-label="Emplacement de la boutique">
        <div className={styles.header}>
            <div>
                <h2>{title}</h2>
                <p>
                    <EnvironmentOutlined aria-hidden="true" /> {STORE_LOCATION.address}
                </p>
            </div>
            <div className={styles.actions}>
                <a href={STORE_DIRECTIONS_URL} target="_blank" rel="noreferrer" className={styles.primary}>
                    Itinéraire
                </a>
                <a href={STORE_MAPS_URL} target="_blank" rel="noreferrer" className={styles.secondary}>
                    Ouvrir dans Google Maps
                </a>
            </div>
        </div>
        <div className={styles.frame}>
            <iframe
                src={STORE_EMBED_URL}
                title={`Carte : ${STORE_LOCATION.name}, ${STORE_LOCATION.address}`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
            />
        </div>
    </section>
);

export default StoreMap;
