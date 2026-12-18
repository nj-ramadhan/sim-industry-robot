import {
  computeCycleBreakdown,
  GRIPPERS,
  OUTPUT_TRAY_POS,
  PRESS_STATIONS_META,
  ROBOTS,
  TERMINALS,
} from '../data/engineeringData';
import {
  LiveSimState,
  PressStationState,
  RobotPhase,
  SimConfig,
  TransferredPart,
} from '../types/simulation';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

// Deterministic hash for repeatable drop/deform events per part index
function pseudoRandom01(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function createInitialSimState(config: SimConfig): LiveSimState {
  const presses: PressStationState[] = PRESS_STATIONS_META.map((m, idx) => ({
    id: m.id,
    name: m.name,
    operation: m.operation,
    tonnage: m.tonnage,
    ramPhase: (idx * 0.33) % 1,
    hasFinishedPart: true,
    partsWaitingCount: config.lineMode === 'parallel-conveyor' ? 1 : idx === 0 ? 1 : 0,
    totalStamped: 1,
    xWorld: m.xWorld,
    yWorld: m.yWorld,
  }));

  // Seed press 2 & 3 in sequential mode so transfer starts smoothly immediately
  if (config.lineMode === 'sequential') {
    presses[1].hasFinishedPart = true;
    presses[1].partsWaitingCount = 1;
    presses[2].hasFinishedPart = true;
    presses[2].partsWaitingCount = 1;
  }

  return {
    simTimeSec: 0,
    totalGoodParts: 0,
    totalDroppedParts: 0,
    totalDeformedParts: 0,
    presses,
    robotX: 0,
    robotY: 35,
    robotZ: 205,
    moveStartX: 0,
    moveStartY: 35,
    railOffsetX: 0,
    phase: 'IDLE_WAIT',
    phaseProgress: 0,
    activeSourceStation: 2,
    activeTargetStation: 3,
    holdingCount: 0,
    holdingFailedDrop: false,
    gripperClosed: false,
    vacuumActive: false,
    outputParts: [],
    recentCycleTimesMs: [],
    lastCycleDurationMs: 0,
    currentCycleElapsedMs: 0,
  };
}

function getStationTargetCoords(
  stationIdx: number
): { x: number; y: number; zPick: number } {
  if (stationIdx >= 0 && stationIdx < 3) {
    const p = PRESS_STATIONS_META[stationIdx];
    // Front transfer shuttle apron sits cleanly in front of press crown & ram
    return { x: p.xWorld, y: p.yWorld + 58, zPick: 82 };
  }
  return { x: OUTPUT_TRAY_POS.xWorld, y: OUTPUT_TRAY_POS.yWorld, zPick: 82 };
}

/**
 * Computes collision-free horizontal path arcing through front clearance corridor
 * (y = +35 mm) whenever moving laterally between press stations.
 */
function interpolateSafeXY(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  s: number
): { x: number; y: number } {
  const x = lerp(x0, x1, s);
  const lateralSpan = Math.abs(x1 - x0);
  const corridorPush = lateralSpan > 60 ? Math.sin(s * Math.PI) * 95 : 0;
  const y = lerp(y0, y1, s) + corridorPush;
  return { x, y };
}

function pickNextTransferJob(
  state: LiveSimState,
  config: SimConfig
): { source: number; target: number } | null {
  if (config.lineMode === 'sequential') {
    // Prioritize downstream stations first so line clears smoothly: 2->3, 1->2, 0->1
    if (state.presses[2].hasFinishedPart && state.presses[2].partsWaitingCount > 0) {
      return { source: 2, target: 3 };
    }
    if (
      state.presses[1].hasFinishedPart &&
      state.presses[1].partsWaitingCount > 0 &&
      state.presses[2].partsWaitingCount === 0
    ) {
      return { source: 1, target: 2 };
    }
    if (
      state.presses[0].hasFinishedPart &&
      state.presses[0].partsWaitingCount > 0 &&
      state.presses[1].partsWaitingCount === 0
    ) {
      return { source: 0, target: 1 };
    }
    return null;
  }

  // Parallel conveyor: pick from whichever press has the most waiting parts
  let bestIdx = -1;
  let maxWaiting = 0;
  for (let i = 0; i < 3; i++) {
    if (state.presses[i].partsWaitingCount > maxWaiting) {
      maxWaiting = state.presses[i].partsWaitingCount;
      bestIdx = i;
    }
  }
  if (bestIdx !== -1) {
    return { source: bestIdx, target: 3 };
  }
  return null;
}

export function stepSimulation(
  prev: LiveSimState,
  config: SimConfig,
  rawDtSec: number
): LiveSimState {
  if (!config.running) return prev;

  const dtSec = clamp(rawDtSec, 0.001, 0.05) * config.simSpeed;
  const breakdown = computeCycleBreakdown(config);
  const robot = ROBOTS[config.robotId];
  const gripper = GRIPPERS[config.gripperId];
  const terminal = TERMINALS[config.terminalId];

  const presses = prev.presses.map((p) => ({ ...p }));
  const pressFreqHz = config.pressSpm / 60;

  // 1. Advance Press Rams
  for (let i = 0; i < presses.length; i++) {
    const p = presses[i];
    const oldPhase = p.ramPhase;
    const canRunPress =
      config.lineMode === 'parallel-conveyor'
        ? p.partsWaitingCount < 4
        : i === 0
        ? p.partsWaitingCount === 0
        : p.partsWaitingCount > 0 && !p.hasFinishedPart;

    if (canRunPress) {
      p.ramPhase = (oldPhase + dtSec * pressFreqHz) % 1;
      // Completed a stamp when crossing 0.65 (ram clears die upward)
      if (oldPhase < 0.65 && p.ramPhase >= 0.65) {
        if (config.lineMode === 'parallel-conveyor') {
          p.partsWaitingCount = Math.min(4, p.partsWaitingCount + 1);
          p.hasFinishedPart = true;
          p.totalStamped += 1;
        } else {
          if (i === 0) {
            p.partsWaitingCount = 1;
            p.hasFinishedPart = true;
            p.totalStamped += 1;
          } else {
            p.hasFinishedPart = true;
            p.totalStamped += 1;
          }
        }
      }
    } else {
      // Park smoothly near TDC (0)
      if (p.ramPhase > 0.02) {
        p.ramPhase = (p.ramPhase + dtSec * pressFreqHz) % 1;
        if (p.ramPhase < 0.06) p.ramPhase = 0;
      }
    }
  }

  let simTimeSec = prev.simTimeSec + dtSec;
  let robotX = prev.robotX;
  let robotY = prev.robotY;
  let robotZ = prev.robotZ;
  let moveStartX = prev.moveStartX;
  let moveStartY = prev.moveStartY;
  let railOffsetX = prev.railOffsetX;
  let phase: RobotPhase = prev.phase;
  let phaseProgress = prev.phaseProgress;
  let activeSourceStation = prev.activeSourceStation;
  let activeTargetStation = prev.activeTargetStation;
  let holdingCount = prev.holdingCount;
  let holdingFailedDrop = prev.holdingFailedDrop;
  let gripperClosed = prev.gripperClosed;
  let vacuumActive = prev.vacuumActive;
  let totalGoodParts = prev.totalGoodParts;
  let totalDroppedParts = prev.totalDroppedParts;
  let totalDeformedParts = prev.totalDeformedParts;
  const outputParts: TransferredPart[] = [...prev.outputParts];
  const recentCycleTimesMs = [...prev.recentCycleTimesMs];
  let lastCycleDurationMs = prev.lastCycleDurationMs;
  let currentCycleElapsedMs = prev.currentCycleElapsedMs;

  const safeTravelZ = 205;
  const magneticBlocked =
    gripper.requiresFerrous && config.material === 'copper-brass';

  // Phase duration calculator in seconds
  const travelOneWaySec = Math.max(0.08, (breakdown.travelMs / 2 + breakdown.railShiftMs / 2) / 1000);
  const descendAscendSec = clamp(0.11 / Math.sqrt(robot.maxAccelG), 0.04, 0.14);
  const gripActuateSec = Math.max(0.02, gripper.actuationMs / 1000);
  const releaseActuateSec = Math.max(0.02, gripper.releaseMs / 1000);

  if (phase !== 'IDLE_WAIT') {
    currentCycleElapsedMs += dtSec * 1000;
  }

  // Desired rail X for Cobot UR3 when moving to a station
  const computeDesiredRailX = (targetWorldX: number): number => {
    if (!robot.needsLinearRailFor3Presses) return 0;
    return clamp(targetWorldX * 0.88, -380, 380);
  };

  // 2. Robot State Machine
  if (phase === 'IDLE_WAIT') {
    robotZ = lerp(robotZ, safeTravelZ, clamp(dtSec * 12, 0, 1));
    gripperClosed = false;
    vacuumActive = false;

    const job = pickNextTransferJob(
      { ...prev, presses },
      config
    );
    if (job) {
      activeSourceStation = job.source;
      activeTargetStation = job.target;
      moveStartX = robotX;
      moveStartY = robotY;
      phase = 'MOVE_TO_PICK';
      phaseProgress = 0;
      currentCycleElapsedMs = 0;
    }
  } else {
    const srcCoords = getStationTargetCoords(activeSourceStation);
    const dstCoords = getStationTargetCoords(activeTargetStation);

    if (phase === 'MOVE_TO_PICK') {
      phaseProgress += dtSec / travelOneWaySec;
      const s = smoothstep(phaseProgress);
      const pos = interpolateSafeXY(moveStartX, moveStartY, srcCoords.x, srcCoords.y, s);
      robotX = pos.x;
      robotY = pos.y;
      robotZ = safeTravelZ;
      railOffsetX = lerp(
        prev.railOffsetX,
        computeDesiredRailX(srcCoords.x),
        clamp(dtSec * 8, 0, 1)
      );

      if (phaseProgress >= 1) {
        robotX = srcCoords.x;
        robotY = srcCoords.y;
        railOffsetX = computeDesiredRailX(srcCoords.x);
        // Wait if press ram is currently down inside die!
        const srcPress = presses[activeSourceStation];
        if (srcPress.ramPhase > 0.18 && srcPress.ramPhase < 0.72) {
          phaseProgress = 1;
        } else {
          phase = 'DESCEND_PICK';
          phaseProgress = 0;
        }
      }
    } else if (phase === 'DESCEND_PICK') {
      phaseProgress += dtSec / descendAscendSec;
      robotX = srcCoords.x;
      robotY = srcCoords.y;
      robotZ = lerp(safeTravelZ, srcCoords.zPick, smoothstep(phaseProgress));
      if (phaseProgress >= 1) {
        robotZ = srcCoords.zPick;
        phase = 'GRIP_ACTUATE';
        phaseProgress = 0;
      }
    } else if (phase === 'GRIP_ACTUATE') {
      phaseProgress += dtSec / gripActuateSec;
      gripperClosed = true;
      vacuumActive = config.gripperId.includes('vacuum') || config.gripperId === 'magnetic';
      if (phaseProgress >= 1) {
        const srcPress = presses[activeSourceStation];
        const available = srcPress.partsWaitingCount;
        if (magneticBlocked || available <= 0) {
          holdingCount = 0;
          holdingFailedDrop = magneticBlocked;
          if (magneticBlocked && available > 0) {
            totalDroppedParts += 1;
          }
        } else {
          const takeCount =
            config.gripperId === 'dual-vacuum' && config.lineMode === 'parallel-conveyor'
              ? Math.min(2, available)
              : 1;
          srcPress.partsWaitingCount -= takeCount;
          if (srcPress.partsWaitingCount === 0) {
            srcPress.hasFinishedPart = false;
          }
          holdingCount = takeCount;

          // Evaluate drop probability based on breakdown dropRiskPercent
          const partIndex = totalGoodParts + totalDroppedParts + totalDeformedParts + 1;
          const roll = pseudoRandom01(partIndex + config.robotId.length * 7) * 100;
          holdingFailedDrop = roll < breakdown.dropRiskPercent;
        }
        phase = 'ASCEND_PICK';
        phaseProgress = 0;
      }
    } else if (phase === 'ASCEND_PICK') {
      phaseProgress += dtSec / descendAscendSec;
      robotZ = lerp(srcCoords.zPick, safeTravelZ, smoothstep(phaseProgress));
      if (phaseProgress >= 1) {
        robotZ = safeTravelZ;
        if (holdingCount === 0 && magneticBlocked) {
          // Failed magnetic pick -> return to idle
          lastCycleDurationMs = Math.round(currentCycleElapsedMs);
          phase = 'IDLE_WAIT';
          phaseProgress = 0;
        } else {
          phase = 'MOVE_TO_PLACE';
          phaseProgress = 0;
        }
      }
    } else if (phase === 'MOVE_TO_PLACE') {
      phaseProgress += dtSec / travelOneWaySec;
      const s = smoothstep(phaseProgress);
      const pos = interpolateSafeXY(srcCoords.x, srcCoords.y, dstCoords.x, dstCoords.y, s);
      robotX = pos.x;
      robotY = pos.y;
      robotZ = safeTravelZ + Math.sin(clamp(phaseProgress, 0, 1) * Math.PI) * 35;
      railOffsetX = lerp(
        prev.railOffsetX,
        computeDesiredRailX(dstCoords.x),
        clamp(dtSec * 8, 0, 1)
      );

      // Mid-flight drop visualization if slip occurred
      if (holdingFailedDrop && phaseProgress > 0.45 && holdingCount > 0) {
        totalDroppedParts += holdingCount;
        outputParts.push({
          id: totalGoodParts + totalDroppedParts + totalDeformedParts,
          x: robotX,
          y: robotY + 35,
          z: 0,
          status: 'dropped',
          terminalId: config.terminalId,
          material: config.material,
        });
        if (outputParts.length > 32) outputParts.shift();
        holdingCount = 0;
      }

      if (phaseProgress >= 1) {
        robotX = dstCoords.x;
        robotY = dstCoords.y;
        robotZ = safeTravelZ;
        railOffsetX = computeDesiredRailX(dstCoords.x);
        phase = 'DESCEND_PLACE';
        phaseProgress = 0;
      }
    } else if (phase === 'DESCEND_PLACE') {
      phaseProgress += dtSec / descendAscendSec;
      robotX = dstCoords.x;
      robotY = dstCoords.y;
      robotZ = lerp(safeTravelZ, dstCoords.zPick, smoothstep(phaseProgress));
      if (phaseProgress >= 1) {
        robotZ = dstCoords.zPick;
        phase = 'RELEASE_ACTUATE';
        phaseProgress = 0;
      }
    } else if (phase === 'RELEASE_ACTUATE') {
      phaseProgress += dtSec / releaseActuateSec;
      gripperClosed = false;
      vacuumActive = false;
      if (phaseProgress >= 1) {
        if (holdingCount > 0) {
          if (activeTargetStation < 3) {
            // Placed into next press die in sequential mode
            presses[activeTargetStation].partsWaitingCount = 1;
            presses[activeTargetStation].hasFinishedPart = false;
          } else {
            // Placed onto Output Tray / Conveyor
            const deformChance =
              !gripper.softCopperSafe && terminal.crushSensitivity > 0.6 ? 0.08 : 0;
            for (let k = 0; k < holdingCount; k++) {
              const partSeed = totalGoodParts + totalDeformedParts + k + 11;
              const isDeformed = pseudoRandom01(partSeed) < deformChance;
              if (isDeformed) {
                totalDeformedParts += 1;
              } else {
                totalGoodParts += 1;
              }
              const slotIdx = (totalGoodParts + totalDeformedParts) % 18;
              const col = slotIdx % 6;
              const row = Math.floor(slotIdx / 6);
              outputParts.push({
                id: totalGoodParts + totalDroppedParts + totalDeformedParts,
                x: OUTPUT_TRAY_POS.xWorld - 110 + col * 42,
                y: OUTPUT_TRAY_POS.yWorld - 24 + row * 24,
                z: 0,
                status: isDeformed ? 'deformed' : 'ok',
                terminalId: config.terminalId,
                material: config.material,
              });
              if (outputParts.length > 32) outputParts.shift();
            }
          }
          holdingCount = 0;
        }
        holdingFailedDrop = false;
        phase = 'ASCEND_PLACE';
        phaseProgress = 0;
      }
    } else if (phase === 'ASCEND_PLACE') {
      phaseProgress += dtSec / descendAscendSec;
      robotZ = lerp(dstCoords.zPick, safeTravelZ, smoothstep(phaseProgress));
      if (phaseProgress >= 1) {
        robotZ = safeTravelZ;
        lastCycleDurationMs = Math.round(currentCycleElapsedMs);
        if (lastCycleDurationMs > 0) {
          recentCycleTimesMs.push(lastCycleDurationMs);
          if (recentCycleTimesMs.length > 12) recentCycleTimesMs.shift();
        }
        phase = 'IDLE_WAIT';
        phaseProgress = 0;
      }
    }
  }

  return {
    simTimeSec,
    totalGoodParts,
    totalDroppedParts,
    totalDeformedParts,
    presses,
    robotX,
    robotY,
    robotZ,
    moveStartX,
    moveStartY,
    railOffsetX,
    phase,
    phaseProgress,
    activeSourceStation,
    activeTargetStation,
    holdingCount,
    holdingFailedDrop,
    gripperClosed,
    vacuumActive,
    outputParts,
    recentCycleTimesMs,
    lastCycleDurationMs,
    currentCycleElapsedMs,
  };
}
