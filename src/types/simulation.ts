export type RobotId = 'ur3' | 'cr10' | 'delta';

export type GripperId =
  | 'micro-vacuum'
  | 'parallel-jaw'
  | 'servo-finger'
  | 'dual-vacuum'
  | 'magnetic';

export type TerminalId = 'ring-m3' | 'spade-62' | 'ferrule-pin';

export type TerminalMaterial = 'copper-brass' | 'nickel-steel';

export type LineMode = 'sequential' | 'parallel-conveyor';

export type SafetyMode = 'collaborative' | 'fenced-highspeed';

export type ViewMode = 'single' | 'compare' | 'matrix';

export interface RobotSpec {
  id: RobotId;
  name: string;
  shortName: string;
  manufacturer: string;
  category: string;
  axes: number;
  payloadKg: number;
  reachMm: number;
  repeatabilityMm: number;
  maxTcpCollaborativeMmS: number;
  maxTcpHighSpeedMmS: number;
  maxAccelG: number;
  footprintMm: number;
  requiresSafetyFence: boolean;
  supportsCollaborative: boolean;
  needsLinearRailFor3Presses: boolean;
  railShiftPenaltyMs: number;
  powerWattsAvg: number;
  estimatedCostUsd: number;
  accentColor: string;
  summaryId: string;
  pros: string[];
  cons: string[];
}

export interface GripperSpec {
  id: GripperId;
  name: string;
  shortName: string;
  principle: string;
  actuationMs: number;
  releaseMs: number;
  massKg: number;
  batchCapacity: 1 | 2;
  oilTolerance: number; // 0-1
  holeTolerance: number; // 0-1 (for ring terminals with holes)
  softCopperSafe: boolean;
  requiresFerrous: boolean;
  dieClearanceMm: number;
  estimatedCostUsd: number;
  description: string;
  pros: string[];
  cons: string[];
}

export interface TerminalSpec {
  id: TerminalId;
  name: string;
  dimensionsMm: string;
  lengthMm: number;
  widthMm: number;
  massGrams: number;
  hasCenterHole: boolean;
  flatContactAreaRatio: number; // 0-1
  crushSensitivity: number; // 0-1
  description: string;
}

export interface SimConfig {
  robotId: RobotId;
  gripperId: GripperId;
  terminalId: TerminalId;
  material: TerminalMaterial;
  lineMode: LineMode;
  safetyMode: SafetyMode;
  pressSpm: number; // Strokes Per Minute (20 - 90)
  simSpeed: number; // 0.5, 1, 2, 4
  running: boolean;
}

export interface EngineeringAlert {
  level: 'info' | 'warning' | 'error' | 'success';
  title: string;
  detail: string;
}

export interface CycleBreakdown {
  travelMs: number;
  actuationMs: number;
  pressSyncWaitMs: number;
  railShiftMs: number;
  totalCycleMs: number;
  partsPerCycle: number;
  effectivePpm: number;
  dropRiskPercent: number;
  effectiveTcpMmS: number;
  payloadUtilizationPct: number;
  pressUtilizationPct: number;
  energyWhPer1kParts: number;
  alerts: EngineeringAlert[];
}

export interface PressStationState {
  id: number;
  name: string;
  operation: string;
  tonnage: number;
  ramPhase: number; // 0..1 (0 = TDC open, 0.5 = BDC stamped)
  hasFinishedPart: boolean;
  partsWaitingCount: number;
  totalStamped: number;
  xWorld: number; // mm relative to line center
  yWorld: number; // mm
}

export interface TransferredPart {
  id: number;
  x: number;
  y: number;
  z: number;
  status: 'ok' | 'dropped' | 'deformed';
  terminalId: TerminalId;
  material: TerminalMaterial;
}

export type RobotPhase =
  | 'IDLE_WAIT'
  | 'MOVE_TO_PICK'
  | 'DESCEND_PICK'
  | 'GRIP_ACTUATE'
  | 'ASCEND_PICK'
  | 'MOVE_TO_PLACE'
  | 'DESCEND_PLACE'
  | 'RELEASE_ACTUATE'
  | 'ASCEND_PLACE';

export interface LiveSimState {
  simTimeSec: number;
  totalGoodParts: number;
  totalDroppedParts: number;
  totalDeformedParts: number;
  presses: PressStationState[];
  robotX: number; // world mm
  robotY: number; // world mm
  robotZ: number; // world mm (0 = floor, 82 = passline pick, 205 = safe travel)
  moveStartX: number;
  moveStartY: number;
  railOffsetX: number; // mm (only non-zero when Cobot UR3 needs 7th-axis rail)
  phase: RobotPhase;
  phaseProgress: number; // 0..1
  activeSourceStation: number; // 0, 1, 2
  activeTargetStation: number; // 1, 2, 3 (3 = output conveyor/tray)
  holdingCount: number;
  holdingFailedDrop: boolean;
  gripperClosed: boolean;
  vacuumActive: boolean;
  outputParts: TransferredPart[];
  recentCycleTimesMs: number[];
  lastCycleDurationMs: number;
  currentCycleElapsedMs: number;
}
