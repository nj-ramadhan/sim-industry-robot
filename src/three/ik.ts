import * as THREE from 'three';

export interface ArmIKSolution {
  yaw: number;          // Joint 1 rotation around Y
  shoulderPitch: number; // Joint 2 angle from +Y upward axis in radial plane
  elbowPitch: number;    // Joint 3 relative bend angle
  wristPitch: number;    // Joint 4 pitch to keep wrist pointing straight down (-Y)
}

/**
 * Solves 3D inverse kinematics for a 6-axis cobot (Cobot UR3 / Cobot Yaskawa HC10)
 * in Three.js coordinates (X = right, Y = up, Z = forward),
 * keeping the wrist/EOAT vertical pointing straight down (-Y).
 */
export function solveArmIK(
  basePos: THREE.Vector3,
  shoulderHeight: number,
  L1: number,
  L2: number,
  wristDropLen: number,
  tcpTarget: THREE.Vector3
): ArmIKSolution {
  // Wrist center sits directly above TCP by wristDropLen
  const wx = tcpTarget.x - basePos.x;
  const wz = tcpTarget.z - basePos.z;
  const wy = tcpTarget.y + wristDropLen - (basePos.y + shoulderHeight);

  const yaw = Math.atan2(wx, wz); // 0 along +Z, +90deg along +X
  const r = Math.hypot(wx, wz);

  const maxReach = L1 + L2 - 0.06;
  const minReach = Math.abs(L1 - L2) + 0.08;
  const dist = Math.max(minReach, Math.min(maxReach, Math.hypot(r, wy)));

  // Angle from horizontal radial axis (r) to wrist vector
  const alpha = Math.atan2(wy, r);
  const cosBeta = THREE.MathUtils.clamp(
    (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist),
    -1,
    1
  );
  const beta = Math.acos(cosBeta);

  // Elbow-up configuration: upper arm tilts above wrist vector
  const elevUpper = alpha + beta; // angle from horizontal (+r) upward
  // Three.js rotation around X when arm extends along +Y at angle 0:
  // Tilting from +Y toward +Z is +X rotation:
  const shoulderPitch = Math.PI / 2 - elevUpper;

  const cosGamma = THREE.MathUtils.clamp(
    (L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2),
    -1,
    1
  );
  const interior = Math.acos(cosGamma);
  const elbowPitch = Math.PI - interior; // bends forward/downward

  // Total pitch from +Y upward axis after shoulder + elbow is (shoulderPitch + elbowPitch).
  // We want wrist link pointing straight down (+Math.PI from +Y).
  const wristPitch = Math.PI - (shoulderPitch + elbowPitch);

  return { yaw, shoulderPitch, elbowPitch, wristPitch };
}

export interface DeltaArmSolution {
  crankAngle: number; // angle below horizontal in radial plane
  elbowPos: THREE.Vector3;
  plateAttachPos: THREE.Vector3;
}

/**
 * Solves exact 3D inverse kinematics for a 3-arm Delta parallel robot.
 * Returns exact elbow & traveling-plate joint positions in world space
 * so parallel carbon rods always lock cleanly between elbows and plate.
 */
export function solveDeltaIK(
  hubPos: THREE.Vector3,
  rBase: number,
  rPlate: number,
  lUpper: number,
  lLower: number,
  plateTarget: THREE.Vector3
): DeltaArmSolution[] {
  const azimuths = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6];
  const solutions: DeltaArmSolution[] = [];

  for (const phi of azimuths) {
    const cosPhi = Math.cos(phi);
    const sinPhi = Math.sin(phi);

    // Relative vector from hub center to traveling plate center
    const rx = plateTarget.x - hubPos.x;
    const ry = plateTarget.y - hubPos.y; // negative (below hub)
    const rz = plateTarget.z - hubPos.z;

    // Project onto arm radial plane (u = radial outward, w = tangential)
    const u = rx * cosPhi + rz * sinPhi;
    const w = -rx * sinPhi + rz * cosPhi;

    const du = u + rPlate - rBase;
    const dv = ry;

    const lProjSq = Math.max(0.25, lLower * lLower - w * w);
    const lProj = Math.sqrt(lProjSq);

    const dSq = du * du + dv * dv;
    const d = Math.max(0.2, Math.min(lUpper + lProj - 0.05, Math.sqrt(dSq)));

    const baseAng = Math.atan2(dv, du);
    const cosOffset = THREE.MathUtils.clamp(
      (lUpper * lUpper + d * d - lProjSq) / (2 * lUpper * d),
      -1,
      1
    );
    // Choose outward elbow solution (higher/outer angle)
    const crankAngle = baseAng + Math.acos(cosOffset);

    const elbowU = rBase + lUpper * Math.cos(crankAngle);
    const elbowV = lUpper * Math.sin(crankAngle);

    const elbowPos = new THREE.Vector3(
      hubPos.x + elbowU * cosPhi,
      hubPos.y + elbowV,
      hubPos.z + elbowU * sinPhi
    );

    const plateAttachPos = new THREE.Vector3(
      plateTarget.x + rPlate * cosPhi,
      plateTarget.y,
      plateTarget.z + rPlate * sinPhi
    );

    solutions.push({
      crankAngle,
      elbowPos,
      plateAttachPos,
    });
  }

  return solutions;
}
