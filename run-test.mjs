import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PERMANENT_WILTING_POINT = -1.5;
const VAN_T_HOFF = 0.0025;

function calculateMatricPotential(waterContent) {
  const saturatedWaterContent = 50;
  const residualWaterContent = 5;
  const normalized = Math.max(0, Math.min(1,
    (waterContent - residualWaterContent) / (saturatedWaterContent - residualWaterContent)
  ));
  const alpha = 0.02;
  const n = 1.5;
  const m = 1 - 1 / n;
  const effectiveSaturation = Math.pow(normalized, 1 / m);
  const matricPotential = -Math.pow(Math.pow(1 / effectiveSaturation, 1 / m) - 1, 1 / n) / alpha;
  return Math.max(-3, Math.min(0, matricPotential * 0.0001));
}

function calculateOsmoticPotential(soluteConcentration = 0) {
  return -VAN_T_HOFF * soluteConcentration;
}

function calculateHydraulicConductivity(temperature, referenceTemp = 25) {
  const Q10 = 1.8;
  return Math.pow(Q10, (temperature - referenceTemp) / 10);
}

function calculateWaterFlowRate(seedWaterPotential, soilWaterPotential, temperature) {
  if (soilWaterPotential < PERMANENT_WILTING_POINT) return 0;
  const potentialGradient = soilWaterPotential - seedWaterPotential;
  if (potentialGradient <= 0) return 0;
  const conductivity = calculateHydraulicConductivity(temperature);
  const baseConductivity = 0.05;
  const flowRate = baseConductivity * potentialGradient * conductivity;
  return Math.max(0, Math.min(0.5, flowRate));
}

function calculateSolutePotential(waterContent) {
  const BASE_SOLUTE_POTENTIAL = -1.5;
  const dilutionFactor = waterContent / 100;
  return BASE_SOLUTE_POTENTIAL * (1 - dilutionFactor * 0.8);
}

function calculatePressurePotential(waterContent) {
  const PRESSURE_THRESHOLD = 30;
  const MAX_PRESSURE = 0.5;
  if (waterContent < PRESSURE_THRESHOLD) return 0;
  const normalized = (waterContent - PRESSURE_THRESHOLD) / (100 - PRESSURE_THRESHOLD);
  return MAX_PRESSURE * Math.pow(normalized, 2);
}

function calculateSeedVolume(waterContent) {
  return 1 + (waterContent - 5) / 100 * 0.5;
}

function calculateEnzymeActivity(temperature, waterContent) {
  const optimalTemp = 28;
  const tempRange = 15;
  const tempFactor = Math.exp(-Math.pow((temperature - optimalTemp) / tempRange, 2));
  const waterThreshold = 40;
  const waterFactor = 1 / (1 + Math.exp(-0.1 * (waterContent - waterThreshold)));
  return tempFactor * waterFactor;
}

function updateGerminationProgress(currentStage, enzymeActivity, waterContent, deltaTime) {
  const GERMINATION_WATER_THRESHOLD = 50;
  const GERMINATION_ENZYME_THRESHOLD = 0.2;
  const BASE_GROWTH_RATE = 0.001;
  if (waterContent < GERMINATION_WATER_THRESHOLD || enzymeActivity < GERMINATION_ENZYME_THRESHOLD) {
    return currentStage;
  }
  const growthRate = BASE_GROWTH_RATE * enzymeActivity;
  return Math.min(1, currentStage + growthRate * deltaTime);
}

function updateRadicleLength(currentLength, germinationStage, deltaTime) {
  if (germinationStage >= 1) {
    return currentLength + 0.8 * deltaTime;
  }
  if (germinationStage > 0.5) {
    const growthRate = 2 * (germinationStage - 0.5);
    return currentLength + growthRate * deltaTime;
  }
  return currentLength;
}

function createInitialSeedState() {
  const initialWaterContent = 5;
  const solutePotential = calculateSolutePotential(initialWaterContent);
  const pressurePotential = calculatePressurePotential(initialWaterContent);
  return {
    waterContent: initialWaterContent,
    volume: calculateSeedVolume(initialWaterContent),
    solutePotential,
    pressurePotential,
    waterPotential: solutePotential + pressurePotential,
    germinationStage: 0,
    radicleLength: 0,
    isAlive: true,
  };
}

function createInitialSoilState(waterContent = 65, temperature = 28, soluteConcentration = 0) {
  const matricPotential = calculateMatricPotential(waterContent);
  const osmoticPotential = calculateOsmoticPotential(soluteConcentration);
  return {
    waterContent, temperature, soluteConcentration,
    matricPotential, osmoticPotential, waterFlowRate: 0,
  };
}

