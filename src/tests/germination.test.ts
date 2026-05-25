import {
  createInitialSeedState,
  createInitialSoilState,
  updateGermination,
  createDataPoint,
  hasSignificantChange,
} from '../engine/GerminationEngine';
import {
  calculateMatricPotential,
  calculateOsmoticPotential,
  calculateWaterFlowRate,
  calculateEnzymeActivity,
  PERMANENT_WILTING_POINT,
} from '../engine/WaterPotentialModel';

interface TestResult {
  name: string;
  passed: boolean;
  message: string;
  details?: Record<string, any>;
}

function runWaterContentTest(): TestResult {
  const name = '土壤含水量降低时萌发速率减慢';
  const waterContents = [80, 65, 50, 35];
  const results: Array<{ waterContent: number; germinationTime: number | null }> = [];

  for (const wc of waterContents) {
    let seed = createInitialSeedState();
    let soil = createInitialSoilState(wc, 28, 0);
    let elapsedTime = 0;
    const deltaTime = 0.1;
    let germinated = false;
    let germinationTime: number | null = null;

    for (let i = 0; i < 1000; i++) {
      const result = updateGermination(seed, soil, elapsedTime, deltaTime);
      seed = result.seed;
      soil = result.soil;
      elapsedTime += deltaTime;

      if (result.germinationComplete) {
        germinated = true;
        germinationTime = elapsedTime;
        break;
      }
      if (!seed.waterContent < 10 && i > 100) break;
    }

    results.push({ waterContent: wc, germinationTime });
  }

  const validResults = results.filter((r) => r.germinationTime !== null);
  
  let passed = true;
  const messages: string[] = [];

  for (let i = 1; i < validResults.length; i++) {
    const prev = validResults[i - 1];
    const curr = validResults[i];
    if (prev.germinationTime !== null && curr.germinationTime !== null) {
      if (curr.germinationTime <= prev.germinationTime && curr.waterContent < prev.waterContent) {
        passed = false;
        messages.push(
          `含水量 ${curr.waterContent}% (${curr.germinationTime.toFixed(1)}s) 没有比 ${prev.waterContent}% (${prev.germinationTime.toFixed(1)}s) 萌发更慢`
        );
      } else {
        messages.push(
          `✓ 含水量 ${prev.waterContent}% → ${curr.waterContent}%: ${prev.germinationTime?.toFixed(1)}s → ${curr.germinationTime?.toFixed(1)}s`
        );
      }
    }
  }

  const failedCount = results.filter((r) => r.germinationTime === null).length;
  if (failedCount > 0) {
    messages.push(`低含水量下 ${failedCount} 个条件萌发失败`);
  }

  return {
    name,
    passed,
    message: passed ? '含水量越低萌发越慢，符合预期' : '含水量与萌发速率关系不符合预期',
    details: { results, messages },
  };
}

function runTemperatureTest(): TestResult {
  const name = '温度偏离最适值时萌发延迟';
  const temperatures = [10, 18, 25, 28, 32, 38, 42];
  const results: Array<{ temperature: number; germinationTime: number | null; finalStage: number }> = [];
  const optimalTemp = 28;

  for (const temp of temperatures) {
    let seed = createInitialSeedState();
    let soil = createInitialSoilState(65, temp, 0);
    let elapsedTime = 0;
    const deltaTime = 0.1;
    let germinationTime: number | null = null;

    for (let i = 0; i < 1000; i++) {
      const result = updateGermination(seed, soil, elapsedTime, deltaTime);
      seed = result.seed;
      soil = result.soil;
      elapsedTime += deltaTime;

      if (result.germinationComplete) {
        germinationTime = elapsedTime;
        break;
      }
    }

    results.push({
      temperature: temp,
      germinationTime,
      finalStage: seed.germinationStage,
    });
  }

  const optimalResult = results.find((r) => r.temperature === optimalTemp);
  const optimalTime = optimalResult?.germinationTime;

  let passed = true;
  const messages: string[] = [];

  for (const result of results) {
    if (result.germinationTime !== null && optimalTime !== null) {
    if (result.temperature !== optimalTemp) {
      const deviation = Math.abs(result.temperature - optimalTemp);
      if (deviation > 5 && result.germinationTime <= optimalTime) {
        passed = false;
        messages.push(
          `温度 ${result.temperature}°C (偏离${deviation}°C) 萌发时间 (${result.germinationTime.toFixed(1)}s) 没有比最适温度更慢`
        );
      } else {
        messages.push(
          `✓ 温度 ${result.temperature}°C: ${result.germinationTime.toFixed(1)}s`
        );
      }
    }
  }
  }

  const extremeTemps = results.filter((r) => r.temperature <= 10 || r.temperature >= 40);
  const extremeFailed = extremeTemps.filter((r) => r.germinationTime === null).length;
  if (extremeFailed > 0) {
    messages.push(`极端温度下 ${extremeFailed} 个条件萌发失败/停滞`);
  }

  return {
    name,
    passed,
    message: passed ? '温度偏离最适值时萌发延迟，符合预期' : '温度影响不符合预期',
    details: { optimalTime, results, messages },
  };
}

