import { create } from 'zustand';
import {
  createInitialSeedState,
  createInitialSoilState,
  updateGermination,
  createDataPoint,
  calculateSamplingStatistics,
  DEFAULT_CHANGE_CONFIG,
  type ThresholdCheckResult,
  type ChangeDetectionConfig,
  type SamplingStatistics,
} from '../engine/GerminationEngine';
import { calculateMatricPotential, calculateOsmoticPotential } from '../engine/SoilWaterModule';
import type { GameState, GameStatus } from '../types/germination';

interface SamplingMetadata {
  samplesByReason: Record<string, number>;
  lastSampleReason: string;
  adaptiveInterval: number;
}

interface GameStore extends GameState {
  setSoilWaterContent: (value: number) => void;
  setTemperature: (value: number) => void;
  setSoluteConcentration: (value: number) => void;
  setStatus: (status: GameStatus) => void;
  startSimulation: () => void;
  pauseSimulation: () => void;
  resetSimulation: () => void;
  updateState: (deltaTime: number) => void;
  initialWaterContent: number;
  initialTemperature: number;
  initialSoluteConcentration: number;
  lastThresholdCheck: ThresholdCheckResult | null;
  samplingMetadata: SamplingMetadata;
  samplingConfig: ChangeDetectionConfig;
  getSamplingStats: () => SamplingStatistics;
  setSamplingConfig: (config: Partial<ChangeDetectionConfig>) => void;
}

const initialSeed = createInitialSeedState();
const initialSoil = createInitialSoilState();

export const useGameStore = create<GameStore>((set, get) => ({
  status: 'idle',
  elapsedTime: 0,
  score: 0,
  seed: initialSeed,
  soil: initialSoil,
  dataPoints: [],
  initialWaterContent: 65,
  initialTemperature: 28,
  initialSoluteConcentration: 0,
  lastThresholdCheck: null,
  samplingMetadata: {
    samplesByReason: {},
    lastSampleReason: '',
    adaptiveInterval: DEFAULT_CHANGE_CONFIG.minInterval,
  },
  samplingConfig: { ...DEFAULT_CHANGE_CONFIG },

  getSamplingStats: () => {
    const { dataPoints, elapsedTime } = get();
    return calculateSamplingStatistics(dataPoints, elapsedTime);
  },

  setSamplingConfig: (config) => {
    set((state) => ({
      samplingConfig: { ...state.samplingConfig, ...config },
    }));
  },

  setSoilWaterContent: (value: number) => {
    const { status } = get();
    if (status === 'idle') {
      set((state) => ({
        soil: {
          ...state.soil,
          waterContent: value,
          matricPotential: calculateMatricPotential(value),
        },
        initialWaterContent: value,
      }));
    }
  },

  setTemperature: (value: number) => {
    const { status } = get();
    if (status === 'idle') {
      set((state) => ({
        soil: {
          ...state.soil,
          temperature: value,
        },
        initialTemperature: value,
      }));
    }
  },

  setSoluteConcentration: (value: number) => {
    const { status } = get();
    if (status === 'idle') {
      set((state) => ({
        soil: {
          ...state.soil,
          soluteConcentration: value,
          osmoticPotential: calculateOsmoticPotential(value),
        },
        initialSoluteConcentration: value,
      }));
    }
  },

  setStatus: (status: GameStatus) => set({ status }),

  startSimulation: () => {
    const { status, soil } = get();
    if (status === 'idle' || status === 'paused') {
      set({
        status: 'running',
        initialWaterContent: soil.waterContent,
        initialTemperature: soil.temperature,
      });
    }
  },

  pauseSimulation: () => {
    const { status } = get();
    if (status === 'running') {
      set({ status: 'paused' });
    }
  },

  resetSimulation: () => {
    const { initialWaterContent, initialTemperature, initialSoluteConcentration } = get();
    set({
      status: 'idle',
      elapsedTime: 0,
      score: 0,
      seed: createInitialSeedState(),
      soil: createInitialSoilState(initialWaterContent, initialTemperature, initialSoluteConcentration),
      dataPoints: [],
      lastThresholdCheck: null,
      samplingMetadata: {
        samplesByReason: {},
        lastSampleReason: '',
        adaptiveInterval: DEFAULT_CHANGE_CONFIG.minInterval,
      },
    });
  },

  updateState: (deltaTime: number) => {
    const { status, seed, soil, elapsedTime, dataPoints, samplingConfig } = get();
    if (status !== 'running') return;

    const newElapsedTime = elapsedTime + deltaTime;
    const lastPoint = dataPoints.length > 0 ? dataPoints[dataPoints.length - 1] : undefined;
    
    const result = updateGermination(seed, soil, newElapsedTime, deltaTime, lastPoint, samplingConfig);

    let newDataPoints = dataPoints;
    let newSamplingMetadata = get().samplingMetadata;

    if (result.samplingDecision?.shouldSample) {
      newDataPoints = [...dataPoints, createDataPoint(newElapsedTime, result.seed, result.soil)];
      
      const reason = result.samplingDecision.reason;
      const updatedSamplesByReason = { ...newSamplingMetadata.samplesByReason };
      updatedSamplesByReason[reason] = (updatedSamplesByReason[reason] || 0) + 1;
      
      newSamplingMetadata = {
        samplesByReason: updatedSamplesByReason,
        lastSampleReason: reason,
        adaptiveInterval: result.samplingDecision.adaptiveInterval,
      };
    }

    if (result.germinationComplete) {
      set({
        status: 'success',
        elapsedTime: newElapsedTime,
        seed: result.seed,
        soil: result.soil,
        score: result.score,
        dataPoints: newDataPoints,
        lastThresholdCheck: result.thresholdCheck,
        samplingMetadata: newSamplingMetadata,
      });
      return;
    }

    if (result.failed) {
      set({
        status: 'failed',
        elapsedTime: newElapsedTime,
        seed: { ...result.seed, isAlive: false },
        soil: result.soil,
        dataPoints: newDataPoints,
        lastThresholdCheck: result.thresholdCheck,
        samplingMetadata: newSamplingMetadata,
      });
      return;
    }

    set({
      elapsedTime: newElapsedTime,
      seed: result.seed,
      soil: result.soil,
      dataPoints: newDataPoints,
      lastThresholdCheck: result.thresholdCheck,
      samplingMetadata: newSamplingMetadata,
    });
  },
}));
