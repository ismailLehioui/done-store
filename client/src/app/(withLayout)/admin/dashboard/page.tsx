'use client';

import BarChart from '@/components/UI/BarChart';
import PieChart from '@/components/UI/PieChart';
import TotalCard, { type StatCardItem } from '@/components/UI/TotalCard';
import { useGetDashboardStatsQuery } from '@/redux/api/statsApi';
import { ReloadOutlined } from '@ant-design/icons';
import { Alert, Button, Empty, Skeleton, Tag } from 'antd';
import dayjs from 'dayjs';
import Link from 'next/link';
import styles from './dashboard.module.css';

const money = (value: number) => `${value.toLocaleString('fr-FR')} DT`;
const count = (value: number) => value.toLocaleString('fr-FR');

const STATUS_LABELS: Record<string, { label: string; color?: string }> = {
  scheduled: { label: 'Planifiée' },
  assignToTechnican: { label: 'Technicien assigné', color: 'blue' },
  in_progress: { label: 'En cours', color: 'gold' },
  awaiting_parts: { label: 'En attente de pièces', color: 'orange' },
  on_hold: { label: 'En pause', color: 'default' },
  payment_pending: { label: 'Paiement en attente', color: 'red' },
  ready_for_pickup: { label: 'Prête à récupérer', color: 'cyan' },
  fixed: { label: 'Réparée', color: 'green' },
  completed: { label: 'Terminée', color: 'green' },
  dispatched: { label: 'Livrée', color: 'green' },
};

const trend = (current: number, previous: number) => {
  if (!previous) return current ? 'Premier mois avec des revenus' : 'Aucun revenu le mois dernier';
  const change = Math.round(((current - previous) / previous) * 100);
  return `${change >= 0 ? '+' : ''}${change} % vs mois dernier`;
};

const Dashboard = () => {
  const { data: stats, isLoading, isError, isFetching, refetch } = useGetDashboardStatsQuery();

  const cards: StatCardItem[] = stats ? [
    { label: 'Revenus du mois', value: money(stats.revenue.month), note: trend(stats.revenue.month, stats.revenue.previousMonth), icon: 'ri-briefcase-line', variant: 'gold' },
    { label: `Revenus ${dayjs().year()}`, value: money(stats.revenue.year), note: 'Factures payées', icon: 'ri-money-dollar-circle-line', variant: 'yellow' },
    { label: 'Réparations terminées', value: count(stats.repairs.done), note: `${count(stats.repairs.thisMonth)} nouvelle(s) ce mois`, icon: 'ri-task-line', variant: 'navy' },
    { label: 'Réparations en cours', value: count(stats.repairs.active), note: 'Pas encore terminées', icon: 'ri-loader-line', variant: 'red' },
    { label: 'Factures impayées', value: money(stats.revenue.unpaidAmount), note: `${count(stats.revenue.unpaidCount)} facture(s)`, icon: 'ri-file-warning-line', variant: 'light' },
    { label: 'Clients', value: count(stats.customers.total), note: `+${count(stats.customers.newThisMonth)} ce mois`, icon: 'ri-user-line', variant: 'light' },
    { label: 'Produits en ligne', value: count(stats.products.published), note: 'Publiés dans la boutique', icon: 'ri-shopping-bag-line', variant: 'light' },
    { label: 'Ruptures de stock', value: count(stats.products.outOfStock), note: 'Produits publiés à 0', icon: 'ri-alert-line', variant: 'light' },
  ] : [];

  return (
    <main className={styles.dashboard}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>ESPACE ADMINISTRATION</p>
          <h1>Vue d’ensemble</h1>
          <p className={styles.subtitle}>Chiffres réels de votre boutique et de votre atelier.</p>
        </div>
        <Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => refetch()}>Actualiser</Button>
      </header>

      {isError && (
        <Alert type="error" showIcon message="Impossible de charger les statistiques." action={<Button size="small" onClick={() => refetch()}>Réessayer</Button>} />
      )}

      <section aria-label="Indicateurs clés">
        {isLoading ? <Skeleton active paragraph={{ rows: 4 }} /> : stats && <TotalCard cards={cards} />}
      </section>

      {stats && (
        <>
          <div className={styles.chartsGrid}>
            <section className={styles.chartCard}>
              <header className={styles.chartHeader}>
                <div>
                  <h2>Évolution de l’activité</h2>
                  <p>Revenus encaissés et nouvelles réparations par mois</p>
                </div>
                <span className={styles.chartPeriod}>6 mois</span>
              </header>
              <div className={styles.chartArea}>
                <BarChart monthly={stats.monthly} />
              </div>
            </section>

            <section className={styles.chartCard}>
              <header className={styles.chartHeader}>
                <div>
                  <h2>Réparations par appareil</h2>
                  <p>Depuis le début</p>
                </div>
              </header>
              <div className={`${styles.chartArea} ${styles.pieChartArea}`}>
                {stats.byDevice.length ? <PieChart items={stats.byDevice} /> : <Empty description="Aucune réparation" />}
              </div>
            </section>
          </div>

          <section className={styles.chartCard} style={{ marginTop: 16 }}>
            <header className={styles.chartHeader}>
              <div>
                <h2>Dernières réparations</h2>
                <p>Les 5 demandes les plus récentes</p>
              </div>
              <Link href="/admin/service-request"><Button>Tout voir</Button></Link>
            </header>
            {stats.recentRepairs.length ? (
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {stats.recentRepairs.map((repair) => {
                  const status = STATUS_LABELS[repair.status] || { label: repair.status };
                  return (
                    <li key={repair.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '10px 0', borderTop: '1px solid var(--color-border-subtle)' }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600 }}>{repair.deviceType}</div>
                        <small style={{ color: 'var(--color-text-subtle)' }}>{repair.user?.name || 'Client'} · {dayjs(repair.createdAt).format('DD/MM/YYYY')}</small>
                      </div>
                      <Tag color={status.color}>{status.label}</Tag>
                    </li>
                  );
                })}
              </ul>
            ) : <Empty description="Aucune réparation pour l’instant" />}
          </section>
        </>
      )}
    </main>
  );
};

export default Dashboard;
