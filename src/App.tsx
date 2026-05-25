import { SoilCanvas } from './components/SoilCanvas';
import { ControlPanel } from './components/ControlPanel';
import { DataCharts } from './components/DataCharts';
import { useAnimationLoop } from './hooks/useAnimationLoop';

function App() {
  useAnimationLoop();

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-100 via-green-50 to-teal-100">
      <header className="bg-gradient-to-r from-green-700 to-teal-700 text-white py-6 px-4 shadow-lg">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <span className="text-4xl">🌱</span>
            种子萌发与水势模拟
          </h1>
          <p className="mt-2 text-green-100">
            探索植物生理学的奥秘 - 调节土壤含水量和温度，观察种子吸水萌发的全过程
          </p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-8 px-4">
        <div className="flex flex-wrap justify-center items-start gap-6">
          <ControlPanel />
          
          <div className="flex flex-col items-center">
            <SoilCanvas />
            <p className="mt-3 text-sm text-gray-600 text-center max-w-md">
              💡 种子位于土壤中央，水分从高水势区域向低水势区域流动
            </p>
          </div>

          <DataCharts />
        </div>
      </main>

      <footer className="bg-gradient-to-r from-green-800 to-teal-800 text-white py-4 mt-8">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm">
          <p>🌍 植物生理学交互式教学工具 | 基于水势原理的科学模拟</p>
          <p className="text-green-200 mt-1">
            了解水分如何从土壤进入种子，启动神奇的生命过程
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
