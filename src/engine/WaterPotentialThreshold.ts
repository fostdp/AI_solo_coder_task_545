import type { SeedState, SoilState } from '../types/germination';

export const THRESHOLDS = {
  PERMANENT_WILTING_POINT: -1.5,
  FIELD_CAPACITY: -0.033,
  SATURATION: 0,
  MIN_SEED_POTENTIAL: -2.0,
  MAX_SEED_POTENTIAL: 0.5,
  CRITICAL_GERMINATION_WATER: 50,
  MIN_WATER_CONTENT: 5,
  MAX_WATER_CONTENT: 95,
} as const;

export interface ThresholdCheckResult {
  passed: boolean;
  warnings: string[];
  errors: string[];
  waterFlowAllowed: boolean;
  severity: 'safe' | 'warning' | 'critical';
}

export interface WaterPotentialState {
  soilTotalPotential: number;
  seedTotalPotential: number;
  potentialGradient: number;
  gradientDirection: 'into_seed' | 'out_of_seed' | 'equilibrium';
}

export function calculateWaterPotentialState(
  seed: SeedState,
  soil: SoilState
): WaterPotentialState {
  const soilTotalPotential = soil.matricPotential + soil.osmoticPotential;
  const seedTotalPotential = seed.waterPotential;
  const potentialGradient = soilTotalPotential - seedTotalPotential;
  
  let gradientDirection: 'into_seed' | 'out_of_seed' | 'equilibrium' = 'equilibrium';
  if (potentialGradient > 0.001) {
    gradientDirection = 'into_seed';
  } else if (potentialGradient < -0.001) {
    gradientDirection = 'out_of_seed';
  }

  return {
    soilTotalPotential,
    seedTotalPotential,
    potentialGradient,
    gradientDirection,
  };
}

export function checkWaterPotentialThresholds(
  seed: SeedState,
  soil: SoilState
): ThresholdCheckResult {
  const warnings: string[] = [];
  const errors: string[] = [];
  const state = calculateWaterPotentialState(seed, soil);

  if (state.soilTotalPotential < THRESHOLDS.PERMANENT_WILTING_POINT) {
    errors.push(`土壤水势(${state.soilTotalPotential.toFixed(3)}MPa)低于永久萎蔫点，水分无法被吸收`);
  }

  if (state.gradientDirection === 'out_of_seed') {
    warnings.push(`水势梯度反向，种子可能失水`);
  }

  if (state.gradientDirection === 'equilibrium') {
    warnings.push(`水势达到平衡，无净水分流动`);
  }

  if (Math.abs(state.potentialGradient) < 0.01 && state.gradientDirection === 'into_seed') {
    warnings.push(`水势梯度较小，水分吸收速率缓慢`);
  }

  if (seed.waterPotential < THRESHOLDS.MIN_SEED_POTENTIAL) {
    errors.push(`种子水势(${seed.waterPotential.toFixed(3)}MPa)过低，生理损伤风险`);
  }

  if (seed.waterPotential > THRESHOLDS.MAX_SEED_POTENTIAL) {
    warnings.push(`种子水势接近饱和，吸水能力下降`);
  }

  if (seed.waterContent < THRESHOLDS.CRITICAL_GERMINATION_WATER && seed.waterContent > THRESHOLDS.MIN_WATER_CONTENT) {
    warnings.push(`种子含水量(${seed.waterContent.toFixed(1)}%)低于萌发临界值`);
  }

  if (soil.waterContent < 20) {
    errors.push(`土壤含水量(${soil.waterContent}%)过低，干旱胁迫严重`);
  }

  if (soil.waterContent > 90) {
    errors.push(`土壤含水量(${soil.waterContent}%)过高，缺氧胁迫风险`);
  }

  const passed = errors.length === 0;
  const waterFlowAllowed = state.soilTotalPotential >= THRESHOLDS.PERMANENT_WILTING_POINT && 
                           state.gradientDirection === 'into_seed';

  let severity: 'safe' | 'warning' | 'critical' = 'safe';
  if (errors.length > 0) {
    severity = 'critical';
  } else if (warnings.length > 0) {
    severity = 'warning';
  }

  return {
    passed,
    warnings,
    errors,
    waterFlowAllowed,
    severity,
  };
}

export interface ChangeDetectionConfig {
  waterPotential: number;
  seedVolume: number;
  germinationStage: number;
  waterContent: number;
  minInterval: number;
  maxInterval: number;
  forceSampleOnStageChange: boolean;
}

