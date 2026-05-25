import type { SoilState } from '../types/germination';

export const PERMANENT_WILTING_POINT = -1.5;
const VAN_T_HOFF = 0.0025;

export interface WaterFlowResult {
  soilWaterPotential: number;
  waterFlowRate: number;
  effectiveWaterContent: number;
}

export function calculateMatricPotential(waterContent: number): number {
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

export function calculateOsmoticPotential(soluteConcentration: number = 0): number {
  return -VAN_T_HOFF * soluteConcentration;
}

export function calculateTotalSoilWaterPotential(soil: SoilState): number {
  return soil.matricPotential + soil.osmoticPotential;
}

export function calculateHydraulicConductivity(temperature: number, referenceTemp: number = 25): number {
  const Q10 = 1.8;
  return Math.pow(Q10, (temperature - referenceTemp) / 10);
}

export function calculateWaterFlowRate(
  seedWaterPotential: number,
  soilWaterPotential: number,
  temperature: number
): number {
  if (soilWaterPotential < PERMANENT_WILTING_POINT) {
    return 0;
  }
  const potentialGradient = soilWaterPotential - seedWaterPotential;
  if (potentialGradient <= 0) {
    return 0;
  }
  const conductivity = calculateHydraulicConductivity(temperature);
  const baseConductivity = 0.05;
  const flowRate = baseConductivity * potentialGradient * conductivity;
  return Math.max(0, Math.min(0.5, flowRate));
}

export function updateSoilWaterState(
  soil: SoilState,
  seedWaterPotential: number
): WaterFlowResult {
  const soilWaterPotential = calculateTotalSoilWaterPotential(soil);
  const waterFlowRate = calculateWaterFlowRate(seedWaterPotential, soilWaterPotential, soil.temperature);
  const effectiveWaterContent = soilWaterPotential >= PERMANENT_WILTING_POINT ? soil.waterContent : 0;
  return { soilWaterPotential, waterFlowRate, effectiveWaterContent };
}

export function createInitialSoilState(
  waterContent: number = 65,
  temperature: number = 28,
  soluteConcentration: number = 0
): SoilState {
  const matricPotential = calculateMatricPotential(waterContent);
  const osmoticPotential = calculateOsmoticPotential(soluteConcentration);
  return { waterContent, temperature, soluteConcentration, matricPotential, osmoticPotential, waterFlowRate: 0 };
}
