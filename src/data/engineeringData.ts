import {
  CycleBreakdown,
  EngineeringAlert,
  GripperId,
  GripperSpec,
  LineMode,
  RobotId,
  RobotSpec,
  SafetyMode,
  SimConfig,
  TerminalId,
  TerminalMaterial,
  TerminalSpec,
} from '../types/simulation';

export const ROBOTS: Record<RobotId, RobotSpec> = {
  ur3: {
    id: 'ur3',
    name: 'Universal Robots UR3e (Cobot 3 kg)',
    shortName: 'Cobot UR3',
    manufacturer: 'Universal Robots',
    category: '6-Axis Collaborative',
    axes: 6,
    payloadKg: 3.0,
    reachMm: 500,
    repeatabilityMm: 0.03,
    maxTcpCollaborativeMmS: 450,
    maxTcpHighSpeedMmS: 1000,
    maxAccelG: 1.4,
    footprintMm: 128,
    requiresSafetyFence: false,
    supportsCollaborative: true,
    needsLinearRailFor3Presses: true,
    railShiftPenaltyMs: 380,
    powerWattsAvg: 125,
    estimatedCostUsd: 28000,
    accentColor: '#38bdf8',
    summaryId:
      'Cobot ultra-kompak (reach 500 mm) dengan presisi ±0.03 mm. Ideal untuk sel 1–2 mesin press berdekatan tanpa pagar pengaman, namun butuh 7th-axis linear rail untuk menjangkau 3 mesin press sekaligus.',
    pros: [
      'Footprint terkecil (Ø128 mm), mudah dipasang di samping die press sempit',
      'Presisi tinggi (±0.03 mm) untuk micro-terminal 6–8 mm',
      'Aman bekerja kolaboratif berdampingan dengan operator press',
      'Konsumsi daya sangat rendah (~125 W)',
    ],
    cons: [
      'Reach hanya 500 mm — tidak dapat menjangkau 3 mesin press tanpa linear rail',
      'Payload 3 kg membatasi penggunaan multi-gripper berat',
      'Kecepatan dibatasi saat mode kolaboratif (ISO/TS 15066)',
    ],
  },
  cr10: {
    id: 'cr10',
    name: 'Cobot Yaskawa HC10 / HC10 (Cobot 10 kg)',
    shortName: 'Cobot Yaskawa HC10',
    manufacturer: 'Yaskawa Motoman',
    category: '6-Axis Long-Reach Cobot',
    axes: 6,
    payloadKg: 10.0,
    reachMm: 1200,
    repeatabilityMm: 0.05,
    maxTcpCollaborativeMmS: 500,
    maxTcpHighSpeedMmS: 1400,
    maxAccelG: 1.8,
    footprintMm: 240,
    requiresSafetyFence: false,
    supportsCollaborative: true,
    needsLinearRailFor3Presses: false,
    railShiftPenaltyMs: 0,
    powerWattsAvg: 340,
    estimatedCostUsd: 38500,
    accentColor: '#60a5fa',
    summaryId:
      'Cobot jangkauan panjang (1.200 mm) & payload 10 kg. Satu unit CR10 mampu melayani 3 mesin press dalam satu lini tanpa linear rail, serta kuat membawa Dual-Tip Gripper untuk menggandakan output.',
    pros: [
      'Jangkauan 1.200 mm menjangkau Press 1, Press 2, Press 3 & Conveyor sekaligus',
      'Payload 10 kg mendukung Dual-Vacuum atau Multi-Gripper EOAT',
      'Hybrid mode: kolaboratif saat operator mendekat, high-speed saat area kosong',
      'Tidak memerlukan 7th-axis linear rail tambahan',
    ],
    cons: [
      'Footprint base lebih besar (Ø240 mm) dibanding Cobot UR3',
      'Investasi awal lebih tinggi (~$38.5k) dibanding Cobot UR3',
      'Kecepatan siklus masih di bawah robot paralel Delta untuk pick & place massal',
    ],
  },
  delta: {
    id: 'delta',
    name: 'Delta Yaskawa MPP3S (4-Axis High-Speed Parallel)',
    shortName: 'Delta Yaskawa MPP3S',
    manufacturer: 'Parallel Kinematic Class',
    category: '4-Axis High-Speed Overhead',
    axes: 4,
    payloadKg: 2.0,
    reachMm: 1200,
    repeatabilityMm: 0.05,
    maxTcpCollaborativeMmS: 3800,
    maxTcpHighSpeedMmS: 4500,
    maxAccelG: 9.5,
    footprintMm: 0,
    requiresSafetyFence: true,
    supportsCollaborative: false,
    needsLinearRailFor3Presses: false,
    railShiftPenaltyMs: 0,
    powerWattsAvg: 520,
    estimatedCostUsd: 46000,
    accentColor: '#f59e0b',
    summaryId:
      'Robot paralel overhead berkecepatan ekstrem (akselerasi hingga 9.5G). Tanpa footprint lantai karena terpasang di gantry atas, ideal untuk mengambil terminal kecil dari chute press berkecepatan tinggi (>60 SPM), namun wajib pagar pengaman.',
    pros: [
      'Kecepatan siklus tertinggi (hingga 110–135 PPM) untuk komponen ringan <5 g',
      'Zero floor footprint — terpasang di atas lini press/conveyor',
      'Area kerja dome Ø1.200 mm menjangkau output chute ke tray dengan cepat',
    ],
    cons: [
      'Wajib safety enclosure / light curtain penuh (non-collaborative)',
      'Hanya 4-DOF (X, Y, Z, rotasi Z) — kurang fleksibel masuk ke rongga die sempit bersudut miring',
      'Akselerasi 9.5G berisiko menjatuhkan terminal berminyak jika vacuum tidak optimal',
    ],
  },
};

