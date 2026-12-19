import styles from './DashboardSkeleton.module.css';

/** Lightweight placeholder shown while the dashboard checks the session (plain CSS, no Ant Design). */
const DashboardSkeleton = () => (
  <div className={styles.shell} role="status" aria-label="Chargement du tableau de bord">
    <aside className={styles.sidebar} aria-hidden="true">
      <div className={`${styles.block} ${styles.logo}`} />
      {[72, 60, 80, 55, 68, 62].map((w, i) => (
        <div key={i} className={styles.line} style={{ width: `${w}%` }} />
      ))}
    </aside>
    <div className={styles.main} aria-hidden="true">
      <div className={styles.header} />
      <div className={styles.content}>
        <div className={`${styles.block} ${styles.title}`} />
        <div className={styles.cards}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`${styles.block} ${styles.card}`} />
          ))}
        </div>
        <div className={`${styles.block} ${styles.panel}`} />
      </div>
    </div>
  </div>
);

export default DashboardSkeleton;
