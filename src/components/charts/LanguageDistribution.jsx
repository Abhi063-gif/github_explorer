import React from 'react';
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

const PALETTE = [
  '#6366f1',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
  '#8b5cf6',
  '#ef4444',
  '#64748b',
];

export const LanguageDistribution = ({ data, title = 'Language Distribution' }) => {
  const languages = data?.languages || [];
  const percentages = data?.percentages || [];

  const chartData = {
    labels: languages,
    datasets: [
      {
        data: percentages,
        backgroundColor: languages.map((_, i) => PALETTE[i % PALETTE.length]),
        borderWidth: 0,
        hoverOffset: 6,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '58%',
    plugins: {
      legend: {
        position: 'right',
        labels: {
          color: '#94a3b8',
          usePointStyle: true,
          pointStyle: 'circle',
          padding: 14,
          font: { size: 12 },
        },
      },
      title: {
        display: Boolean(title),
        text: title,
        color: '#94a3b8',
        font: { size: 13, weight: '600' },
        padding: { bottom: 12 },
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.92)',
        callbacks: {
          label: (ctx) => ` ${ctx.label}: ${ctx.parsed}%`,
        },
      },
    },
  };

  return (
    <div className="surface-card p-5">
      <div className="h-64 w-full">
        <Doughnut data={chartData} options={options} />
      </div>
    </div>
  );
};
