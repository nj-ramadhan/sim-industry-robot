import * as THREE from 'three';
import { GripperId, TerminalId, TerminalMaterial } from '../types/simulation';
import { PaletteMaterials } from './materials';
import { solveArmIK, solveDeltaIK } from './ik';

export const WORLD_SCALE = 0.01; // 100 mm = 1 Three.js unit

export function worldToThree(wx: number, wy: number, wz: number): THREE.Vector3 {
  return new THREE.Vector3(wx * WORLD_SCALE, wz * WORLD_SCALE, wy * WORLD_SCALE);
}

// ---------- MICRO SOLDERLESS TERMINAL 3D MESH ----------
export function createTerminalMesh(
  terminalId: TerminalId,
  material: TerminalMaterial,
  mats: PaletteMaterials,
  scaleFactor = 1.0
): THREE.Group {
  const group = new THREE.Group();
  const metalMat = material === 'copper-brass' ? mats.copperBrass : mats.nickelSteel;

  if (terminalId === 'ring-m3') {
    // Crimp barrel
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.11, 14),
      metalMat
    );
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(-0.08, 0.025, 0);
    barrel.castShadow = true;
    group.add(barrel);

    // Flat ring tongue with real center hole
    const ringShape = new THREE.Shape();
    ringShape.absarc(0, 0, 0.085, 0, Math.PI * 2, false);
    const holePath = new THREE.Path();
    holePath.absarc(0, 0, 0.036, 0, Math.PI * 2, true);
    ringShape.holes.push(holePath);

    const extrude = new THREE.ExtrudeGeometry(ringShape, {
      depth: 0.018,
      bevelEnabled: false,
      curveSegments: 16,
    });
    const tongue = new THREE.Mesh(extrude, metalMat);
    tongue.rotation.x = -Math.PI / 2;
    tongue.position.set(0.05, 0.01, 0);
    tongue.castShadow = true;
    group.add(tongue);
  } else if (terminalId === 'spade-62') {
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.034, 0.10, 14),
      metalMat
    );
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(-0.08, 0.025, 0);
    barrel.castShadow = true;
    group.add(barrel);

    // Fork / spade shape
    const s = new THREE.Shape();
    s.moveTo(-0.03, -0.075);
    s.lineTo(0.11, -0.075);
    s.lineTo(0.11, -0.032);
    s.lineTo(0.03, -0.032);
    s.lineTo(0.03, 0.032);
    s.lineTo(0.11, 0.032);
    s.lineTo(0.11, 0.075);
    s.lineTo(-0.03, 0.075);
    s.closePath();

    const fork = new THREE.Mesh(
      new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: false }),
      metalMat
    );
    fork.rotation.x = -Math.PI / 2;
    fork.position.set(0, 0.01, 0);
    fork.castShadow = true;
    group.add(fork);
  } else {
    // Bootlace ferrule pin
    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.15, 14),
      metalMat
    );
    pin.rotation.z = Math.PI / 2;
    pin.position.set(0.03, 0.025, 0);
    pin.castShadow = true;
    group.add(pin);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.032, 0.06, 14),
      mats.ferruleCollar
    );
    collar.rotation.z = Math.PI / 2;
    collar.position.set(-0.07, 0.025, 0);
    collar.castShadow = true;
    group.add(collar);
  }

  group.scale.setScalar(scaleFactor);
  return group;
}

// ---------- 3D EOAT GRIPPER / SUCTION BUILDER ----------
export interface EoatHandle {
  group: THREE.Group;
  update: (closed: boolean, energized: boolean) => void;
}

