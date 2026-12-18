import styles from "./TotalCard.module.css";

export type StatCardItem = {
  label: string;
  value: string;
  /** small line under the value (comparison, detail) */
  note?: string;
  icon: string;
  variant: "gold" | "yellow" | "navy" | "red" | "light";
};

const TotalCard = ({ cards }: { cards: StatCardItem[] }) => (
  <div className={styles.statsGrid}>
    {cards.map((card) => (
      <article className={`${styles.statCard} ${styles[card.variant]}`} key={card.label}>
        <div className={styles.statCopy}>
          <h2>{card.label}</h2>
          <p>{card.value}</p>
          {card.note && <small className={styles.note}>{card.note}</small>}
        </div>
        <span className={styles.iconFrame} aria-hidden="true">
          <i className={card.icon} />
        </span>
      </article>
    ))}
  </div>
);

export default TotalCard;
