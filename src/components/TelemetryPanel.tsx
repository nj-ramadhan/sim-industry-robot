import React from 'react';
import { GRIPPERS, ROBOTS, TERMINALS } from '../data/engineeringData';
import { CycleBreakdown, LiveSimState, SimConfig } from '../types/simulation';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  XCircle,
  Activity,
  Clock,
  PackageCheck,
  Zap,
} from 'lucide-react';

interface TelemetryPanelProps {
  config: SimConfig;
  breakdown: CycleBreakdown;
  simState: LiveSimState;
}

export const TelemetryPanel: React.FC<TelemetryPanelProps> = ({
  config,
  breakdown,
  simState,
}) => {
  const robot = ROBOTS[config.robotId];
  const gripper = GRIPPERS[config.gripperId];
  const terminal = TERMINALS[config.terminalId];

  const totalBar = Math.max(1, breakdown.totalCycleMs);
  const travelPct = (breakdown.travelMs / totalBar) * 100;
  const actPct = (breakdown.actuationMs / totalBar) * 100;
  const railPct = (breakdown.railShiftMs / totalBar) * 100;
  const waitPct = (breakdown.pressSyncWaitMs / totalBar) * 100;

  return (
    <div className="telemetry-panel">
      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">
            <Activity size={13} />
            <span>Throughput Efektif</span>
          </div>
          <div className="kpi-value">{breakdown.effectivePpm} PPM</div>
          <div className="kpi-sub">
            {breakdown.partsPerCycle}× part/siklus • Utilisasi Press {breakdown.pressUtilizationPct}%
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <Clock size={13} />
            <span>Waktu Siklus Total</span>
          </div>
          <div className="kpi-value">{breakdown.totalCycleMs} ms</div>
          <div className="kpi-sub">
            TCP efektif {breakdown.effectiveTcpMmS} mm/s • {robot.maxAccelG}G
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <PackageCheck size={13} />
            <span>Hasil Transfer Live</span>
          </div>
          <div className="kpi-value">
            <span className="text-ok">{simState.totalGoodParts}</span>
            <span className="kpi-sep">/</span>
            <span className="text-warn">
              {simState.totalDroppedParts + simState.totalDeformedParts} NG
            </span>
          </div>
          <div className="kpi-sub">
            Risiko drop/slip: {breakdown.dropRiskPercent}% • Waktu sim: {simState.simTimeSec.toFixed(1)}s
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <Zap size={13} />
            <span>Payload & Energi</span>
          </div>
          <div className="kpi-value">{breakdown.payloadUtilizationPct}% Load</div>
          <div className="kpi-sub">
            EOAT {gripper.massKg} kg / {robot.payloadKg} kg • {breakdown.energyWhPer1kParts} Wh/1k pcs
          </div>
        </div>
      </div>

      {/* Stacked Cycle Time Breakdown */}
      <div className="card-block">
        <div className="card-block-head">
          <h4>Breakdown Waktu Siklus Transfer ({breakdown.totalCycleMs} ms)</h4>
          <span className="mono-tag">
            {terminal.name} ({terminal.massGrams} g)
          </span>
        </div>
        <div className="stacked-bar">
          <div
            className="bar-seg seg-travel"
            style={{ width: `${travelPct}%` }}
            title={`Travel Robot: ${breakdown.travelMs} ms`}
          />
          <div
            className="bar-seg seg-act"
            style={{ width: `${actPct}%` }}
            title={`Aktuasi Gripper/Suction: ${breakdown.actuationMs} ms`}
          />
          {railPct > 0 && (
            <div
              className="bar-seg seg-rail"
              style={{ width: `${railPct}%` }}
              title={`7th-Axis Linear Rail Shift: ${breakdown.railShiftMs} ms`}
            />
          )}
          <div
            className="bar-seg seg-wait"
            style={{ width: `${waitPct}%` }}
            title={`Press Sync Wait: ${breakdown.pressSyncWaitMs} ms`}
          />
        </div>
        <div className="bar-legend">
          <span>
            <i className="dot seg-travel" /> Gerak Robot ({breakdown.travelMs} ms)
          </span>
          <span>
            <i className="dot seg-act" /> Aktuasi EOAT ({breakdown.actuationMs} ms)
          </span>
          {breakdown.railShiftMs > 0 && (
            <span>
              <i className="dot seg-rail" /> Linear Rail ({breakdown.railShiftMs} ms)
            </span>
          )}
          <span>
            <i className="dot seg-wait" /> Sinkronisasi Press ({breakdown.pressSyncWaitMs} ms)
          </span>
        </div>
      </div>

      {/* Engineering Alerts */}
      {breakdown.alerts.length > 0 && (
        <div className="alerts-stack">
          {breakdown.alerts.map((al, i) => (
            <div key={i} className={`alert-item alert-${al.level}`}>
              <div className="alert-icon">
                {al.level === 'error' && <XCircle size={16} />}
                {al.level === 'warning' && <AlertTriangle size={16} />}
                {al.level === 'success' && <CheckCircle2 size={16} />}
                {al.level === 'info' && <Info size={16} />}
              </div>
              <div>
                <div className="alert-title">{al.title}</div>
                <div className="alert-detail">{al.detail}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pros / Cons Summary */}
      <div className="notes-grid">
        <div className="card-block">
          <h4>Karakteristik {robot.shortName}</h4>
          <p className="summary-text">{robot.summaryId}</p>
          <ul className="pro-list">
            {robot.pros.map((p, idx) => (
              <li key={idx}>+ {p}</li>
            ))}
          </ul>
          <ul className="con-list">
            {robot.cons.map((c, idx) => (
              <li key={idx}>− {c}</li>
            ))}
          </ul>
        </div>

        <div className="card-block">
          <h4>Karakteristik {gripper.name}</h4>
          <p className="summary-text">{gripper.description}</p>
          <ul className="pro-list">
            {gripper.pros.map((p, idx) => (
              <li key={idx}>+ {p}</li>
            ))}
          </ul>
          <ul className="con-list">
            {gripper.cons.map((c, idx) => (
              <li key={idx}>− {c}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
