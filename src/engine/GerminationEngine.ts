import type { SeedState, SoilState, DataPoint } from '../types/germination';
import { createInitialSeedState, updateSeedPhysiology, checkGerminationFailure } from './SeedPhysiologyModule';
import { createInitialSoilState, updateSoilWaterState } from './SoilWaterModule';
import {
  checkWaterPotentialThresholds,
  detectSignificantChange,
  calculateSamplingStatistics,
  DEFAULT_CHANGE_CONFIG,
  THRESHOLDS,
  type ThresholdCheckResult,
  type ChangeDetectionConfig,
  type ChangeDetectionResult,
  type SamplingStatistics,
} from './WaterPotentialThreshold';

export interface GerminationUpdate {
  seed: SeedState;
  soil: SoilState;
  germinationComplete: boolean;
  failed: boolean;
  failureReason: string;
  score: number;
  thresholdCheck: ThresholdCheckResult;
  samplingDecision: ChangeDetectionResult | null;
}

export function calculateScore(
  germinationTime: number,
  waterContent: number,
  temperature: number
): number {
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

export function updateGermination(
  seed: SeedState,
  soil: SoilState,
  elapsedTime: number,
  deltaTime: number,
  lastDataPoint?: DataPoint,
  samplingConfig: ChangeDetectionConfig = DEFAULT_CHANGE_CONFIG
): GerminationUpdate {
  const thresholdCheck = checkWaterPotentialThresholds(seed, soil);

  let waterFlowRate = 0;
  if (thresholdCheck.waterFlowAllowed) {
    const waterFlowResult = updateSoilWaterState(soil, seed.waterPotential);
    waterFlowRate = waterFlowResult.waterFlowRate;
  }

  const physiologyUpdate = updateSeedPhysiology(seed, waterFlowRate, soil.temperature, deltaTime);
  const updatedSoil = { ...soil, waterFlowRate };
  const failureCheck = checkGerminationFailure(soil.waterContent, soil.temperature, elapsedTime);
  const germinationComplete = physiologyUpdate.germinationComplete;
  const score = germinationComplete ? calculateScore(elapsedTime, soil.waterContent, soil.temperature) : 0;

  const samplingDecision = detectSignificantChange(
    lastDataPoint,
    physiologyUpdate.seed,
    elapsedTime,
    samplingConfig
  );

  let finalFailureReason = failureCheck.reason;
  if (!thresholdCheck.passed && thresholdCheck.errors.length > 0) {
    finalFailureReason = thresholdCheck.errors[0];
  }

  return {
    seed: physiologyUpdate.seed,
    soil: updatedSoil,
    germinationComplete,
    failed: failureCheck.failed || !thresholdCheck.passed,
    failureReason: finalFailureReason,
    score,
    thresholdCheck,
    samplingDecision,
  };
}

export function createDataPoint(time: number, seed: SeedState, soil: SoilState): DataPoint {
  return {
    time,
    seedWaterPotential: seed.waterPotential,
    soilWaterPotential: soil.matricPotential + soil.osmoticPotential,
    seedVolume: seed.volume,
    germinationStage: seed.germinationStage,
    seedWaterContent: seed.waterContent,
  };
}

export {
  createInitialSeedState,
  createInitialSoilState,
  calculateSamplingStatistics,
  DEFAULT_CHANGE_CONFIG,
  THRESHOLDS,
};
export type { ThresholdCheckResult, ChangeDetectionConfig, ChangeDetectionResult, SamplingStatistics };
