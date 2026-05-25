import { useGameStore } from '../store/useGameStore';
import type { ThresholdCheckResult } from '../engine/GerminationEngine';

function ThresholdStatusPanel({ thresholdCheck }: { thresholdCheck: ThresholdCheckResult }) {
  const getContainerClass = () => {
    const base = 'rounded-xl p-3 border transition-all duration-300';
    switch (thresholdCheck.severity) {
      case 'critical': return `${base} bg-red-50 border-red-200`;
      case 'warning': return `${base} bg-yellow-50 border-yellow-200`;
      default: return `${base} bg-green-50 border-green-200`;
    }
  };

  const getBadgeClass = () => {
    switch (thresholdCheck.severity) {
      case 'critical': return 'bg-red-100 text-red-700';
      case 'warning': return 'bg-yellow-100 text-yellow-700';
      default: return 'bg-green-100 text-green-700';
    }
  };

  const getStatusIcon = () => {
    switch (thresholdCheck.severity) {
      case 'critical': return '⚠️';
      case 'warning': return '⚡';
      default: return '✅';
    }
  };

  const getStatusText = () => {
    switch (thresholdCheck.severity) {
      case 'critical': return '严重';
      case 'warning': return '警告';
      default: return '正常';
    }
  };

  return (
    <div className={getContainerClass()}>
      <div className="text-xs text-amber-600 mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1">
          {getStatusIcon()} 水势状态
        </span>
        <span className={`px-2 py-0.5 rounded text-xs font-medium ${getBadgeClass()}`}>
          {getStatusText()}
        </span>
      </div>
      
      {thresholdCheck.severity !== 'safe' && (
        <div className="space-y-1">
          {thresholdCheck.warnings.map((warning, i) => (
            <div key={i} className="text-xs text-yellow-700 bg-yellow-50 px-2 py-1 rounded">
              {warning}
            </div>
          ))}
          {thresholdCheck.errors.map((error, i) => (
            <div key={i} className="text-xs text-red-700 bg-red-50 px-2 py-1 rounded">
              {error}
            </div>
          ))}
        </div>
      )}
      
      {thresholdCheck.severity === 'safe' && (
        <div className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded">
          环境条件良好，水分吸收正常
        </div>
      )}
    </div>
  );
}

function SamplingStatusPanel({ sampleCount, adaptiveInterval }: { sampleCount: number; adaptiveInterval: number }) {
  return (
    <div className="bg-white/60 rounded-xl p-3">
      <div className="text-xs text-amber-600 mb-2">数据采样状态</div>
      <div className="grid grid-cols-2 gap-2">
        <div className="text-center">
          <div className="text-lg font-bold text-teal-600">{sampleCount}</div>
          <div className="text-xs text-gray-500">采样点数</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-bold text-purple-600">
            {adaptiveInterval.toFixed(1)}s
          </div>
          <div className="text-xs text-gray-500">采样间隔</div>
        </div>
      </div>
    </div>
  );
}

