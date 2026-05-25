import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { useGameStore } from '../store/useGameStore';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export function DataCharts() {
  const dataPoints = useGameStore((state) => state.dataPoints);

  const labels = dataPoints.map((point) => point.time.toFixed(1));

  const waterPotentialData = {
    labels,
    datasets: [
      {
        label: '种子水势 (MPa)',
        data: dataPoints.map((point) => point.seedWaterPotential),
        borderColor: 'rgb(147, 51, 234)',
        backgroundColor: 'rgba(147, 51, 234, 0.1)',
        tension: 0.4,
        fill: true,
        pointRadius: 2,
      },
      {
        label: '土壤水势 (MPa)',
        data: dataPoints.map((point) => point.soilWaterPotential),
        borderColor: 'rgb(20, 184, 166)',
        backgroundColor: 'rgba(20, 184, 166, 0.1)',
        tension: 0.4,
        fill: true,
        pointRadius: 2,
      },
    ],
  };

  const germinationData = {
    labels,
    datasets: [
      {
        label: '种子体积 (相对)',
        data: dataPoints.map((point) => point.seedVolume),
        borderColor: 'rgb(245, 158, 11)',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        tension: 0.4,
        fill: true,
        pointRadius: 2,
        yAxisID: 'y',
      },
      {
        label: '萌发进度 (%)',
        data: dataPoints.map((point) => point.germinationStage * 100),
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        tension: 0.4,
        fill: true,
        pointRadius: 2,
        yAxisID: 'y1',
      },
    ],
  };

  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          font: {
            size: 11,
          },
        },
      },
    },
    scales: {
      x: {
        title: {
          display: true,
          text: '时间 (秒)',
          font: {
            size: 11,
          },
        },
        ticks: {
          maxTicksLimit: 8,
        },
      },
    },
  };

  const waterPotentialOptions = {
    ...commonOptions,
    plugins: {
      ...commonOptions.plugins,
      title: {
        display: true,
        text: '水势变化曲线',
        font: {
          size: 14,
          weight: 'bold' as const,
        },
      },
    },
    scales: {
      ...commonOptions.scales,
      y: {
        title: {
          display: true,
          text: '水势 (MPa)',
          font: {
            size: 11,
          },
        },
      },
    },
  };

  const germinationOptions = {
    ...commonOptions,
    plugins: {
      ...commonOptions.plugins,
      title: {
        display: true,
        text: '萌发生长曲线',
        font: {
          size: 14,
          weight: 'bold' as const,
        },
      },
    },
    scales: {
      x: commonOptions.scales.x,
      y: {
        type: 'linear' as const,
        display: true,
        position: 'left' as const,
        title: {
          display: true,
          text: '体积',
          font: {
            size: 11,
          },
        },
      },
      y1: {
        type: 'linear' as const,
        display: true,
        position: 'right' as const,
        title: {
          display: true,
          text: '萌发进度 (%)',
          font: {
            size: 11,
          },
        },
        min: 0,
        max: 100,
        grid: {
          drawOnChartArea: false,
        },
      },
    },
  };

  return (
    <div className="w-80 space-y-4">
      <div className="bg-white/80 backdrop-blur rounded-2xl shadow-xl p-5 border border-teal-200">
        <h2 className="text-lg font-bold text-teal-800 mb-4 flex items-center gap-2">
          <span className="text-xl">📊</span>
          数据监控
        </h2>
        
        <div className="h-52 mb-4">
          <Line data={waterPotentialData} options={waterPotentialOptions} />
        </div>

        <div className="h-52">
          <Line data={germinationData} options={germinationOptions} />
        </div>
      </div>

      <div className="bg-white/80 backdrop-blur rounded-2xl shadow-xl p-5 border border-purple-200">
        <h3 className="font-semibold text-purple-800 mb-3 flex items-center gap-2">
          <span>📚</span>
          水势知识
        </h3>
        <div className="space-y-2 text-sm text-gray-700">
          <div className="flex items-start gap-2">
            <span className="text-purple-500">•</span>
            <p><strong>水势</strong>：衡量水分能量状态的指标，单位 MPa</p>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-purple-500">•</span>
            <p><strong>流动方向</strong>：水分从高水势流向低水势</p>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-purple-500">•</span>
            <p><strong>溶质势</strong>：溶质对水势的影响，恒为负值</p>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-purple-500">•</span>
            <p><strong>压力势</strong>：细胞膨胀产生的压力，一般为正</p>
          </div>
        </div>
      </div>
    </div>
  );
}
