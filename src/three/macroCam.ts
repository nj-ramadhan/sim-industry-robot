import { GRIPPERS, TERMINALS } from '../data/engineeringData';
import {
  GripperId,
  LiveSimState,
  SimConfig,
  TerminalId,
  TerminalMaterial,
} from '../types/simulation';

function drawMiniTerminal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  terminalId: TerminalId,
  material: TerminalMaterial,
  pxScale: number,
  status: 'ok' | 'dropped' | 'deformed' = 'ok'
) {
  ctx.save();
  ctx.translate(x, y);
  const fillMain = material === 'copper-brass' ? '#f59e0b' : '#cbd5e1';
  const strokeMain =
    status === 'dropped'
      ? '#ef4444'
      : status === 'deformed'
      ? '#fb7185'
      : material === 'copper-brass'
      ? '#b45309'
      : '#64748b';

  ctx.fillStyle = fillMain;
  ctx.strokeStyle = strokeMain;
  ctx.lineWidth = Math.max(1, 0.9 * pxScale);

  if (terminalId === 'ring-m3') {
    ctx.beginPath();
    ctx.rect(-5 * pxScale, -1.5 * pxScale, 5 * pxScale, 3 * pxScale);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(2.5 * pxScale, 0, 3.2 * pxScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(2.5 * pxScale, 0, 1.3 * pxScale, 0, Math.PI * 2);
    ctx.fill();
  } else if (terminalId === 'spade-62') {
    ctx.beginPath();
    ctx.rect(-5 * pxScale, -1.4 * pxScale, 4.5 * pxScale, 2.8 * pxScale);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-0.5 * pxScale, -2.8 * pxScale);
    ctx.lineTo(4.5 * pxScale, -2.8 * pxScale);
    ctx.lineTo(4.5 * pxScale, -1.3 * pxScale);
    ctx.lineTo(1.2 * pxScale, -1.3 * pxScale);
    ctx.lineTo(1.2 * pxScale, 1.3 * pxScale);
    ctx.lineTo(4.5 * pxScale, 1.3 * pxScale);
    ctx.lineTo(4.5 * pxScale, 2.8 * pxScale);
    ctx.lineTo(-0.5 * pxScale, 2.8 * pxScale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    const rx = status === 'deformed' ? 0.65 : 1;
    ctx.scale(1, rx);
    ctx.beginPath();
    ctx.roundRect(
      -5.5 * pxScale,
      -1.6 * pxScale,
      11 * pxScale,
      3.2 * pxScale,
      1.2 * pxScale
    );
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.rect(-5.5 * pxScale, -2.1 * pxScale, 3 * pxScale, 4.2 * pxScale);
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
  }
  ctx.restore();
}

function drawMagnifiedGripper(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  gripperId: GripperId,
  closed: boolean,
  vacuumActive: boolean
) {
  ctx.save();
  if (gripperId === 'micro-vacuum' || gripperId === 'dual-vacuum') {
    const offsets = gripperId === 'dual-vacuum' ? [-18, 18] : [0];
    if (gripperId === 'dual-vacuum') {
      ctx.fillStyle = '#475569';
      ctx.fillRect(x - 24, y - 24, 48, 8);
    }
    for (const ox of offsets) {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(x + ox - 3, y - 16, 6, 13);
      ctx.fillStyle = vacuumActive ? '#38bdf8' : '#0284c7';
      ctx.beginPath();
      ctx.moveTo(x + ox - 5, y - 3);
      ctx.lineTo(x + ox + 5, y - 3);
      ctx.lineTo(x + ox + 8, y + 4);
      ctx.lineTo(x + ox - 8, y + 4);
      ctx.closePath();
      ctx.fill();
      if (vacuumActive) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(x + ox, y + 6, 7, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (gripperId === 'parallel-jaw' || gripperId === 'servo-finger') {
    const isServo = gripperId === 'servo-finger';
    ctx.fillStyle = isServo ? '#334155' : '#475569';
    ctx.strokeStyle = isServo ? '#38bdf8' : '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x - 16, y - 22, 32, 13, 3);
    ctx.fill();
    ctx.stroke();

    const gap = closed ? 6 : 14;
    ctx.fillStyle = isServo ? '#38bdf8' : '#cbd5e1';
    ctx.fillRect(x - gap - 4, y - 9, 4, 17);
    ctx.fillRect(x + gap, y - 9, 4, 17);
  } else {
    ctx.fillStyle = '#334155';
    ctx.fillRect(x - 10, y - 20, 20, 14);
    ctx.fillStyle = vacuumActive ? '#f59e0b' : '#64748b';
    ctx.fillRect(x - 12, y - 6, 24, 8);
    if (vacuumActive) {
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.8)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(x, y + 5, 10, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function renderMacroCamOverlay(
  canvas: HTMLCanvasElement,
  config: SimConfig,
  simState: LiveSimState
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
  ctx.fillRect(0, 0, w, h);

  // Header
  ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
  ctx.fillRect(0, 0, w, 24);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(12, 12, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 10.5px "JetBrains Mono", monospace';
  ctx.fillText('EOAT MACRO-CAM (4×)', 22, 15.5);

  const cx = w / 2;
  const cy = 74;

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(12, cy);
  ctx.lineTo(w - 12, cy);
  ctx.moveTo(cx, 28);
  ctx.lineTo(cx, h - 18);
  ctx.stroke();
  ctx.setLineDash([]);

  const tipY = simState.gripperClosed ? cy - 6 : cy - 18;
  drawMagnifiedGripper(
    ctx,
    cx,
    tipY,
    config.gripperId,
    simState.gripperClosed,
    simState.vacuumActive
  );

  const showPart =
    simState.holdingCount > 0 ||
    simState.phase === 'DESCEND_PICK' ||
    simState.phase === 'GRIP_ACTUATE';

  if (showPart) {
    const partY = simState.holdingCount > 0 ? tipY + 11 : cy + 12;
    drawMiniTerminal(
      ctx,
      cx,
      partY,
      config.terminalId,
      config.material,
      3.0,
      simState.holdingFailedDrop ? 'dropped' : 'ok'
    );
    if (config.gripperId === 'dual-vacuum' && simState.holdingCount > 1) {
      drawMiniTerminal(ctx, cx + 34, partY, config.terminalId, config.material, 3.0, 'ok');
    }
  } else {
    ctx.globalAlpha = 0.25;
    drawMiniTerminal(ctx, cx, cy + 14, config.terminalId, config.material, 2.7, 'ok');
    ctx.globalAlpha = 1;
  }

  const gripper = GRIPPERS[config.gripperId];
  const terminal = TERMINALS[config.terminalId];
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 10px "Inter", sans-serif';
  ctx.fillText(`${gripper.shortName} • ${terminal.dimensionsMm}`, 10, h - 6);
}