export function createEoatMesh(
  gripperId: GripperId,
  mats: PaletteMaterials
): EoatHandle {
  const group = new THREE.Group();

  // ISO 9409-1-50-4-M6 Mounting Flange Adapter
  const flange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.06, 20),
    mats.darkSteel
  );
  flange.position.y = -0.03;
  flange.castShadow = true;
  group.add(flange);

  let leftJaw: THREE.Mesh | null = null;
  let rightJaw: THREE.Mesh | null = null;
  let glowRing: THREE.Mesh | null = null;

  if (gripperId === 'micro-vacuum' || gripperId === 'dual-vacuum') {
    const offsets = gripperId === 'dual-vacuum' ? [-0.14, 0.14] : [0];
    if (gripperId === 'dual-vacuum') {
      const manifold = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.09, 0.14),
        mats.machinedAlum
      );
      manifold.position.y = -0.105;
      manifold.castShadow = true;
      group.add(manifold);
    }

    for (const ox of offsets) {
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.022, 0.28, 14),
        mats.machinedAlum
      );
      stem.position.set(ox, -0.22, 0);
      stem.castShadow = true;
      group.add(stem);

      const fitting = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.05, 12),
        mats.urBlue
      );
      fitting.position.set(ox, -0.12, 0);
      group.add(fitting);

      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.052, 0.06, 16),
        mats.suctionBlue
      );
      cup.position.set(ox, -0.38, 0);
      group.add(cup);
    }

    glowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.012, 10, 24),
      mats.ledCyan
    );
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = -0.41;
    glowRing.visible = false;
    group.add(glowRing);
  } else if (gripperId === 'parallel-jaw' || gripperId === 'servo-finger') {
    const isServo = gripperId === 'servo-finger';
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.17, 0.15),
      isServo ? mats.darkSteel : mats.machinedAlum
    );
    body.position.y = -0.145;
    body.castShadow = true;
    group.add(body);

    if (isServo) {
      const ledStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.29, 0.025, 0.16),
        mats.ledCyan
      );
      ledStrip.position.y = -0.145;
      group.add(ledStrip);
    }

    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.04, 0.08),
      mats.castIron
    );
    rail.position.y = -0.25;
    group.add(rail);

    const fingerGeo = new THREE.BoxGeometry(0.028, 0.16, 0.055);
    leftJaw = new THREE.Mesh(fingerGeo, mats.brushedSilver);
    leftJaw.position.set(-0.085, -0.34, 0);
    leftJaw.castShadow = true;
    group.add(leftJaw);

    rightJaw = new THREE.Mesh(fingerGeo, mats.brushedSilver);
    rightJaw.position.set(0.085, -0.34, 0);
    rightJaw.castShadow = true;
    group.add(rightJaw);
  } else {
    // Electromagnetic Micro-Gripper
    const coilBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.24, 20),
      mats.darkSteel
    );
    coilBody.position.y = -0.18;
    coilBody.castShadow = true;
    group.add(coilBody);

    const poleShoe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.06, 0.09, 20),
      mats.machinedAlum
    );
    poleShoe.position.y = -0.34;
    group.add(poleShoe);

    glowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.098, 0.015, 10, 24),
      mats.ledAmber
    );
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = -0.30;
    glowRing.visible = false;
    group.add(glowRing);
  }

  return {
    group,
    update(closed, energized) {
      if (leftJaw && rightJaw) {
        const offset = closed ? 0.036 : 0.092;
        leftJaw.position.x = -offset;
        rightJaw.position.x = offset;
      }
      if (glowRing) {
        glowRing.visible = energized;
      }
    },
  };
}

// ---------- STAMPING PRESS MACHINE 3D ----------
export interface PressMeshHandle {
  group: THREE.Group;
  ramGroup: THREE.Group;
  nestLocalPos: THREE.Vector3;
  partSlots: THREE.Group;
  statusLed: THREE.Mesh;
}