export const GRIPPERS: Record<GripperId, GripperSpec> = {
  'micro-vacuum': {
    id: 'micro-vacuum',
    name: 'Micro Vacuum Suction (Venturi Ø2.5 mm)',
    shortName: 'Micro Vacuum',
    principle: 'Pneumatic Venturi + Quick Blow-Off',
    actuationMs: 18,
    releaseMs: 12,
    massKg: 0.14,
    batchCapacity: 1,
    oilTolerance: 0.72,
    holeTolerance: 0.62,
    softCopperSafe: true,
    requiresFerrous: false,
    dieClearanceMm: 4,
    estimatedCostUsd: 650,
    description:
      'Nozzle vakum mikro dengan fitur blow-off aktif untuk melepas terminal ringan yang menempel akibat oli stamping.',
    pros: [
      'Respon sangat cepat (18 ms pick, 12 ms blow-off)',
      'Diameter tip sangat kecil (2.5 mm), muat masuk celah die press sempit',
      'Tidak berisiko merusak/menekan dinding tembaga terminal yang lunak',
    ],
    cons: [
      'Lubang cincin pada Ring Terminal M3 dapat menyebabkan kebocoran vakum jika alignment meleset',
      'Oli stamping berlebih menurunkan gaya geser saat akselerasi tinggi (Delta 9.5G)',
    ],
  },
  'parallel-jaw': {
    id: 'parallel-jaw',
    name: 'Pneumatic Micro Parallel Gripper (2-Jaw)',
    shortName: '2-Jaw Parallel',
    principle: 'Pneumatic Micro Linear Finger (SMC/Schunk Class)',
    actuationMs: 44,
    releaseMs: 32,
    massKg: 0.36,
    batchCapacity: 1,
    oilTolerance: 0.97,
    holeTolerance: 0.99,
    softCopperSafe: false,
    requiresFerrous: false,
    dieClearanceMm: 14,
    estimatedCostUsd: 1450,
    description:
      'Penjepit mekanis 2 jari presisi tinggi yang mencengkeram barrel/leher terminal secara positif tanpa terpengaruh lubang atau oli.',
    pros: [
      'Cengkeraman mekanis paling stabil — kebal terhadap oli stamping & lubang ring terminal',
      'Aman dipakai pada akselerasi tinggi Delta Yaskawa MPP3S tanpa terminal tergelincir',
    ],
    cons: [
      'Aktuasi katup pneumatik lebih lambat (44 ms) dibanding micro-vacuum',
      'Tekanan udara yang tidak teregulasi dapat menggepengkan ferrule tembaga berdinding tipis',
      'Butuh ruang bebas samping ±14 mm di dalam die press',
    ],
  },
  'servo-finger': {
    id: 'servo-finger',
    name: 'Electric Servo Micro-Gripper (Force Control)',
    shortName: 'Servo Micro-Grip',
    principle: 'Closed-Loop Electric Servo Finger',
    actuationMs: 34,
    releaseMs: 25,
    massKg: 0.42,
    batchCapacity: 1,
    oilTolerance: 0.98,
    holeTolerance: 0.99,
    softCopperSafe: true,
    requiresFerrous: false,
    dieClearanceMm: 12,
    estimatedCostUsd: 2900,
    description:
      'Gripper elektrik dengan kontrol gaya & posisi terprogram (0.5–15 N), menjaga bentuk micro-terminal tembaga lunak tetap presisi.',
    pros: [
      'Kontrol gaya presisi mencegah deformasi pada ferrule tembaga lunak',
      'Verifikasi grip otomatis melalui encoder posisi (mendeteksi part hilang/nyangkut)',
      'Kebal oli stamping dan variasi lubang terminal',
    ],
    cons: [
      'Biaya EOAT paling mahal (~$2,900)',
      'Bobot 0.42 kg agak mengurangi margin dinamika pada Cobot UR3/Delta',
    ],
  },
  'dual-vacuum': {
    id: 'dual-vacuum',
    name: 'Dual-Tip Micro Vacuum Manifold (2× Pick)',
    shortName: 'Dual-Vacuum 2×',
    principle: '2-Channel Independent Venturi Manifold',
    actuationMs: 24,
    releaseMs: 16,
    massKg: 0.85,
    batchCapacity: 2,
    oilTolerance: 0.76,
    holeTolerance: 0.68,
    softCopperSafe: true,
    requiresFerrous: false,
    dieClearanceMm: 18,
    estimatedCostUsd: 1650,
    description:
      'Kepala vakum ganda yang memindahkan 2 terminal sekaligus dalam satu siklus gerak (optimal untuk Cobot Yaskawa HC10 payload 10 kg).',
    pros: [
      'Menggandakan kapasitas transfer (2 part/siklus) untuk meningkatkan PPM total',
      'Sangat efektif dipasangkan dengan Cobot Yaskawa HC10 (10 kg payload)',
    ],
    cons: [
      'Bobot manifold 0.85 kg membebani Delta (2 kg) dan Cobot UR3 (3 kg) saat gerak cepat',
      'Memerlukan jarak pitch terminal yang seragam pada nest pengambilan',
    ],
  },
  magnetic: {
    id: 'magnetic',
    name: 'Micro Electromagnetic Gripper',
    shortName: 'Electromagnetic',
    principle: 'Switchable Permanent/Electro Magnet',
    actuationMs: 16,
    releaseMs: 14,
    massKg: 0.28,
    batchCapacity: 1,
    oilTolerance: 0.95,
    holeTolerance: 0.98,
    softCopperSafe: true,
    requiresFerrous: true,
    dieClearanceMm: 6,
    estimatedCostUsd: 1100,
    description:
      'Gripper magnetik cepat untuk komponen feromagnetik. Penting: tidak berfungsi pada terminal tembaga/kuningan murni (non-ferrous).',
    pros: [
      'Sangat cepat (16 ms) dan kebal terhadap oli serta lubang ring terminal',
      'Tidak membutuhkan suplai udara tekan (kompresor)',
    ],
    cons: [
      'TIDAK BERFUNGSI pada solderless terminal Tembaga/Kuningan standar (non-ferrous)',
      'Hanya efektif untuk terminal berbahan Baja Berlapis Nikel (Nickel-Clad Steel)',
      'Risiko magnetisasi sisa membuat serpihan logam kecil menempel',
    ],
  },
};