export const DEFAULT_CHANGE_CONFIG: ChangeDetectionConfig = {
  waterPotential: 0.01,
  seedVolume: 0.001,
  germinationStage: 0.005,
  waterContent: 0.1,
  minInterval: 0.1,
  maxInterval: 30,
  forceSampleOnStageChange: true,
};

export interface ChangeDetectionResult {
  shouldSample: boolean;
  changes: {
    waterPotential: boolean;
    seedVolume: boolean;
    germinationStage: boolean;
    waterContent: boolean;
  };
  reason: string;
  adaptiveInterval: number;
}

export function detectSignificantChange(
  prevPoint: { time: number; seedWaterPotential: number; seedVolume: number; germinationStage: number; seedWaterContent: number } | undefined,
  newSeed: SeedState,
  currentTime: number,
  config: ChangeDetectionConfig = DEFAULT_CHANGE_CONFIG
): ChangeDetectionResult {
  if (!prevPoint) {
    return {
      shouldSample: true,
      changes: { waterPotential: true, seedVolume: true, germinationStage: true, waterContent: true },
      reason: 'initial_sample',
      adaptiveInterval: config.minInterval,
    };
  }

  const timeSinceLastSample = currentTime - prevPoint.time;

  if (timeSinceLastSample >= config.maxInterval) {
    return {
      shouldSample: true,
      changes: { waterPotential: false, seedVolume: false, germinationStage: false, waterContent: false },
      reason: 'max_interval_reached',
      adaptiveInterval: config.minInterval,
    };
  }

  if (timeSinceLastSample < config.minInterval) {
    return {
      shouldSample: false,
      changes: { waterPotential: false, seedVolume: false, germinationStage: false, waterContent: false },
      reason: 'min_interval_not_reached',
      adaptiveInterval: config.minInterval,
    };
  }

  const waterPotentialChanged = Math.abs(newSeed.waterPotential - prevPoint.seedWaterPotential) > config.waterPotential;
  const seedVolumeChanged = Math.abs(newSeed.volume - prevPoint.seedVolume) > config.seedVolume;
  const germinationStageChanged = Math.abs(newSeed.germinationStage - prevPoint.germinationStage) > config.germinationStage;
  const waterContentChanged = Math.abs(newSeed.waterContent - prevPoint.seedWaterContent) > config.waterContent;

  if (config.forceSampleOnStageChange && germinationStageChanged) {
    return {
      shouldSample: true,
      changes: { waterPotential: waterPotentialChanged, seedVolume: seedVolumeChanged, germinationStage: true, waterContent: waterContentChanged },
      reason: 'germination_stage_crossed_threshold',
      adaptiveInterval: config.minInterval,
    };
  }

  const shouldSample = waterPotentialChanged || seedVolumeChanged || germinationStageChanged || waterContentChanged;

  let adaptiveInterval = config.minInterval;
  if (!shouldSample) {
    const stabilityFactor = Math.min(5, Math.floor(timeSinceLastSample / 5) + 1);
    adaptiveInterval = Math.min(config.maxInterval, config.minInterval * stabilityFactor);
  }

  const reasons: string[] = [];
  if (waterPotentialChanged) reasons.push('water_potential');
  if (seedVolumeChanged) reasons.push('seed_volume');
  if (germinationStageChanged) reasons.push('germination_stage');
  if (waterContentChanged) reasons.push('water_content');

  return {
    shouldSample,
    changes: { waterPotential: waterPotentialChanged, seedVolume: seedVolumeChanged, germinationStage: germinationStageChanged, waterContent: waterContentChanged },
    reason: shouldSample ? reasons.join(',') : 'no_significant_change',
    adaptiveInterval,
  };
}

export interface SamplingStatistics {
  totalSamples: number;
  samplesByReason: Record<string, number>;
  averageInterval: number;
  dataReductionRatio: number;
  totalSimulatedTime: number;
}

export function calculateSamplingStatistics(
  dataPoints: Array<{ time: number }>,
  totalSimulatedTime: number,
  theoreticalMaxSamples: number = totalSimulatedTime / 0.016
): SamplingStatistics {
  const samplesByReason: Record<string, number> = {};
  
  let totalInterval = 0;
  for (let i = 1; i < dataPoints.length; i++) {
    totalInterval += dataPoints[i].time - dataPoints[i - 1].time;
  }

  return {
    totalSamples: dataPoints.length,
    samplesByReason,
    averageInterval: dataPoints.length > 1 ? totalInterval / (dataPoints.length - 1) : 0,
    dataReductionRatio: dataPoints.length > 0 ? theoreticalMaxSamples / dataPoints.length : 1,
    totalSimulatedTime,
  };
}