export function ControlPanel() {
  const soil = useGameStore((state) => state.soil);
  const seed = useGameStore((state) => state.seed);
  const status = useGameStore((state) => state.status);
  const elapsedTime = useGameStore((state) => state.elapsedTime);
  const score = useGameStore((state) => state.score);
  const lastThresholdCheck = useGameStore((state) => state.lastThresholdCheck);
  const samplingMetadata = useGameStore((state) => state.samplingMetadata);
  const dataPoints = useGameStore((state) => state.dataPoints);
  const setSoilWaterContent = useGameStore((state) => state.setSoilWaterContent);
  const setTemperature = useGameStore((state) => state.setTemperature);
  const startSimulation = useGameStore((state) => state.startSimulation);
  const pauseSimulation = useGameStore((state) => state.pauseSimulation);
  const resetSimulation = useGameStore((state) => state.resetSimulation);

  const isIdle = status === 'idle';
  const isRunning = status === 'running';
  const isPaused = status === 'paused';
  const isFinished = status === 'success' || status === 'failed';

  const getStatusText = () => {
    switch (status) {
      case 'idle': return '⏸️ 准备就绪';
      case 'running': return '▶️ 模拟进行中';
      case 'paused': return '⏸️ 已暂停';
      case 'success': return '✅ 萌发成功！';
      case 'failed': return '❌ 萌发失败';
      default: return '';
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'success': return 'text-green-600 bg-green-100';
      case 'failed': return 'text-red-600 bg-red-100';
      case 'running': return 'text-blue-600 bg-blue-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="w-72 bg-gradient-to-br from-amber-50 to-orange-100 rounded-2xl shadow-xl p-6 border border-amber-200">
      <h2 className="text-xl font-bold text-amber-900 mb-4 flex items-center gap-2">
        <span className="text-2xl">🎛️</span>
        控制面板
      </h2>

      <div className={`mb-6 p-3 rounded-xl text-center font-semibold ${getStatusColor()}`}>
        {getStatusText()}
      </div>

      <div className="space-y-5">
        <div>
          <label className="flex items-center justify-between text-sm font-medium text-amber-800 mb-2">
            <span className="flex items-center gap-2">
              <span className="text-lg">💧</span>
              土壤含水量
            </span>
            <span className="font-mono bg-blue-100 text-blue-700 px-2 py-1 rounded">
              {soil.waterContent}%
            </span>
          </label>
          <input
            type="range"
            min="0"
            max="100"
            value={soil.waterContent}
            onChange={(e) => setSoilWaterContent(Number(e.target.value))}
            disabled={!isIdle}
            className="w-full h-3 bg-blue-200 rounded-full appearance-none cursor-pointer
                       [&::-webkit-slider-thumb]:appearance-none
                       [&::-webkit-slider-thumb]:w-6
                       [&::-webkit-slider-thumb]:h-6
                       [&::-webkit-slider-thumb]:rounded-full
                       [&::-webkit-slider-thumb]:bg-blue-500
                       [&::-webkit-slider-thumb]:shadow-lg
                       [&::-webkit-slider-thumb]:cursor-pointer
                       [&::-webkit-slider-thumb]:hover:bg-blue-600
                       disabled:[&::-webkit-slider-thumb]:bg-gray-400
                       disabled:cursor-not-allowed"
          />
          <div className="flex justify-between text-xs text-amber-600 mt-1">
            <span>0%</span>
            <span className="text-green-600 font-semibold">最适: 60-70%</span>
            <span>100%</span>
          </div>
        </div>

        <div>
          <label className="flex items-center justify-between text-sm font-medium text-amber-800 mb-2">
            <span className="flex items-center gap-2">
              <span className="text-lg">🌡️</span>
              温度
            </span>
            <span className="font-mono bg-red-100 text-red-700 px-2 py-1 rounded">
              {soil.temperature}°C
            </span>
          </label>
          <input
            type="range"
            min="0"
            max="40"
            value={soil.temperature}
            onChange={(e) => setTemperature(Number(e.target.value))}
            disabled={!isIdle}
            className="w-full h-3 bg-red-200 rounded-full appearance-none cursor-pointer
                       [&::-webkit-slider-thumb]:appearance-none
                       [&::-webkit-slider-thumb]:w-6
                       [&::-webkit-slider-thumb]:h-6
                       [&::-webkit-slider-thumb]:rounded-full
                       [&::-webkit-slider-thumb]:bg-red-500
                       [&::-webkit-slider-thumb]:shadow-lg
                       [&::-webkit-slider-thumb]:cursor-pointer
                       [&::-webkit-slider-thumb]:hover:bg-red-600
                       disabled:[&::-webkit-slider-thumb]:bg-gray-400
                       disabled:cursor-not-allowed"
          />
          <div className="flex justify-between text-xs text-amber-600 mt-1">
            <span>0°C</span>
            <span className="text-green-600 font-semibold">最适: 25-30°C</span>
            <span>40°C</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="bg-white/60 rounded-xl p-3 text-center">
            <div className="text-xs text-amber-600 mb-1">模拟时间</div>
            <div className="font-mono text-lg font-bold text-amber-900">
              {elapsedTime.toFixed(1)}s
            </div>
          </div>
          <div className="bg-white/60 rounded-xl p-3 text-center">
            <div className="text-xs text-amber-600 mb-1">种子含水量</div>
            <div className="font-mono text-lg font-bold text-blue-700">
              {seed.waterContent.toFixed(1)}%
            </div>
          </div>
          <div className="bg-white/60 rounded-xl p-3 text-center">
            <div className="text-xs text-amber-600 mb-1">种子水势</div>
            <div className="font-mono text-sm font-bold text-purple-700">
              {seed.waterPotential.toFixed(3)} MPa
            </div>
          </div>
          <div className="bg-white/60 rounded-xl p-3 text-center">
            <div className="text-xs text-amber-600 mb-1">土壤水势</div>
            <div className="font-mono text-sm font-bold text-teal-700">
              {soil.matricPotential.toFixed(3)} MPa
            </div>
          </div>
        </div>

        <div className="bg-white/60 rounded-xl p-3">
          <div className="text-xs text-amber-600 mb-2">萌发进度</div>
          <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-green-400 to-green-600 transition-all duration-300"
              style={{ width: `${seed.germinationStage * 100}%` }}
            />
          </div>
          <div className="text-right text-xs text-green-600 mt-1 font-medium">
            {(seed.germinationStage * 100).toFixed(1)}%
          </div>
        </div>

        {lastThresholdCheck && (
          <ThresholdStatusPanel thresholdCheck={lastThresholdCheck} />
        )}

        {(isRunning || isPaused) && (
          <SamplingStatusPanel 
            sampleCount={dataPoints.length} 
            adaptiveInterval={samplingMetadata.adaptiveInterval} 
          />
        )}

        {isFinished && (
          <div className="bg-gradient-to-r from-yellow-100 to-amber-100 rounded-xl p-4 text-center border-2 border-yellow-300">
            <div className="text-sm text-amber-700 mb-1">最终得分</div>
            <div className="text-4xl font-bold text-amber-900">
              🏆 {score}
            </div>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          {(isIdle || isPaused) && !isFinished && (
            <button
              onClick={startSimulation}
              className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700
                         text-white font-bold py-3 px-4 rounded-xl shadow-lg transform hover:scale-105
                         transition-all duration-200 flex items-center justify-center gap-2"
            >
              <span>▶️</span>
              开始
            </button>
          )}
          {isRunning && (
            <button
              onClick={pauseSimulation}
              className="flex-1 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700
                         text-white font-bold py-3 px-4 rounded-xl shadow-lg transform hover:scale-105
                         transition-all duration-200 flex items-center justify-center gap-2"
            >
              <span>⏸️</span>
              暂停
            </button>
          )}
          <button
            onClick={resetSimulation}
            className="flex-1 bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700
                       text-white font-bold py-3 px-4 rounded-xl shadow-lg transform hover:scale-105
                       transition-all duration-200 flex items-center justify-center gap-2"
          >
            <span>🔄</span>
            重置
          </button>
        </div>
      </div>

      <div className="mt-6 p-4 bg-amber-50 rounded-xl border border-amber-200">
        <h3 className="font-semibold text-amber-800 mb-2 flex items-center gap-2">
          <span>💡</span> 小提示
        </h3>
        <ul className="text-xs text-amber-700 space-y-1">
          <li>• 水分从高水势流向低水势</li>
          <li>• 种子水势越低，吸水越快</li>
          <li>• 温度影响酶活性和生长速率</li>
          <li>• 越接近最适条件得分越高！</li>
        </ul>
      </div>
    </div>
  );
}