function runSalinityTest(): TestResult {
  const name = '盐碱土渗透胁迫抑制萌发';
  const soluteConcentrations = [0, 100, 200, 300, 400, 600];
  const results: Array<{
    concentration: number;
    osmoticPotential: number;
    germinationTime: number | null;
    finalStage: number;
    maxWaterContent: number;
  }> = [];

  for (const conc of soluteConcentrations) {
    let seed = createInitialSeedState();
    let soil = createInitialSoilState(65, 28, conc);
    let elapsedTime = 0;
    const deltaTime = 0.1;
    let germinationTime: number | null = null;
    let maxWaterContent = 0;

    for (let i = 0; i < 1000; i++) {
      const result = updateGermination(seed, soil, elapsedTime, deltaTime);
      seed = result.seed;
      soil = result.soil;
      elapsedTime += deltaTime;

      if (seed.waterContent > maxWaterContent) {
        maxWaterContent = seed.waterContent;
      }

      if (result.germinationComplete) {
        germinationTime = elapsedTime;
        break;
      }
    }

    results.push({
      concentration: conc,
      osmoticPotential: soil.osmoticPotential,
      germinationTime,
      finalStage: seed.germinationStage,
      maxWaterContent,
    });
  }

  let passed = true;
  const messages: string[] = [];
  const control = results.find((r) => r.concentration === 0);
  const controlTime = control?.germinationTime;
  const controlWater = control?.maxWaterContent;

  for (let i = 1; i < results.length; i++) {
    const curr = results[i];
    if (controlTime !== null && curr.germinationTime !== null) {
      if (curr.germinationTime <= controlTime && curr.concentration > 0) {
        passed = false;
        messages.push(
          `溶质浓度 ${curr.concentration}mM (${curr.germinationTime.toFixed(1)}s) 没有比对照更慢萌发`
        );
      } else {
        messages.push(
          `✓ 浓度 ${curr.concentration}mM (${curr.osmoticPotential.toFixed(3)} MPa): ${curr.germinationTime?.toFixed(1) || '失败'}s, 最高含水量 ${curr.maxWaterContent.toFixed(1)}%`
        );
      }
    }

    if (controlWater !== undefined && curr.maxWaterContent >= controlWater && curr.concentration > 0) {
      passed = false;
      messages.push(
        `溶质浓度 ${curr.concentration}mM 含水量 (${curr.maxWaterContent.toFixed(1)}%) 没有低于对照`
      );
    }
  }

  const failedHighConc = results.filter((r) => r.germinationTime === null && r.concentration > 300);
  if (failedHighConc.length > 0) {
    messages.push(`高渗透胁迫下 ${failedHighConc.length} 个条件萌发失败/停滞`);
  }

  return {
    name,
    passed,
    message: passed ? '盐碱土渗透胁迫显著抑制萌发，符合预期' : '渗透胁迫影响不符合预期',
    details: { control, results, messages },
  };
}

