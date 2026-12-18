import * as THREE from 'three';

export interface PaletteMaterials {
  darkSteel: THREE.MeshStandardMaterial;
  castIron: THREE.MeshStandardMaterial;
  machinedAlum: THREE.MeshStandardMaterial;
  brushedSilver: THREE.MeshStandardMaterial;
  urBlue: THREE.MeshStandardMaterial;
  urDarkRing: THREE.MeshStandardMaterial;
  yaskawaWhite: THREE.MeshStandardMaterial;
  yaskawaBlue: THREE.MeshStandardMaterial;
  deltaAmber: THREE.MeshStandardMaterial;
  carbonRod: THREE.MeshStandardMaterial;
  safetyYellow: THREE.MeshStandardMaterial;
  pressBlue: THREE.MeshStandardMaterial;
  copperBrass: THREE.MeshStandardMaterial;
  nickelSteel: THREE.MeshStandardMaterial;
  ferruleCollar: THREE.MeshStandardMaterial;
  conveyorBelt: THREE.MeshStandardMaterial;
  ledGreen: THREE.MeshStandardMaterial;
  ledAmber: THREE.MeshStandardMaterial;
  ledCyan: THREE.MeshStandardMaterial;
  ledRed: THREE.MeshStandardMaterial;
  fenceGlass: THREE.MeshStandardMaterial;
  suctionBlue: THREE.MeshStandardMaterial;
}

export function createPaletteMaterials(): PaletteMaterials {
  return {
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.72,
      roughness: 0.38,
    }),
    castIron: new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.65,
      roughness: 0.55,
    }),
    machinedAlum: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.85,
      roughness: 0.25,
    }),
    brushedSilver: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.78,
      roughness: 0.28,
    }),
    urBlue: new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      metalness: 0.35,
      roughness: 0.32,
    }),
    urDarkRing: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.3,
      roughness: 0.6,
    }),
    yaskawaWhite: new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      metalness: 0.22,
      roughness: 0.26,
    }),
    yaskawaBlue: new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      metalness: 0.35,
      roughness: 0.3,
    }),
    deltaAmber: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.38,
      roughness: 0.3,
    }),
    carbonRod: new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      metalness: 0.45,
      roughness: 0.45,
    }),
    safetyYellow: new THREE.MeshStandardMaterial({
      color: 0xeab308,
      metalness: 0.3,
      roughness: 0.38,
    }),
    pressBlue: new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      metalness: 0.5,
      roughness: 0.42,
    }),
    copperBrass: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.88,
      roughness: 0.22,
    }),
    nickelSteel: new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      metalness: 0.9,
      roughness: 0.2,
    }),
    ferruleCollar: new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      metalness: 0.1,
      roughness: 0.4,
    }),
    conveyorBelt: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.15,
      roughness: 0.82,
    }),
    ledGreen: new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    }),
    ledAmber: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    }),
    ledCyan: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.0,
      roughness: 0.2,
    }),
    ledRed: new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    }),
    fenceGlass: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.08,
      roughness: 0.1,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    suctionBlue: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.15,
      roughness: 0.35,
    }),
  };
}
