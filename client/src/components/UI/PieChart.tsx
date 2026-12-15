'use client';
import { memo } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, type ChartOptions } from 'chart.js';
import { Pie } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

const data = {
    labels: ['Mobile', 'Leptop', 'Tablet', 'Others'],
    datasets: [
        {
            label: 'Total Source Of Revenue',
            data: [12, 19, 3, 5],
            backgroundColor: [
                '#ffc400',
                '#111111',
                '#ffd84d',
                '#e63946',
            ],
            borderColor: ['#fff'],
            borderWidth: 1,
        },
    ],
};
const options: ChartOptions<'pie'> = {
    animation: false,
};

const PieChart = () => (
    <div style={{ maxHeight: '30rem', maxWidth: '100%' }}>
        <Pie data={data} options={options} />
    </div>
);

export default memo(PieChart);