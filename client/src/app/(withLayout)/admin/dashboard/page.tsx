import BarChart from '@/components/UI/BarChart';
import PieChart from '@/components/UI/PieChart';
import TotalCard from '@/components/UI/TotalCard';
import styles from './dashboard.module.css';

const Dashboard = () => {
  return (
    <main className={styles.dashboard}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>ESPACE ADMINISTRATION</p>
          <h1>Vue d’ensemble</h1>
          <p className={styles.subtitle}>Suivez l’activité de votre boutique et de votre atelier.</p>
        </div>
        <span className={styles.pageBadge}>Tableau de bord</span>
      </header>

      <section aria-label="Indicateurs clés">
        <TotalCard/>
      </section>

      <div className={styles.chartsGrid}>
        <section className={styles.chartCard}>
          <header className={styles.chartHeader}>
            <div>
              <h2>Évolution des revenus</h2>
              <p>Activité mensuelle par catégorie</p>
            </div>
            <span className={styles.chartPeriod}>7 mois</span>
          </header>
          <div className={styles.chartArea}>
            <BarChart />
          </div>
        </section>

        <section className={styles.chartCard}>
          <header className={styles.chartHeader}>
            <div>
              <h2>Répartition des revenus</h2>
              <p>Sources d’activité</p>
            </div>
          </header>
          <div className={`${styles.chartArea} ${styles.pieChartArea}`}>
            <PieChart />
          </div>
        </section>
      </div>
    </main>
  )
}

export default Dashboard;