export function createPressMachineMesh(
  idx: number,
  tonnage: number,
  xWorld: number,
  yWorld: number,
  mats: PaletteMaterials
): PressMeshHandle {
  const group = new THREE.Group();
  const pos = worldToThree(xWorld, yWorld, 0);
  group.position.copy(pos);

  // Heavy cast-iron base pedestal recessed cleanly behind shuttle zone
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.45, 2.0),
    mats.castIron
  );
  base.position.set(0, 0.225, -0.25);
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Lower bolster + Front Transfer Shuttle Apron protruding cleanly to Z_local = +0.58
  const bolster = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.2, 1.85),
    mats.machinedAlum
  );
  bolster.position.set(0, 0.55, 0.02);
  bolster.castShadow = true;
  bolster.receiveShadow = true;
  group.add(bolster);

  // Main lower die block inside press throat
  const lowerDie = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.16, 0.72),
    mats.darkSteel
  );
  lowerDie.position.set(0, 0.72, -0.30);
  lowerDie.castShadow = true;
  lowerDie.receiveShadow = true;
  group.add(lowerDie);

  // Front Transfer Shuttle Nest (clear in front of ram & crown for collision-free robot access)
  const shuttleNest = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.14, 0.58),
    mats.darkSteel
  );
  shuttleNest.position.set(0, 0.72, 0.56);
  shuttleNest.castShadow = true;
  shuttleNest.receiveShadow = true;
  group.add(shuttleNest);

  // C-Frame Side Columns (recessed behind Z_local = +0.10)
  const colGeo = new THREE.BoxGeometry(0.36, 2.55, 0.95);
  const leftCol = new THREE.Mesh(colGeo, mats.pressBlue);
  leftCol.position.set(-1.05, 1.72, -0.58);
  leftCol.castShadow = true;
  group.add(leftCol);

  const rightCol = new THREE.Mesh(colGeo, mats.pressBlue);
  rightCol.position.set(1.05, 1.72, -0.58);
  rightCol.castShadow = true;
  group.add(rightCol);

  // Back spine
  const spine = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 2.45, 0.55),
    mats.pressBlue
  );
  spine.position.set(0, 1.68, -0.88);
  spine.castShadow = true;
  group.add(spine);

  // Upper Crown Head (front face at Z_local = +0.02, completely clear of shuttle at +0.58)
  const crown = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.65, 1.45),
    mats.pressBlue
  );
  crown.position.set(0, 3.05, -0.70);
  crown.castShadow = true;
  group.add(crown);

  // Flywheel on side & Motor on top (scaled by tonnage)
  const flyScale = 0.75 + tonnage / 90;
  const flywheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45 * flyScale, 0.45 * flyScale, 0.18, 24),
    mats.safetyYellow
  );
  flywheel.rotation.z = Math.PI / 2;
  flywheel.position.set(1.40, 3.08, -0.72);
  flywheel.castShadow = true;
  group.add(flywheel);

  const motor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.55, 16),
    mats.darkSteel
  );
  motor.rotation.z = Math.PI / 2;
  motor.position.set(-0.4, 3.55, -0.72);
  group.add(motor);

  // Status Tower Light
  const statusLed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.22, 12),
    mats.ledGreen
  );
  statusLed.position.set(1.12, 3.48, -0.05);
  group.add(statusLed);

  // Safety Light Curtain Yellow Pillars at press throat (behind shuttle)
  const curtainGeo = new THREE.BoxGeometry(0.08, 1.45, 0.08);
  const lcLeft = new THREE.Mesh(curtainGeo, mats.safetyYellow);
  lcLeft.position.set(-1.18, 1.15, 0.16);
  group.add(lcLeft);
  const lcRight = new THREE.Mesh(curtainGeo, mats.safetyYellow);
  lcRight.position.set(1.18, 1.15, 0.16);
  group.add(lcRight);

  // Moving Ram Assembly inside die throat (Z_local = -0.30)
  const ramGroup = new THREE.Group();
  ramGroup.position.set(0, 2.25, -0.30);

  const ramBlock = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.55, 0.92),
    mats.machinedAlum
  );
  ramBlock.castShadow = true;
  ramGroup.add(ramBlock);

  const upperDie = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.22, 0.72),
    mats.darkSteel
  );
  upperDie.position.y = -0.38;
  upperDie.castShadow = true;
  ramGroup.add(upperDie);

  // Twin chrome guide posts
  const guideGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.75, 12);
  const g1 = new THREE.Mesh(guideGeo, mats.brushedSilver);
  g1.position.set(-0.46, 0.35, 0);
  ramGroup.add(g1);
  const g2 = new THREE.Mesh(guideGeo, mats.brushedSilver);
  g2.position.set(0.46, 0.35, 0);
  ramGroup.add(g2);

  group.add(ramGroup);

  // Coil Uncoiler & Copper Strip Feeder only on Press 01
  if (idx === 0) {
    const coilStand = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.2, 0.55),
      mats.darkSteel
    );
    coilStand.position.set(-2.35, 0.6, 0.3);
    coilStand.castShadow = true;
    group.add(coilStand);

    const coil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.26, 24),
      mats.copperBrass
    );
    coil.rotation.x = Math.PI / 2;
    coil.position.set(-2.35, 1.22, 0.3);
    coil.castShadow = true;
    group.add(coil);

    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.015, 0.14),
      mats.copperBrass
    );
    strip.position.set(-1.35, 0.81, 0.3);
    group.add(strip);
  }

  // Container for waiting micro-terminals on the front transfer shuttle nest
  const partSlots = new THREE.Group();
  partSlots.position.set(0, 0.80, 0.58);
  group.add(partSlots);

  return {
    group,
    ramGroup,
    nestLocalPos: new THREE.Vector3(0, 0.80, 0.58),
    partSlots,
    statusLed,
  };
}

