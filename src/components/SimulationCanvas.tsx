import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  OUTPUT_TRAY_POS,
  PRESS_STATIONS_META,
  ROBOTS,
} from '../data/engineeringData';
import { LiveSimState, RobotId, SimConfig } from '../types/simulation';
import { createPaletteMaterials, PaletteMaterials } from '../three/materials';
import {
  createCR10RobotMesh,
  createDeltaRobotMesh,
  createEoatMesh,
  createPressMachineMesh,
  createTerminalMesh,
  createUR3RobotMesh,
  EoatHandle,
  PressMeshHandle,
  RobotRigHandle,
  worldToThree,
} from '../three/models';
import { renderMacroCamOverlay } from '../three/macroCam';

interface SimulationCanvasProps {
  config: SimConfig;
  simState: LiveSimState;
  compact?: boolean;
  labelOverride?: string;
}

type CameraPreset = 'iso' | 'front' | 'top' | 'macro';

interface SceneObjects {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  mats: PaletteMaterials;
  pressHandles: PressMeshHandle[];
  robots: Record<RobotId, RobotRigHandle>;
  fenceGroup: THREE.Group;
  conveyorBeltExt: THREE.Mesh;
  outputPartsGroup: THREE.Group;
  eoatHandle: EoatHandle | null;
  eoatKey: string;
  heldGroup: THREE.Group;
  heldKey: string;
  pressPartKeys: string[];
  outputPartCountKey: string;
}

function createSafetyFence(mats: PaletteMaterials): THREE.Group {
  const g = new THREE.Group();
  const corners: [number, number][] = [
    [-6.1, -2.6],
    [6.1, -2.6],
    [6.1, 3.45],
    [-6.1, 3.45],
  ];

  // Yellow safety posts at corners and midpoints
  const postGeo = new THREE.BoxGeometry(0.11, 1.9, 0.11);
  const postPts: [number, number][] = [
    ...corners,
    [0, -2.6],
    [-3.05, 3.45],
    [3.05, 3.45],
    [-6.1, 0.42],
    [6.1, 0.42],
  ];
  for (const [px, pz] of postPts) {
    const post = new THREE.Mesh(postGeo, mats.safetyYellow);
    post.position.set(px, 0.95, pz);
    g.add(post);
  }

  // Translucent Lexan safety panels
  const sides: { len: number; pos: [number, number, number]; rotY: number }[] = [
    { len: 12.2, pos: [0, 0.95, -2.6], rotY: 0 },
    { len: 12.2, pos: [0, 0.95, 3.45], rotY: 0 },
    { len: 6.05, pos: [-6.1, 0.95, 0.425], rotY: Math.PI / 2 },
    { len: 6.05, pos: [6.1, 0.95, 0.425], rotY: Math.PI / 2 },
  ];
  for (const s of sides) {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(s.len, 1.65),
      mats.fenceGlass
    );
    panel.position.set(...s.pos);
    panel.rotation.y = s.rotY;
    g.add(panel);
  }
  return g;
}

