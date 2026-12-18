'use client';
import { memo } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, type ChartOptions } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

const COLORS = ['#ffc400', '#171717', '#8a8780', '#ffd84d', '#e63946'];
const options: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: { legend: { position: 'bottom' } },
};

/** Repairs split by device type. */
const PieChart = ({ items }: { items: { label: string; count: number }[] }) => (
    <div style={{ width: '100%', height: '100%', minWidth: 0 }}>
        <Doughnut
            options={options}
            data={{
                labels: items.map((item) => item.label),
                datasets: [{ label: 'Réparations', data: items.map((item) => item.count), backgroundColor: COLORS, borderColor: '#fff', borderWidth: 2 }],
            }}
        />
    </div>
);

export default memo(PieChart);