// ---------- ROBOT BUILDERS ----------
export interface RobotRigHandle {
  group: THREE.Group;
  eoatMount: THREE.Group;
  reachRing: THREE.Mesh;
  updatePose: (
    tcpWorldX: number,
    tcpWorldY: number,
    tcpWorldZ: number,
    railOffsetX: number
  ) => void;
}

/**
 * Builds an authentic Universal Robots UR3e (blue joint caps, anodized tubes)
 * mounted on a 7th-axis linear servo slider rail.
 */
export function createUR3RobotMesh(mats: PaletteMaterials): RobotRigHandle {
  const group = new THREE.Group();

  // 7th-Axis Linear Rail Assembly at Z = +1.15
  const railZ = 1.15;
  const railBeam = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 0.24, 0.56),
    mats.darkSteel
  );
  railBeam.position.set(0, 0.12, railZ);
  railBeam.castShadow = true;
  railBeam.receiveShadow = true;
  group.add(railBeam);

  // Twin chrome linear guide rails
  for (const dz of [-0.18, 0.18]) {
    const rod = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.04, 0.04),
      mats.brushedSilver
    );
    rod.position.set(0, 0.26, railZ + dz);
    group.add(rod);
  }

  // Servo motor at left end of linear rail
  const railServo = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.28, 0.32),
    mats.urBlue
  );
  railServo.position.set(-4.35, 0.2, railZ);
  group.add(railServo);

  // Sliding Carriage + Cobot UR3 Base
  const carriageGroup = new THREE.Group();
  carriageGroup.position.set(0, 0.28, railZ);
  group.add(carriageGroup);

  const carriagePlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.12, 0.72),
    mats.machinedAlum
  );
  carriagePlate.position.y = 0.06;
  carriagePlate.castShadow = true;
  carriageGroup.add(carriagePlate);

  // Compact Cobot UR3 Base Pedestal (Ø128mm class)
  const urBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.24, 24),
    mats.machinedAlum
  );
  urBase.position.y = 0.24;
  urBase.castShadow = true;
  carriageGroup.add(urBase);

  // Reach Ring (500mm scale) sliding with carriage
  const reachRing = new THREE.Mesh(
    new THREE.RingGeometry(3.82, 3.9, 64),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.4,
    })
  );
  reachRing.rotation.x = -Math.PI / 2;
  reachRing.position.set(0, 0.02, railZ);
  group.add(reachRing);

  // Joint 1: Shoulder Yaw Turret
  const j1 = new THREE.Group();
  j1.position.set(0, 0.36, 0);
  carriageGroup.add(j1);

  const turret = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.26, 0.38, 22),
    mats.machinedAlum
  );
  turret.position.y = 0.19;
  turret.castShadow = true;
  j1.add(turret);

  const turretRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.265, 0.265, 0.04, 22),
    mats.urDarkRing
  );
  turretRing.position.y = 0.04;
  j1.add(turretRing);

  // Joint 2: Shoulder Pitch (at height 0.36 + 0.38 = 0.74 above carriage = 1.02 above floor)
  const L1 = 2.05;
  const L2 = 1.85;
  const wristDrop = 0.60;

  const j2 = new THREE.Group();
  j2.position.set(0, 0.38, 0);
  j1.add(j2);

  // Signature Cobot UR3 Blue Shoulder Cap
  const sCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.38, 22),
    mats.urBlue
  );
  sCap.rotation.z = Math.PI / 2;
  sCap.castShadow = true;
  j2.add(sCap);

  // Upper Arm Tube
  const upperArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.155, L1, 20),
    mats.brushedSilver
  );
  upperArm.position.y = L1 / 2;
  upperArm.castShadow = true;
  j2.add(upperArm);

  // Joint 3: Elbow Pitch
  const j3 = new THREE.Group();
  j3.position.set(0, L1, 0);
  j2.add(j3);

  const eCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.34, 20),
    mats.urBlue
  );
  eCap.rotation.z = Math.PI / 2;
  eCap.castShadow = true;
  j3.add(eCap);

  // Forearm Tube
  const forearm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.13, L2, 20),
    mats.brushedSilver
  );
  forearm.position.y = L2 / 2;
  forearm.castShadow = true;
  j3.add(forearm);

  // Joint 4/5/6: Compact Cobot UR3 Wrist Assembly
  const j4 = new THREE.Group();
  j4.position.set(0, L2, 0);
  j3.add(j4);

  const w1Cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135, 0.135, 0.26, 18),
    mats.urBlue
  );
  w1Cap.rotation.z = Math.PI / 2;
  w1Cap.castShadow = true;
  j4.add(w1Cap);

  const wristStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.105, 0.22, 16),
    mats.machinedAlum
  );
  wristStem.position.y = 0.12;
  j4.add(wristStem);

  const w2Cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.20, 16),
    mats.urBlue
  );
  w2Cap.position.y = 0.20;
  j4.add(w2Cap);

  // EOAT Mount hangs straight down in j4 local +Y (which points -Y when wristPitch aligns)
  const eoatMount = new THREE.Group();
  eoatMount.position.set(0, 0.22, 0);
  eoatMount.rotation.x = Math.PI; // flip so EOAT (-Y local) extends along j4 +Y
  j4.add(eoatMount);

  const baseVec = new THREE.Vector3();
  return {
    group,
    eoatMount,
    reachRing,
    updatePose(wx, wy, wz, railOffsetX) {
      const rx = railOffsetX * WORLD_SCALE;
      carriageGroup.position.x = rx;
      reachRing.position.x = rx;

      baseVec.set(rx, 0.28, railZ);
      const tcpTarget = worldToThree(wx, wy, wz);
      const ik = solveArmIK(baseVec, 0.74, L1, L2, wristDrop, tcpTarget);

      j1.rotation.y = ik.yaw;
      j2.rotation.x = ik.shoulderPitch;
      j3.rotation.x = ik.elbowPitch;
      j4.rotation.x = ik.wristPitch;
    },
  };
}