export const SimulationCanvas: React.FC<SimulationCanvasProps> = ({
  config,
  simState,
  compact = false,
  labelOverride,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const macroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneObjRef = useRef<SceneObjects | null>(null);
  const [preset, setPreset] = useState<CameraPreset>('iso');

  const configRef = useRef(config);
  configRef.current = config;
  const simStateRef = useRef(simState);
  simStateRef.current = simState;

  // Apply Camera Preset
  const applyPreset = (nextPreset: CameraPreset) => {
    setPreset(nextPreset);
    const obj = sceneObjRef.current;
    if (!obj) return;
    const { camera, controls } = obj;
    if (nextPreset === 'iso') {
      camera.position.set(6.4, 5.4, 7.6);
      controls.target.set(0, 1.2, 0.1);
    } else if (nextPreset === 'front') {
      camera.position.set(0, 2.7, 9.4);
      controls.target.set(0, 1.3, 0);
    } else if (nextPreset === 'top') {
      camera.position.set(0, 10.6, 0.8);
      controls.target.set(0, 0.5, 0.2);
    } else {
      // Macro focus on center press die & EOAT
      const st = simStateRef.current;
      const p = worldToThree(st.robotX, st.robotY, Math.min(st.robotZ, 120));
      camera.position.set(p.x + 1.6, p.y + 1.35, p.z + 2.15);
      controls.target.set(p.x, Math.max(0.55, p.y - 0.15), p.z);
    }
    controls.update();
  };

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(220, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b14);
    scene.fog = new THREE.FogExp2(0x070b14, 0.028);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    if (compact) {
      camera.position.set(6.8, 5.8, 8.2);
    } else {
      camera.position.set(6.4, 5.4, 7.6);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.8;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.set(0, 1.2, 0.1);
    controls.update();

    // Industrial Lighting Setup
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(7, 12, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.75);
    rimLight.position.set(-8, 6, -6);
    scene.add(rimLight);

    const mats = createPaletteMaterials();

    // Factory Floor + Precision Grid
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 24),
      new THREE.MeshStandardMaterial({
        color: 0x0b1220,
        metalness: 0.25,
        roughness: 0.78,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(24, 24, 0x1e293b, 0x131d31);
    grid.position.y = 0.005;
    scene.add(grid);

    // Build 3 Stamping Presses
    const pressHandles = PRESS_STATIONS_META.map((m) => {
      const ph = createPressMachineMesh(m.id, m.tonnage, m.xWorld, m.yWorld, mats);
      scene.add(ph.group);
      return ph;
    });

    // Output QC Indexing Tray & Parallel Conveyor at 800mm Passline Height (Y = 0.80)
    const trayWorld = worldToThree(OUTPUT_TRAY_POS.xWorld, OUTPUT_TRAY_POS.yWorld, 0);
    const trayStand = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 0.72, 1.05),
      mats.darkSteel
    );
    trayStand.position.set(trayWorld.x, 0.36, trayWorld.z);
    trayStand.castShadow = true;
    trayStand.receiveShadow = true;
    scene.add(trayStand);

    const trayBorder = new THREE.Mesh(
      new THREE.BoxGeometry(2.45, 0.04, 0.95),
      mats.ledGreen
    );
    trayBorder.position.set(trayWorld.x, 0.75, trayWorld.z);
    scene.add(trayBorder);

    const traySurface = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.06, 0.85),
      mats.conveyorBelt
    );
    traySurface.position.set(trayWorld.x, 0.77, trayWorld.z);
    traySurface.receiveShadow = true;
    scene.add(traySurface);

    const conveyorBeltExt = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.14, 0.78),
      mats.conveyorBelt
    );
    conveyorBeltExt.position.set(0.3, 0.73, trayWorld.z);
    conveyorBeltExt.receiveShadow = true;
    scene.add(conveyorBeltExt);

    const outputPartsGroup = new THREE.Group();
    scene.add(outputPartsGroup);

    // Build 3 Robots
    const robots: Record<RobotId, RobotRigHandle> = {
      ur3: createUR3RobotMesh(mats),
      cr10: createCR10RobotMesh(mats),
      delta: createDeltaRobotMesh(mats),
    };
    scene.add(robots.ur3.group);
    scene.add(robots.cr10.group);
    scene.add(robots.delta.group);

    // Safety Fence
    const fenceGroup = createSafetyFence(mats);
    scene.add(fenceGroup);

    const heldGroup = new THREE.Group();
    heldGroup.position.set(0, -0.42, 0);

    sceneObjRef.current = {
      renderer,
      scene,
      camera,
      controls,
      mats,
      pressHandles,
      robots,
      fenceGroup,
      conveyorBeltExt,
      outputPartsGroup,
      eoatHandle: null,
      eoatKey: '',
      heldGroup,
      heldKey: '',
      pressPartKeys: ['', '', ''],
      outputPartCountKey: '',
    };

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(260, Math.round(entry.contentRect.width));
        const h = Math.max(200, Math.round(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const renderLoop = () => {
      const obj = sceneObjRef.current;
      if (obj) {
        const cfg = configRef.current;
        const st = simStateRef.current;

        // Toggle visible robot
        obj.robots.ur3.group.visible = cfg.robotId === 'ur3';
        obj.robots.cr10.group.visible = cfg.robotId === 'cr10';
        obj.robots.delta.group.visible = cfg.robotId === 'delta';

        const activeRig = obj.robots[cfg.robotId];

        // Rebuild EOAT if robot or gripper changed
        const nextEoatKey = `${cfg.robotId}:${cfg.gripperId}`;
        if (obj.eoatKey !== nextEoatKey) {
          if (obj.eoatHandle) {
            obj.eoatHandle.group.removeFromParent();
          }
          const newEoat = createEoatMesh(cfg.gripperId, obj.mats);
          activeRig.eoatMount.add(newEoat.group);
          newEoat.group.add(obj.heldGroup);
          obj.eoatHandle = newEoat;
          obj.eoatKey = nextEoatKey;
        }

        // Rebuild held micro-terminal mesh if holding/type/material changed
        const nextHeldKey = `${st.holdingCount}:${cfg.terminalId}:${cfg.material}:${st.holdingFailedDrop}`;
        if (obj.heldKey !== nextHeldKey) {
          obj.heldGroup.clear();
          if (st.holdingCount > 0) {
            const m1 = createTerminalMesh(cfg.terminalId, cfg.material, obj.mats, 1.5);
            obj.heldGroup.add(m1);
            if (st.holdingCount > 1) {
              const m2 = createTerminalMesh(cfg.terminalId, cfg.material, obj.mats, 1.5);
              m2.position.x = 0.28;
              obj.heldGroup.add(m2);
            }
          }
          obj.heldKey = nextHeldKey;
        }

        // Update EOAT jaw/suction state & Robot 3D IK pose
        obj.eoatHandle?.update(st.gripperClosed, st.vacuumActive);
        activeRig.updatePose(st.robotX, st.robotY, st.robotZ, st.railOffsetX);

        // Update Safety Fence & Conveyor mode
        obj.fenceGroup.visible =
          cfg.safetyMode === 'fenced-highspeed' || cfg.robotId === 'delta';
        obj.conveyorBeltExt.visible = cfg.lineMode === 'parallel-conveyor';

        // Update 3 Presses (ram height, LED color, waiting micro-terminals)
        for (let i = 0; i < 3; i++) {
          const pState = st.presses[i];
          const pMesh = obj.pressHandles[i];
          const stroke = Math.sin(pState.ramPhase * Math.PI) * 0.92;
          pMesh.ramGroup.position.y = 2.25 - stroke;
          pMesh.statusLed.material =
            pState.ramPhase > 0.3 && pState.ramPhase < 0.7
              ? obj.mats.ledAmber
              : obj.mats.ledGreen;

          const pKey = `${pState.partsWaitingCount}:${cfg.terminalId}:${cfg.material}`;
          if (obj.pressPartKeys[i] !== pKey) {
            pMesh.partSlots.clear();
            for (let k = 0; k < pState.partsWaitingCount; k++) {
              const term = createTerminalMesh(
                cfg.terminalId,
                cfg.material,
                obj.mats,
                1.45
              );
              term.position.x = (k - (pState.partsWaitingCount - 1) / 2) * 0.22;
              pMesh.partSlots.add(term);
            }
            obj.pressPartKeys[i] = pKey;
          }
        }

        // Sync Output Tray Terminals
        const lastOut = st.outputParts[st.outputParts.length - 1];
        const outKey = `${st.outputParts.length}:${lastOut?.id ?? 0}:${cfg.terminalId}:${cfg.material}`;
        if (obj.outputPartCountKey !== outKey) {
          obj.outputPartsGroup.clear();
          for (const part of st.outputParts) {
            const m = createTerminalMesh(part.terminalId, part.material, obj.mats, 1.3);
            const wp = worldToThree(part.x, part.y, 80);
            m.position.set(wp.x, wp.y, wp.z);
            if (part.status === 'dropped') {
              m.rotation.z = 0.45;
              m.position.y = 0.03;
            }
            obj.outputPartsGroup.add(m);
          }
          obj.outputPartCountKey = outKey;
        }

        obj.controls.update();
        obj.renderer.render(obj.scene, obj.camera);

        // Update 2D Macro-Cam Overlay if present
        if (macroCanvasRef.current) {
          renderMacroCamOverlay(macroCanvasRef.current, cfg, st);
        }
      }

      rafId = requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneObjRef.current = null;
    };
  }, [compact]);

  const robotSpec = ROBOTS[config.robotId];

  return (
    <div className="sim-3d-root">
      <div ref={containerRef} className="sim-3d-mount" />

      {/* Top-Left 3D Telemetry HUD */}
      <div className={`hud-badge ${compact ? 'compact' : ''}`}>
        <div className="hud-title" style={{ color: robotSpec.accentColor }}>
          {labelOverride ?? robotSpec.shortName}
        </div>
        <div className="hud-sub">
          {simState.phase} • TCP ({Math.round(simState.robotX)}, {Math.round(simState.robotY)},{' '}
          {Math.round(simState.robotZ)}) mm
        </div>
      </div>

      {/* Top-Right 4x Macro-Cam PIP Overlay (Single View) */}
      {!compact && (
        <div className="macro-cam-card">
          <canvas ref={macroCanvasRef} width={212} height={124} />
        </div>
      )}

      {/* Bottom Camera Controls & Orbit Hint */}
      {!compact ? (
        <div className="cam-toolbar">
          <div className="cam-presets">
            {(
              [
                { id: 'iso', label: '3D Isometrik' },
                { id: 'front', label: 'Tampak Depan' },
                { id: 'top', label: 'Tampak Atas' },
                { id: 'macro', label: 'Fokus EOAT' },
              ] as { id: CameraPreset; label: string }[]
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                className={`cam-btn ${preset === btn.id ? 'active' : ''}`}
                onClick={() => applyPreset(btn.id)}
              >
                {btn.label}
              </button>
            ))}
          </div>
          <span className="cam-hint">Drag: Putar 3D • Scroll: Zoom • Klik kanan: Geser</span>
        </div>
      ) : (
        <div className="cam-hint-compact">Drag untuk putar 3D • Scroll zoom</div>
      )}
    </div>
  );
};
