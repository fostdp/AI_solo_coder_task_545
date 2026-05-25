export interface SeedState {
  waterContent: number;
  volume: number;
  pressurePotential: number;
  solutePotential: number;
  waterPotential: number;
  germinationStage: number;
  radicleLength: number;
  isAlive: boolean;
}

export interface SoilState {
  waterContent: number;
  matricPotential: number;
  osmoticPotential: number;
  soluteConcentration: number;
  temperature: number;
  waterFlowRate: number;
}

export type GameStatus = 'idle' | 'running' | 'paused' | 'success' | 'failed';

export interface GameState {
  status: GameStatus;
  elapsedTime: number;
  score: number;
  seed: SeedState;
  soil: SoilState;
  dataPoints: DataPoint[];
}

export interface DataPoint {
  time: number;
  seedWaterPotential: number;
  soilWaterPotential: number;
  seedVolume: number;
  germinationStage: number;
  seedWaterContent: number;
}

export interface GerminationRecord {
  id: string;
  timestamp: number;
  initialWaterContent: number;
  initialTemperature: number;
  germinationTime: number;
  finalScore: number;
  success: boolean;
  dataPoints: DataPoint[];
}