export const TERMINALS: Record<TerminalId, TerminalSpec> = {
  'ring-m3': {
    id: 'ring-m3',
    name: 'Ring Terminal M3',
    dimensionsMm: '7.5 × 4.2 × 0.7 mm',
    lengthMm: 7.5,
    widthMm: 4.2,
    massGrams: 0.55,
    hasCenterHole: true,
    flatContactAreaRatio: 0.52,
    crushSensitivity: 0.25,
    description:
      'Terminal cincin kecil dengan lubang baut M3 di tengah. Area datar terbatas untuk suction cup sehingga butuh nozzle mikro presisi.',
  },
  'spade-62': {
    id: 'spade-62',
    name: 'Spade / Fork Terminal',
    dimensionsMm: '6.2 × 3.8 × 0.6 mm',
    lengthMm: 6.2,
    widthMm: 3.8,
    massGrams: 0.48,
    hasCenterHole: false,
    flatContactAreaRatio: 0.78,
    crushSensitivity: 0.35,
    description:
      'Terminal garpu dengan lidah datar cukup lebar pada bagian pangkal, cocok untuk vacuum maupun 2-jaw gripper.',
  },
  'ferrule-pin': {
    id: 'ferrule-pin',
    name: 'Pin / Ferrule Micro Terminal',
    dimensionsMm: '8.0 × 2.4 × 2.4 mm',
    lengthMm: 8.0,
    widthMm: 2.4,
    massGrams: 0.38,
    hasCenterHole: false,
    flatContactAreaRatio: 0.28,
    crushSensitivity: 0.82,
    description:
      'Terminal silinder berdinding sangat tipis (Ø2.4 mm). Sulit dihisap vacuum karena melengkung, dan mudah penyok jika gaya jepit terlalu keras.',
  },
};

