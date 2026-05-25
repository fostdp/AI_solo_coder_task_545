import type { SeedState } from '../types/germination';

const BASE_SOLUTE_POTENTIAL = -1.5;
const PRESSURE_THRESHOLD = 30;
const MAX_PRESSURE = 0.5;
const GERMINATION_WATER_THRESHOLD = 50;
const GERMINATION_ENZYME_THRESHOLD = 0.2;
const BASE_GROWTH_RATE = 0.001;
const RADICLE_GROWTH_RATE = 0.8;

export function calculateSolutePotential(waterContent: number): number {
  const dilutionFactor = waterContent / 100;
  return BASE_SOLUTE_POTENTIAL * (1 - dilutionFactor * 0.8);
}

export function calculatePressurePotential(waterContent: number): number {
  if (waterContent < PRESSURE_THRESHOLD) return 0;
  const normalized = (waterContent - PRESSURE_THRESHOLD) / (100 - PRESSURE_THRESHOLD);
  return MAX_PRESSURE * Math.pow(normalized, 2);
}

export function calculateSeedWaterPotential(seed: SeedState): number {
  return seed.solutePotential + seed.pressurePotential;
}

export function calculateSeedVolume(waterContent: number): number {
  return 1 + (waterContent - 5) / 100 * 0.5;
}

export function calculateEnzymeActivity(temperature: number, waterContent: number): number {
  const optimalTemp = 28;
  const tempRange = 15;
  const tempFactor = Math.exp(-Math.pow((temperature - optimalTemp) / tempRange, 2));
  const waterThreshold = 40;
  const waterFactor = 1 / (1 + Math.exp(-0.1 * (waterContent - waterThreshold)));
  return tempFactor * waterFactor;
}

export function updateGerminationProgress(
  currentStage: number,
  enzymeActivity: number,
  waterContent: number,
  deltaTime: number
): number {
  if (waterContent < GERMINATION_WATER_THRESHOLD || enzymeActivity < GERMINATION_ENZYME_THRESHOLD) {
    return currentStage;
  }
  const growthRate = BASE_GROWTH_RATE * enzymeActivity;
  return Math.min(1, currentStage + growthRate * deltaTime);
}

export function updateRadicleLength(
  currentLength: number,
  germinationStage: number,
  deltaTime: number
): number {
  if (germinationStage >= 1) {
    return currentLength + RADICLE_GROWTH_RATE * deltaTime;
  }
  if (germinationStage > 0.5) {
    const growthRate = 2 * (germinationStage - 0.5);
    return currentLength + growthRate * deltaTime;
  }
  return currentLength;
}

export interface PhysiologyUpdate {
  seed: SeedState;
  germinationComplete: boolean;
}

export function updateSeedPhysiology(
  seed: SeedState,
  waterFlowRate: number,
  temperature: number,
  deltaTime: number
): PhysiologyUpdate {
  if (seed.germinationStage >= 1) {
    const newRadicleLength = updateRadicleLength(seed.radicleLength, 1, deltaTime);
    return {
      seed: { ...seed, radicleLength: newRadicleLength },
      germinationComplete: true,
    };
  }

  const newWaterContent = Math.min(95, seed.waterContent + waterFlowRate * deltaTime);
  const newVolume = calculateSeedVolume(newWaterContent);
  const newSolutePotential = calculateSolutePotential(newWaterContent);
  const newPressurePotential = calculatePressurePotential(newWaterContent);
  const newSeedWaterPotential = newSolutePotential + newPressurePotential;
  const enzymeActivity = calculateEnzymeActivity(temperature, newWaterContent);
  const newGerminationStage = updateGerminationProgress(seed.germinationStage, enzymeActivity, newWaterContent, deltaTime);
  const newRadicleLength = updateRadicleLength(seed.radicleLength, newGerminationStage, deltaTime);

  const updatedSeed: SeedState = {
    waterContent: newWaterContent,
    volume: newVolume,
    solutePotential: newSolutePotential,
    pressurePotential: newPressurePotential,
    waterPotential: newSeedWaterPotential,
    germinationStage: newGerminationStage,
    radicleLength: newRadicleLength,
    isAlive: true,
  };

  return {
    seed: updatedSeed,
    germinationComplete: newGerminationStage >= 1,
  };
}

export function createInitialSeedState(): SeedState {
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

export function checkGerminationFailure(
  soilWaterContent: number,
  temperature: number,
  elapsedTime: number
): { failed: boolean; reason: string } {
  if (elapsedTime > 5) {
    if (soilWaterContent < 20) return { failed: true, reason: '含水量过低，无法吸胀' };
    if (soilWaterContent > 90) return { failed: true, reason: '含水量过高，缺氧窒息' };
    if (temperature < 5) return { failed: true, reason: '温度过低，酶活性不足' };
    if (temperature > 38) return { failed: true, reason: '温度过高，蛋白质变性' };
  }
  return { failed: false, reason: '' };
}
