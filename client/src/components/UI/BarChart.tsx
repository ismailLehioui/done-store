'use client';
import { memo } from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    type ChartOptions,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
);

const options: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
        legend: {
            position: 'top' as const,
        },
        title: {
            display: false,
        },
    },
};

const labels = ['January', 'February', 'March', 'April', 'May', 'June', 'July'];
const getRandomNumber = (min: number, max: number) =>
    Math.floor(Math.random() * (max - min + 1)) + min;
const data = {
    labels,
    datasets: [
        {
            label: 'Mobile',
            data: labels.map(() => getRandomNumber(0, 1000)),
            backgroundColor: '#ffc400',
        },
        {
            label: 'Leptop',
            data: labels.map(() => getRandomNumber(0, 1000)),
            backgroundColor: '#111111',
        },
        {
            label: 'Tablet',
            data: labels.map(() => getRandomNumber(0, 1000)),
            backgroundColor: '#ffd84d',
        },
        {
            label: 'Others',
            data: labels.map(() => getRandomNumber(0, 1000)),
            backgroundColor: '#e63946',
        },
    ],
};

const BarChart = () => <Bar options={options} data={data} />;

export default memo(BarChart);