export const PRESS_STATIONS_META = [
  { id: 0, name: 'PRESS 01', operation: 'Blanking & Piercing', tonnage: 45, xWorld: -420, yWorld: -110 },
  { id: 1, name: 'PRESS 02', operation: 'Forming & Bending', tonnage: 25, xWorld: 0, yWorld: -110 },
  { id: 2, name: 'PRESS 03', operation: 'Cutoff & Coining', tonnage: 15, xWorld: 420, yWorld: -110 },
];

export const OUTPUT_TRAY_POS = { xWorld: 420, yWorld: 265 };

export function computeCycleBreakdown(config: SimConfig): CycleBreakdown {
  const robot = ROBOTS[config.robotId];
  const gripper = GRIPPERS[config.gripperId];
  const terminal = TERMINALS[config.terminalId];

  // Effective safety & TCP speed
  const isCollabActive = config.safetyMode === 'collaborative' && robot.supportsCollaborative;
  const baseTcp = isCollabActive ? robot.maxTcpCollaborativeMmS : robot.maxTcpHighSpeedMmS;

  // Payload inertia factor (heavy gripper slows lighter robots)
  const payloadRatio = Math.min(1, gripper.massKg / robot.payloadKg);
  const payloadSpeedFactor = 1 - payloadRatio * 0.22;
  const effectiveTcpMmS = Math.round(baseTcp * payloadSpeedFactor);

  // Average transfer distance per cycle depending on line mode
  // Sequential: average inter-press hop is ~420 mm + vertical Z strokes (2 * 140 mm)
  // Parallel conveyor: pick from press nest to central conveyor (~340 mm + vertical Z strokes)
  const horizontalDistMm = config.lineMode === 'sequential' ? 420 : 350;
  const verticalDistMm = 260; // approach + retract twice
  const totalPathMm = horizontalDistMm * 1.9 + verticalDistMm; // round trip

  // Motion time with accel/decel overhead
  const accelPenaltyMs = Math.round(340 / Math.sqrt(robot.maxAccelG));
  const travelMs = Math.round((totalPathMm / effectiveTcpMmS) * 1000) + accelPenaltyMs;

  const actuationMs = gripper.actuationMs + gripper.releaseMs + 28; // settle + sensor verify

  // Rail shift penalty only for Cobot UR3 when spanning 3 presses
  const railShiftMs = robot.needsLinearRailFor3Presses ? robot.railShiftPenaltyMs : 0;

  // Press cycle interval
  const pressPeriodMs = Math.round(60000 / config.pressSpm);

  // Raw robot cycle before press sync wait
  const rawRobotCycleMs = travelMs + actuationMs + railShiftMs;

  // In parallel mode, 3 presses feed parts simultaneously -> effective arrival period is pressPeriodMs / 3
  const effectiveSupplyPeriodMs =
    config.lineMode === 'parallel-conveyor' ? pressPeriodMs / 3 : pressPeriodMs;

  const pressSyncWaitMs =
    rawRobotCycleMs < effectiveSupplyPeriodMs
      ? Math.round(effectiveSupplyPeriodMs - rawRobotCycleMs)
      : Math.round(Math.min(140, pressPeriodMs * 0.08));

  const totalCycleMs = rawRobotCycleMs + pressSyncWaitMs;

  const partsPerCycle =
    config.gripperId === 'dual-vacuum' && config.lineMode === 'parallel-conveyor' ? 2 : 1;

  // Magnetic gripper fails on non-ferrous terminals
  const magneticIncompatible =
    gripper.requiresFerrous && config.material === 'copper-brass';

  // Drop risk model (%)
  let dropRisk = 0.2;
  if (magneticIncompatible) {
    dropRisk = 100;
  } else {
    const holePenalty = terminal.hasCenterHole ? (1 - gripper.holeTolerance) * 14 : 0;
    const flatPenalty =
      config.gripperId.includes('vacuum') ? (1 - terminal.flatContactAreaRatio) * 11 : 0;
    const oilAccelPenalty =
      (1 - gripper.oilTolerance) * (robot.maxAccelG / 2.2) * 4.5;
    const deltaDiePenalty =
      config.robotId === 'delta' && config.lineMode === 'sequential' ? 2.4 : 0;
    dropRisk = Math.min(48, Math.max(0.15, Number((0.2 + holePenalty + flatPenalty + oilAccelPenalty + deltaDiePenalty).toFixed(2))));
  }

  const theoreticalPpm = (60000 / totalCycleMs) * partsPerCycle;
  // Line output cannot exceed press capacity in sequential mode or 3x press in parallel mode
  const maxLinePpm =
    config.lineMode === 'sequential' ? config.pressSpm : config.pressSpm * 3;
  const effectivePpm = magneticIncompatible
    ? 0
    : Number((Math.min(theoreticalPpm, maxLinePpm) * (1 - dropRisk / 100)).toFixed(1));

  const pressUtilizationPct = Math.min(
    100,
    Math.round((effectivePpm / maxLinePpm) * 100)
  );

  const energyWhPer1kParts =
    effectivePpm > 0
      ? Number(((robot.powerWattsAvg * (1000 / (effectivePpm * 60)))).toFixed(1))
      : 0;

  // Engineering alerts
  const alerts: EngineeringAlert[] = [];

  if (magneticIncompatible) {
    alerts.push({
      level: 'error',
      title: 'Gripper Magnetik Tidak Kompatibel (Non-Ferrous)',
      detail:
        'Solderless terminal Tembaga/Kuningan bersifat non-magnetik. Gunakan Vacuum/2-Jaw/Servo Gripper, atau ubah material terminal ke Nickel-Clad Steel.',
    });
  }

  if (config.robotId === 'ur3') {
    alerts.push({
      level: 'warning',
      title: 'Cobot UR3 Butuh 7th-Axis Linear Rail untuk 3 Mesin Press',
      detail: `Reach Cobot UR3 hanya 500 mm, sedangkan bentang 3 press mencapai ~840 mm. Simulasi menambahkan linear slider rail (+${railShiftMs} ms/siklus).`,
    });
  }

  if (config.robotId === 'delta' && config.lineMode === 'sequential') {
    alerts.push({
      level: 'warning',
      title: 'Akses Die Press Terbatas untuk Robot Delta 4-Axis',
      detail:
        'Robot Delta tidak memiliki orientasi pergelangan 6-axis untuk masuk ke rongga die samping; paling optimal pada mode Parallel Take-Out ke Conveyor.',
    });
  }

  if (config.robotId === 'delta' && config.safetyMode === 'collaborative') {
    alerts.push({
      level: 'info',
      title: 'Delta Yaskawa MPP3S Otomatis Berjalan di Mode Fenced High-Speed',
      detail:
        'Robot Delta berakselerasi hingga 9.5G dan tidak mendukung operasi kolaboratif tanpa pagar pengaman / light curtain.',
    });
  }

  if (config.gripperId === 'parallel-jaw' && !gripper.softCopperSafe && terminal.crushSensitivity > 0.6) {
    alerts.push({
      level: 'warning',
      title: 'Risiko Deformasi Pin/Ferrule Dinding Tipis',
      detail:
        'Pneumatic 2-Jaw dapat menjepit terlalu keras pada ferrule Ø2.4 mm. Pertimbangkan Electric Servo Micro-Gripper dengan force control.',
    });
  }

  if (
    config.gripperId.includes('vacuum') &&
    (config.terminalId === 'ferrule-pin' || config.terminalId === 'ring-m3')
  ) {
    alerts.push({
      level: 'info',
      title:
        config.terminalId === 'ring-m3'
          ? 'Perhatian Celah Lubang Ring M3 pada Vacuum'
          : 'Permukaan Silinder Ferrule Kurang Optimal untuk Vacuum',
      detail:
        config.terminalId === 'ring-m3'
          ? 'Pastikan micro-nozzle Ø2.5 mm mendarat pada lidah pangkal terminal agar vakum tidak bocor lewat lubang M3.'
          : 'Permukaan silinder Ø2.4 mm mengurangi kontak cup vakum; gripper 2-jaw atau servo finger memberi retensi lebih stabil.',
    });
  }

  if (config.robotId === 'cr10' && config.gripperId === 'dual-vacuum' && config.lineMode === 'parallel-conveyor') {
    alerts.push({
      level: 'success',
      title: 'Kombinasi Optimal Multi-Press + Dual Pick',
      detail:
        'Payload 10 kg & reach 1.200 mm Cobot Yaskawa HC10 menopang Dual-Vacuum Manifold untuk mengambil 2 terminal per siklus tanpa rail tambahan.',
    });
  }

  if (config.gripperId === 'dual-vacuum' && config.lineMode === 'sequential') {
    alerts.push({
      level: 'info',
      title: 'Dual-Vacuum Beroperasi 1× Pick pada Mode Sekuensial',
      detail:
        'Karena transfer antar-press memindahkan 1 part per step die, kapasitas ganda Dual-Vacuum aktif maksimal pada mode Parallel Conveyor.',
    });
  }

  return {
    travelMs,
    actuationMs,
    pressSyncWaitMs,
    railShiftMs,
    totalCycleMs,
    partsPerCycle,
    effectivePpm,
    dropRiskPercent: dropRisk,
    effectiveTcpMmS,
    payloadUtilizationPct: Math.round((gripper.massKg / robot.payloadKg) * 100),
    pressUtilizationPct,
    energyWhPer1kParts,
    alerts,
  };
}