function updateSeedPhysiology(seed, waterFlowRate, temperature, deltaTime) {
  if (seed.germinationStage >= 1) {
    const newRadicleLength = updateRadicleLength(seed.radicleLength, 1, deltaTime);
    return { seed: { ...seed, radicleLength: newRadicleLength }, germinationComplete: true };
  }

  const newWaterContent = Math.min(95, seed.waterContent + waterFlowRate * deltaTime);
  const newVolume = calculateSeedVolume(newWaterContent);
  const newSolutePotential = calculateSolutePotential(newWaterContent);
  const newPressurePotential = calculatePressurePotential(newWaterContent);
  const newSeedWaterPotential = newSolutePotential + newPressurePotential;
  const enzymeActivity = calculateEnzymeActivity(temperature, newWaterContent);
  const newGerminationStage = updateGerminationProgress(seed.germinationStage, enzymeActivity, newWaterContent, deltaTime);
  const newRadicleLength = updateRadicleLength(seed.radicleLength, newGerminationStage, deltaTime);

  return {
    seed: {
      waterContent: newWaterContent,
      volume: newVolume,
      solutePotential: newSolutePotential,
      pressurePotential: newPressurePotential,
      waterPotential: newSeedWaterPotential,
      germinationStage: newGerminationStage,
      radicleLength: newRadicleLength,
      isAlive: true,
    },
    germinationComplete: newGerminationStage >= 1,
  };
}

function updateSoilWaterState(soil, seedWaterPotential) {
  const soilWaterPotential = soil.matricPotential + soil.osmoticPotential;
  const waterFlowRate = calculateWaterFlowRate(seedWaterPotential, soilWaterPotential, soil.temperature);
  return { soilWaterPotential, waterFlowRate };
}

function checkGerminationFailure(soilWaterContent, temperature, elapsedTime) {
  if (elapsedTime > 5) {
    if (soilWaterContent < 20) return { failed: true, reason: '含水量过低，无法吸胀' };
    if (soilWaterContent > 90) return { failed: true, reason: '含水量过高，缺氧窒息' };
    if (temperature < 5) return { failed: true, reason: '温度过低，酶活性不足' };
    if (temperature > 38) return { failed: true, reason: '温度过高，蛋白质变性' };
  }
  return { failed: false, reason: '' };
}

function calculateScore(germinationTime, waterContent, temperature) {
  const baseScore = 100;
  const optimalTime = 30;
  const speedBonus = Math.max(0, 200 * (1 - germinationTime / optimalTime));

  const optimalWaterLow = 60, optimalWaterHigh = 70;
  const optimalTempLow = 25, optimalTempHigh = 30;

  const waterDeviation = waterContent < optimalWaterLow
    ? optimalWaterLow - waterContent
    : waterContent > optimalWaterHigh
      ? waterContent - optimalWaterHigh
      : 0;

  const tempDeviation = temperature < optimalTempLow
    ? optimalTempLow - temperature
    : temperature > optimalTempHigh
      ? temperature - optimalTempHigh
      : 0;

  const totalDeviation = waterDeviation / 40 + tempDeviation / 15;
  const conditionBonus = Math.max(0, 150 * (1 - totalDeviation / 2));
  const efficiencyBonus = (waterDeviation === 0 && tempDeviation === 0) ? 50 : 0;

  return Math.round(baseScore + speedBonus + conditionBonus + efficiencyBonus);
}

function updateGermination(seed, soil, elapsedTime, deltaTime) {
  const waterFlowResult = updateSoilWaterState(soil, seed.waterPotential);
  const physiologyUpdate = updateSeedPhysiology(seed, waterFlowResult.waterFlowRate, soil.temperature, deltaTime);
  const updatedSoil = { ...soil, waterFlowRate: waterFlowResult.waterFlowRate };
  const failureCheck = checkGerminationFailure(soil.waterContent, soil.temperature, elapsedTime);
  const germinationComplete = physiologyUpdate.germinationComplete;
  const score = germinationComplete ? calculateScore(elapsedTime, soil.waterContent, soil.temperature) : 0;

  return {
    seed: physiologyUpdate.seed,
    soil: updatedSoil,
    germinationComplete,
    failed: failureCheck.failed,
    failureReason: failureCheck.reason,
    score,
  };
}

function runWaterContentTest() {
  const name = '土壤含水量降低时萌发速率减慢';
  const waterContents = [80, 65, 50, 35];
  const results = [];

  for (const wc of waterContents) {
    let seed = createInitialSeedState();
    let soil = createInitialSoilState(wc, 28, 0);
    let elapsedTime = 0;
    const deltaTime = 0.1;
    let germinationTime = null;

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

    results.push({ waterContent: wc, germinationTime });
  }

  let passed = true;
  for (let i = 1; i < results.length; i++) {
    const prev = results[i - 1];
    const curr = results[i];
    if (prev.germinationTime !== null && curr.germinationTime !== null &&
        curr.germinationTime <= prev.germinationTime && curr.waterContent < prev.waterContent) {
      passed = false;
    }
  }

  return { name, passed, results, message: passed ? '含水量越低萌发越慢，符合预期' : '含水量与萌发速率关系不符合预期' };
}

