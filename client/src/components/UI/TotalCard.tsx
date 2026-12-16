import styles from "./TotalCard.module.css";

const TotalCard = () => {
  const cards = [
    { label: "Revenus mensuels", value: "$40,000", icon: "ri-briefcase-line", variant: "gold" },
    { label: "Revenus annuels", value: "$40,000", icon: "ri-money-dollar-circle-line", variant: "yellow" },
    { label: "Réparations terminées", value: "260", icon: "ri-task-line", variant: "navy" },
    { label: "En attente", value: "40", icon: "ri-loader-line", variant: "red" },
  ];

  return (
    <div className={styles.statsGrid}>
      {cards.map((card) => (
        <article className={`${styles.statCard} ${styles[card.variant]}`} key={card.label}>
          <div className={styles.statCopy}>
            <h2>{card.label}</h2>
            <p>{card.value}</p>
          </div>
          <span className={styles.iconFrame} aria-hidden="true">
            <i className={card.icon} />
          </span>
        </article>
      ))}
    </div>
  )
}

export default TotalCard