/**
 * Builds a Yaskawa Motoman CR10 / HC10 (10 kg, 1200mm long-reach cobot)
 * in signature pearl-white sculpted housings + royal-blue joint rings on fixed floor pedestal.
 */
export function createCR10RobotMesh(mats: PaletteMaterials): RobotRigHandle {
  const group = new THREE.Group();
  const baseZ = 1.65;

  // Heavy Floor Pedestal
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.58, 0.52, 24),
    mats.darkSteel
  );
  pedestal.position.set(0, 0.26, baseZ);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  group.add(pedestal);

  // Reach Ring (1200mm scale covering all 3 presses + output tray)
  const reachRing = new THREE.Mesh(
    new THREE.RingGeometry(6.85, 6.95, 72),
    new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
    })
  );
  reachRing.rotation.x = -Math.PI / 2;
  reachRing.position.set(0, 0.02, baseZ);
  group.add(reachRing);

  const crBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.45, 0.34, 24),
    mats.yaskawaWhite
  );
  crBase.position.set(0, 0.69, baseZ);
  crBase.castShadow = true;
  group.add(crBase);

  const blueCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.43, 0.43, 0.08, 24),
    mats.yaskawaBlue
  );
  blueCollar.position.set(0, 0.86, baseZ);
  group.add(blueCollar);

  // Joint 1: S-Axis Turret
  const j1 = new THREE.Group();
  j1.position.set(0, 0.88, baseZ);
  group.add(j1);

  const turretHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.68, 0.62),
    mats.yaskawaWhite
  );
  turretHousing.position.y = 0.34;
  turretHousing.castShadow = true;
  j1.add(turretHousing);

  const L1 = 3.25;
  const L2 = 3.05;
  const wristDrop = 0.64;

  // Joint 2: L-Axis Shoulder
  const j2 = new THREE.Group();
  j2.position.set(0, 0.62, 0);
  j1.add(j2);

  const lCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.72, 24),
    mats.yaskawaBlue
  );
  lCap.rotation.z = Math.PI / 2;
  lCap.castShadow = true;
  j2.add(lCap);

  // Contoured Yaskawa Upper Arm
  const upperArm = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, L1, 0.40),
    mats.yaskawaWhite
  );
  upperArm.position.y = L1 / 2;
  upperArm.castShadow = true;
  j2.add(upperArm);

  const upperStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, L1 * 0.65, 0.12),
    mats.yaskawaBlue
  );
  upperStripe.position.y = L1 * 0.5;
  j2.add(upperStripe);

  // Joint 3: U-Axis Elbow
  const j3 = new THREE.Group();
  j3.position.set(0, L1, 0);
  j2.add(j3);

  const uCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.56, 22),
    mats.yaskawaBlue
  );
  uCap.rotation.z = Math.PI / 2;
  uCap.castShadow = true;
  j3.add(uCap);

  // Tapered Forearm
  const forearm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.23, L2, 20),
    mats.yaskawaWhite
  );
  forearm.position.y = L2 / 2;
  forearm.castShadow = true;
  j3.add(forearm);

  // Joint 4/5/6: Robust 10kg Wrist
  const j4 = new THREE.Group();
  j4.position.set(0, L2, 0);
  j3.add(j4);

  const wCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.36, 18),
    mats.yaskawaBlue
  );
  wCap.rotation.z = Math.PI / 2;
  wCap.castShadow = true;
  j4.add(wCap);

  const wristNose = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.16, 0.24, 18),
    mats.yaskawaWhite
  );
  wristNose.position.y = 0.14;
  j4.add(wristNose);

  const eoatMount = new THREE.Group();
  eoatMount.position.set(0, 0.26, 0);
  eoatMount.rotation.x = Math.PI;
  j4.add(eoatMount);

  const baseVec = new THREE.Vector3(0, 0, baseZ);
  return {
    group,
    eoatMount,
    reachRing,
    updatePose(wx, wy, wz) {
      const tcpTarget = worldToThree(wx, wy, wz);
      const ik = solveArmIK(baseVec, 1.50, L1, L2, wristDrop, tcpTarget);

      j1.rotation.y = ik.yaw;
      j2.rotation.x = ik.shoulderPitch;
      j3.rotation.x = ik.elbowPitch;
      j4.rotation.x = ik.wristPitch;
    },
  };
}