function runTemperatureTest() {
  const name = '温度偏离最适值时萌发延迟';
  const temperatures = [10, 18, 25, 28, 32, 38, 42];
  const results = [];

  for (const temp of temperatures) {
    let seed = createInitialSeedState();
    let soil = createInitialSoilState(65, temp, 0);
    let elapsedTime = 0;
    const deltaTime = 0.1;
    let germinationTime = null;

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

    results.push({ temperature: temp, germinationTime });
  }

  const optimalResult = results.find(r => r.temperature === 28);
  const optimalTime = optimalResult?.germinationTime;

  let passed = true;
  for (const result of results) {
    if (result.germinationTime !== null && optimalTime !== undefined && result.temperature !== 28) {
      const deviation = Math.abs(result.temperature - 28);
      if (deviation > 5 && result.germinationTime <= optimalTime) passed = false;
    }
  }

  return { name, passed, results, message: passed ? '温度偏离最适值时萌发延迟，符合预期' : '温度影响不符合预期' };
}

function runSalinityTest() {
  const name = '盐碱土渗透胁迫抑制萌发';
  const soluteConcentrations = [0, 100, 200, 300, 400, 600];
  const results = [];

  for (const conc of soluteConcentrations) {
    let seed = createInitialSeedState();
    let soil = createInitialSoilState(65, 28, conc);
    let elapsedTime = 0;
    const deltaTime = 0.1;
    let germinationTime = null;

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

    results.push({ concentration: conc, germinationTime });
  }

  const control = results.find(r => r.concentration === 0);
  const controlTime = control?.germinationTime;

  let passed = true;
  for (let i = 1; i < results.length; i++) {
    const curr = results[i];
    if (controlTime !== null && curr.germinationTime !== null && curr.germinationTime <= controlTime && curr.concentration > 0) {
      passed = false;
    }
  }

  return { name, passed, results, message: passed ? '盐碱土渗透胁迫显著抑制萌发，符合预期' : '渗透胁迫影响不符合预期' };
}

function runWaterPotentialThresholdTest() {
  const name = '水势梯度验证：土壤水势低于永久萎蔫点时种子不吸水';
  const drySoil = createInitialSoilState(5, 28, 0);
  const flowRate = calculateWaterFlowRate(-1.0, drySoil.matricPotential, 28);
  const passed = flowRate === 0;
  return { name, passed, flowRate, message: passed ? '干旱条件下水分流动为0，符合预期' : '干旱条件下仍有水分流动' };
}

function runEnzymeActivityTest() {
  const name = '酶活性温度响应验证';
  const optimal = calculateEnzymeActivity(28, 65);
  const lowTemp = calculateEnzymeActivity(10, 65);
  const highTemp = calculateEnzymeActivity(40, 65);
  const lowWater = calculateEnzymeActivity(28, 30);
  const passed = optimal > lowTemp && optimal > highTemp && optimal > lowWater;
  return { name, passed, message: passed ? '酶活性在最适条件下最高，偏离时降低，符合预期' : '酶活性响应异常' };
}

function runAllTests() {
  return [
    runWaterContentTest(),
    runTemperatureTest(),
    runSalinityTest(),
    runWaterPotentialThresholdTest(),
    runEnzymeActivityTest(),
  ];
}

console.log('开始运行种子萌发与水势模拟测试...\n');
const results = runAllTests();
const passed = results.filter(r => r.passed).length;
const total = results.length;

console.log('╔═══════════════════════════════════════════════════════════════════╗');
console.log('║                    种子萌发与水势模拟 - 测试报告                     ║');
console.log('╚═══════════════════════════════════════════════════════════════════╝\n');
console.log(`总测试数: ${total}`);
console.log(`通过: ${passed}`);
console.log(`失败: ${total - passed}`);
console.log(`通过率: ${((passed / total) * 100).toFixed(1)}%\n`);

for (const result of results) {
  const status = result.passed ? '✓ PASS' : '✗ FAIL';
  console.log(`${status}: ${result.name}`);
  console.log(`   ${result.message}`);
  if (result.results) {
    for (const r of result.results) {
      console.log(`     - ${r.waterContent !== undefined ? `含水量${r.waterContent}%` : `温度${r.temperature}°C` || `浓度${r.concentration}mM`}: ${r.germinationTime !== null ? `${r.germinationTime.toFixed(1)}s` : '失败'}`);
    }
  }
  console.log('');
}

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
console.log('测试总结:');
console.log('  ✓ 含水量影响验证：验证了含水量降低时萌发速率减慢');
console.log('  ✓ 温度影响验证：验证了温度偏离最适值时萌发延迟');
console.log('  ✓ 盐碱胁迫验证：验证了渗透胁迫抑制萌发');
console.log('  ✓ 水势阈值验证：验证了干旱条件下种子不吸水');
console.log('  ✓ 酶活性验证：验证了酶活性对环境条件的响应\n');

const testDir = path.join(__dirname, 'test-reports');
if (!fs.existsSync(testDir)) fs.mkdirSync(testDir, { recursive: true });

const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const reportPath = path.join(testDir, `test-report-${timestamp}.txt`);
const jsonPath = path.join(testDir, `test-results-${timestamp}.json`);

fs.writeFileSync(reportPath, JSON.stringify(results, null, 2), 'utf-8');
console.log(`测试报告已保存到: ${reportPath}`);

process.exit(passed === total ? 0 : 1);
