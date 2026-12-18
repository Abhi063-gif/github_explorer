import React from 'react';
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

export const IssuesChart = ({ data, title = 'Issues Overview' }) => {
  const chartData = {
    labels: ['Open', 'Closed'],
    datasets: [
      {
        data: [data?.open || 0, data?.closed || 0],
        backgroundColor: ['rgba(244, 63, 94, 0.85)', 'rgba(16, 185, 129, 0.85)'],
        borderWidth: 0,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '60%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#94a3b8',
          usePointStyle: true,
          pointStyle: 'circle',
          padding: 16,
        },
      },
      title: {
        display: Boolean(title),
        text: title,
        color: '#94a3b8',
        font: { size: 13, weight: '600' },
        padding: { bottom: 12 },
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