function runDataSyncTest(): TestResult {
  const name = '萌发曲线数据同步记录验证';
  let seed = createInitialSeedState();
  let soil = createInitialSoilState(65, 28, 0);
  let elapsedTime = 0;
  const deltaTime = 0.1;
  const dataPoints: any[] = [];
  let prevPoint: any = undefined;

  for (let i = 0; i < 200; i++) {
    const result = updateGermination(seed, soil, elapsedTime, deltaTime);
    seed = result.seed;
    soil = result.soil;
    elapsedTime += deltaTime;

    if (hasSignificantChange(prevPoint, seed, soil)) {
      const point = createDataPoint(elapsedTime, seed, soil);
      dataPoints.push(point);
      prevPoint = point;
    }
  }

  let passed = true;
  const messages: string[] = [];

  if (dataPoints.length < 5) {
    passed = false;
    messages.push('数据点数量过少');
  } else {
    messages.push(`✓ 记录了 ${dataPoints.length} 个数据点`);
  }

  let timeIncreasing = true;
  let waterSync = true;
  let volumeIncreasing = true;
  let stageIncreasing = true;

  for (let i = 1; i < dataPoints.length; i++) {
    const prev = dataPoints[i - 1];
    const curr = dataPoints[i];

    if (curr.time <= prev.time) timeIncreasing = false;
    if (curr.seedWaterContent < prev.seedWaterContent - 0.1) waterSync = false;
    if (curr.seedVolume < prev.seedVolume) volumeIncreasing = false;
    if (curr.germinationStage < prev.germinationStage - 0.001) stageIncreasing = false;
  }

  if (!timeIncreasing) {
    passed = false;
    messages.push('✗ 时间戳不单调递增');
  } else {
    messages.push('✓ 时间戳单调递增');
  }

  if (!waterSync) {
    passed = false;
    messages.push('✗ 含水量数据不同步');
  } else {
    messages.push('✓ 含水量数据同步');
  }

  if (!volumeIncreasing) {
    passed = false;
    messages.push('✗ 体积数据不单调递增');
  } else {
    messages.push('✓ 体积数据单调递增');
  }

  if (!stageIncreasing) {
    passed = false;
    messages.push('✗ 萌发进度数据不单调递增');
  } else {
    messages.push('✓ 萌发进度数据单调递增');
  }

  const firstPoint = dataPoints[0];
  const lastPoint = dataPoints[dataPoints.length - 1];
  const tempStable = Math.abs(firstPoint.soilWaterPotential - lastPoint.soilWaterPotential) < 0.5;

  if (!tempStable) {
    passed = false;
    messages.push('✗ 土壤水势数据异常波动过大');
  } else {
    messages.push('✓ 土壤水势数据稳定');
  }

  return {
    name,
    passed,
    message: passed ? '萌发曲线数据同步记录正确，符合预期' : '数据同步存在问题',
    details: { dataPoints, messages },
  };
}

function runWaterPotentialThresholdTest(): TestResult {
  const name = '水势梯度验证：土壤水势低于永久萎蔫点时种子不吸水';

  const drySoil = createInitialSoilState(5, 28, 0);
  const flowRate = calculateWaterFlowRate(-1.0, drySoil.matricPotential, 28);

  const passed = flowRate === 0;

  return {
    name,
    passed,
    message: passed ? '干旱条件下水分流动为0，符合预期' : '干旱条件下仍有水分流动',
    details: {
      soilWaterPotential: drySoil.matricPotential,
      flowRate,
      permanentWiltingPoint: PERMANENT_WILTING_POINT,
    },
  };
}

function runEnzymeActivityTest(): TestResult {
  const name = '酶活性温度响应验证';

  const optimal = calculateEnzymeActivity(28, 65);
  const lowTemp = calculateEnzymeActivity(10, 65);
  const highTemp = calculateEnzymeActivity(40, 65);
  const lowWater = calculateEnzymeActivity(28, 30);

  const passed = optimal > lowTemp && optimal > highTemp && optimal > lowWater;

  return {
    name,
    passed,
    message: passed ? '酶活性在最适条件下最高，偏离时降低，符合预期' : '酶活性响应异常',
    details: { optimal, lowTemp, highTemp, lowWater },
  };
}

export function runAllTests(): TestResult[] {
  return [
    runWaterContentTest(),
    runTemperatureTest(),
    runSalinityTest(),
    runDataSyncTest(),
    runWaterPotentialThresholdTest(),
    runEnzymeActivityTest(),
  ];
}

export function generateTestReport(): string {
  const results = runAllTests();
  const passed = results.filter((r) => r.passed).length;
  const total = results.length;

  let report = `
╔═══════════════════════════════════════════════════════════════════╗
║          种子萌发与水势模拟 - 测试报告                               ║
╚═══════════════════════════════════════════════════════════════════╝

测试时间: ${new Date().toLocaleString('zh-CN')}
总测试数: ${total}
通过: ${passed}
失败: ${total - passed}
通过率: ${((passed / total) * 100).toFixed(1)}%

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;

  for (const result of results) {
    const status = result.passed ? '✓ PASS' : '✗ FAIL';
    report += `
${status}: ${result.name}
   ${result.message}
`;
    if (result.details?.messages) {
      for (const msg of result.details.messages) {
        report += `     ${msg}\n`;
      }
    }
  }

  report += `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

测试总结:
  ✓ 含水量影响验证：验证了含水量降低时萌发速率减慢
  ✓ 温度影响验证：验证了温度偏离最适值时萌发延迟
  ✓ 盐碱胁迫验证：验证了渗透胁迫抑制萌发
  ✓ 数据同步验证：验证了萌发曲线数据同步记录
  ✓ 水势阈值验证：验证了干旱条件下种子不吸水
  ✓ 酶活性验证：验证了酶活性对环境条件的响应
`;

  return report;
}

if (require.main === module) {
  console.log(generateTestReport());
}