export function getBestRecommendation(
  lineMode: LineMode,
  terminalId: TerminalId,
  material: TerminalMaterial,
  pressSpm: number,
  safetyMode: SafetyMode
): { robotId: RobotId; gripperId: GripperId; reason: string } {
  if (lineMode === 'parallel-conveyor' && pressSpm >= 55 && safetyMode === 'fenced-highspeed') {
    const gripperId: GripperId =
      terminalId === 'ferrule-pin' ? 'servo-finger' : 'parallel-jaw';
    return {
      robotId: 'delta',
      gripperId,
      reason: `Pada kecepatan press tinggi (${pressSpm} SPM) mode parallel take-out berpagar, Delta Yaskawa MPP3S dengan ${GRIPPERS[gripperId].shortName} memberi throughput tertinggi tanpa slip oli.`,
    };
  }
  if (lineMode === 'sequential') {
    const gripperId: GripperId =
      terminalId === 'ferrule-pin'
        ? 'servo-finger'
        : terminalId === 'ring-m3'
        ? 'parallel-jaw'
        : 'micro-vacuum';
    return {
      robotId: 'cr10',
      gripperId,
      reason: `Untuk transfer sekuensial antar 3 mesin press, Cobot Yaskawa HC10 menjangkau seluruh lini (1.200 mm) tanpa linear rail dan ${GRIPPERS[gripperId].shortName} menjaga posisi micro-terminal tetap presisi.`,
    };
  }
  const gripperId: GripperId =
    material === 'nickel-steel' ? 'magnetic' : 'dual-vacuum';
  return {
    robotId: 'cr10',
    gripperId,
    reason: `Cobot Yaskawa HC10 + ${GRIPPERS[gripperId].shortName} menyeimbangkan jangkauan 3 mesin press, fleksibilitas kolaboratif, dan kapasitas payload 10 kg.`,
  };
}
