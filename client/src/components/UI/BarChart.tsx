'use client';
import { memo } from 'react';
import {
    Chart as ChartJS,
    BarController,
    LineController,
    CategoryScale,
    LinearScale,
    BarElement,
    LineElement,
    PointElement,
    Tooltip,
    Legend,
    type ChartData,
    type ChartOptions,
} from 'chart.js';
import { Chart } from 'react-chartjs-2';

ChartJS.register(BarController, LineController, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend);

const options: ChartOptions<'bar' | 'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { position: 'top' } },
    scales: {
        y: { beginAtZero: true, title: { display: true, text: 'Revenus (DT)' } },
        y1: { beginAtZero: true, position: 'right', grid: { drawOnChartArea: false }, ticks: { precision: 0 }, title: { display: true, text: 'Réparations' } },
    },
};

const monthLabel = (key: string) => {
    const [year, month] = key.split('-').map(Number);
    return new Date(year, month - 1, 1).toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
};

/** Paid revenue (bars) and new repairs (line) per month. */
const BarChart = ({ monthly }: { monthly: { key: string; revenue: number; repairs: number }[] }) => {
    const data: ChartData<'bar' | 'line'> = {
        labels: monthly.map((month) => monthLabel(month.key)),
        datasets: [
            { type: 'bar', label: 'Revenus encaissés (DT)', data: monthly.map((m) => m.revenue), backgroundColor: '#ffc400', borderRadius: 6, yAxisID: 'y' },
            { type: 'line', label: 'Nouvelles réparations', data: monthly.map((m) => m.repairs), borderColor: '#171717', backgroundColor: '#171717', tension: 0.3, yAxisID: 'y1' },
        ],
    };
    return <Chart type="bar" options={options} data={data} />;
};

export default memo(BarChart);