/**
 * Builds an authentic 4-Axis Overhead Delta Yaskawa MPP3S (gantry portal, 3 servo hubs,
 * 3 rotating amber upper arms, 6 twin carbon-fiber parallel rods, traveling plate & Z spline).
 */
export function createDeltaRobotMesh(mats: PaletteMaterials): RobotRigHandle {
  const group = new THREE.Group();
  const gantryY = 5.85;
  const hubZ = 0.15;
  const hubPos = new THREE.Vector3(0, gantryY, hubZ);

  // Overhead Aluminum Gantry Frame (Zero floor footprint inside workcell!)
  const pillarGeo = new THREE.BoxGeometry(0.24, gantryY + 0.15, 0.24);
  const pillarCoords = [
    [-5.8, -2.5],
    [5.8, -2.5],
    [-5.8, 3.35],
    [5.8, 3.35],
  ];
  for (const [px, pz] of pillarCoords) {
    const p = new THREE.Mesh(pillarGeo, mats.machinedAlum);
    p.position.set(px, gantryY / 2, pz);
    p.castShadow = true;
    group.add(p);
  }

  // Top Side Beams + Cross Bridge
  const beamLongGeo = new THREE.BoxGeometry(11.84, 0.26, 0.26);
  for (const bz of [-2.5, 3.35]) {
    const b = new THREE.Mesh(beamLongGeo, mats.darkSteel);
    b.position.set(0, gantryY + 0.12, bz);
    group.add(b);
  }
  const bridgeGeo = new THREE.BoxGeometry(0.32, 0.30, 6.08);
  for (const bx of [-0.7, 0.7]) {
    const br = new THREE.Mesh(bridgeGeo, mats.darkSteel);
    br.position.set(bx, gantryY + 0.14, 0.42);
    group.add(br);
  }

  // Reach Ring on floor (Ø1200mm dome projection)
  const reachRing = new THREE.Mesh(
    new THREE.RingGeometry(5.6, 5.7, 72),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.38,
    })
  );
  reachRing.rotation.x = -Math.PI / 2;
  reachRing.position.set(0, 0.02, hubZ);
  group.add(reachRing);

  // Delta Stationary Upper Hub
  const hubBody = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.05, 0.45, 24),
    mats.darkSteel
  );
  hubBody.position.copy(hubPos);
  hubBody.castShadow = true;
  group.add(hubBody);

  const hubCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.88, 0.12, 24),
    mats.deltaAmber
  );
  hubCap.position.set(0, gantryY + 0.26, hubZ);
  group.add(hubCap);

  // Kinematics constants
  const rBase = 1.05;
  const rPlate = 0.42;
  const lUpper = 2.45;
  const lLower = 4.75;
  const azimuths = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6];

  const upperArms: THREE.Group[] = [];
  const rodPairs: { left: THREE.Mesh; right: THREE.Mesh }[] = [];

  for (let i = 0; i < 3; i++) {
    const phi = azimuths[i];
    const cosPhi = Math.cos(phi);
    const sinPhi = Math.sin(phi);

    // Servo Motor Housing at 120-degree spacing
    const motorHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.56, 16),
      mats.deltaAmber
    );
    motorHousing.position.set(
      hubPos.x + rBase * cosPhi,
      hubPos.y,
      hubPos.z + rBase * sinPhi
    );
    motorHousing.rotation.y = -phi;
    motorHousing.rotation.x = Math.PI / 2;
    motorHousing.castShadow = true;
    group.add(motorHousing);

    // Upper Arm Pivot Group
    const armPivot = new THREE.Group();
    armPivot.position.set(
      hubPos.x + rBase * cosPhi,
      hubPos.y,
      hubPos.z + rBase * sinPhi
    );
    armPivot.rotation.y = -phi; // local +X points radially outward!
    group.add(armPivot);

    const bicep = new THREE.Mesh(
      new THREE.BoxGeometry(lUpper, 0.16, 0.22),
      mats.deltaAmber
    );
    bicep.position.x = lUpper / 2;
    bicep.castShadow = true;
    armPivot.add(bicep);

    const elbowBall = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.34, 14),
      mats.machinedAlum
    );
    elbowBall.rotation.x = Math.PI / 2;
    elbowBall.position.x = lUpper;
    armPivot.add(elbowBall);

    upperArms.push(armPivot);

    // Twin Parallel Carbon-Fiber Rods
    const rodGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 10);
    const rodL = new THREE.Mesh(rodGeo, mats.carbonRod);
    const rodR = new THREE.Mesh(rodGeo, mats.carbonRod);
    rodL.castShadow = true;
    rodR.castShadow = true;
    group.add(rodL, rodR);
    rodPairs.push({ left: rodL, right: rodR });
  }

  // Traveling Plate
  const travelingPlate = new THREE.Group();
  const plateDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(rPlate + 0.05, rPlate + 0.05, 0.10, 24),
    mats.deltaAmber
  );
  plateDisk.castShadow = true;
  travelingPlate.add(plateDisk);

  const zShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.50, 14),
    mats.brushedSilver
  );
  zShaft.position.y = -0.22;
  travelingPlate.add(zShaft);

  const eoatMount = new THREE.Group();
  eoatMount.position.set(0, -0.44, 0);
  travelingPlate.add(eoatMount);

  group.add(travelingPlate);

  const upVec = new THREE.Vector3(0, 1, 0);
  const rodDir = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const pStart = new THREE.Vector3();
  const pEnd = new THREE.Vector3();

  return {
    group,
    eoatMount,
    reachRing,
    updatePose(wx, wy, wz) {
      const tcpTarget = worldToThree(wx, wy, wz);
      // Traveling plate sits 0.82 above TCP (shaft 0.44 + EOAT 0.38)
      const plateTarget = new THREE.Vector3(
        tcpTarget.x,
        tcpTarget.y + 0.82,
        tcpTarget.z
      );
      travelingPlate.position.copy(plateTarget);

      const sols = solveDeltaIK(
        hubPos,
        rBase,
        rPlate,
        lUpper,
        lLower,
        plateTarget
      );

      for (let i = 0; i < 3; i++) {
        const sol = sols[i];
        const phi = azimuths[i];
        // ArmPivot local +X points radially outward; rotating around local Z lifts/drops it in (u, v)
        upperArms[i].rotation.z = sol.crankAngle;

        // Tangential vector perpendicular to radial plane for twin parallel rods (±0.12 offset)
        tangent.set(-Math.sin(phi), 0, Math.cos(phi)).multiplyScalar(0.12);

        const pair = rodPairs[i];
        for (const [sign, mesh] of [
          [-1, pair.left],
          [1, pair.right],
        ] as const) {
          pStart.copy(sol.elbowPos).addScaledVector(tangent, sign);
          pEnd.copy(sol.plateAttachPos).addScaledVector(tangent, sign);
          rodDir.subVectors(pEnd, pStart);
          const len = rodDir.length();
          mesh.position.addVectors(pStart, pEnd).multiplyScalar(0.5);
          mesh.scale.set(1, len, 1);
          if (len > 0.001) {
            mesh.quaternion.setFromUnitVectors(upVec, rodDir.normalize());
          }
        }
      }
    },
  };
}
