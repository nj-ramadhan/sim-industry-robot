import React from 'react';
import {
  getBestRecommendation,
  GRIPPERS,
  ROBOTS,
  TERMINALS,
} from '../data/engineeringData';
import {
  GripperId,
  LineMode,
  RobotId,
  SafetyMode,
  SimConfig,
  TerminalId,
  TerminalMaterial,
} from '../types/simulation';
import { Sparkles, Wrench, Cpu, Layers, Shield, Gauge } from 'lucide-react';

interface ControlPanelProps {
  config: SimConfig;
  onChange: (patch: Partial<SimConfig>) => void;
  hideRobotSelector?: boolean;
}

const ROBOT_ORDER: RobotId[] = ['ur3', 'cr10', 'delta'];
const GRIPPER_ORDER: GripperId[] = [
  'micro-vacuum',
  'parallel-jaw',
  'servo-finger',
  'dual-vacuum',
  'magnetic',
];
const TERMINAL_ORDER: TerminalId[] = ['ring-m3', 'spade-62', 'ferrule-pin'];

export const ControlPanel: React.FC<ControlPanelProps> = ({
  config,
  onChange,
  hideRobotSelector = false,
}) => {
  const recommendation = getBestRecommendation(
    config.lineMode,
    config.terminalId,
    config.material,
    config.pressSpm,
    config.safetyMode
  );

  return (
    <aside className="control-panel">
      {!hideRobotSelector && (
        <section className="ctrl-section">
          <div className="ctrl-heading">
            <Cpu size={15} />
            <span>Pilih Robot Lini Press</span>
          </div>
          <div className="option-stack">
            {ROBOT_ORDER.map((id) => {
              const r = ROBOTS[id];
              const active = config.robotId === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`option-card ${active ? 'active' : ''}`}
                  onClick={() => onChange({ robotId: id })}
                >
                  <div className="option-card-top">
                    <span className="option-title">{r.shortName}</span>
                    <span
                      className="badge-pill"
                      style={{ borderColor: r.accentColor, color: r.accentColor }}
                    >
                      {r.payloadKg} kg • {r.reachMm} mm
                    </span>
                  </div>
                  <div className="option-sub">
                    {r.category} • {r.needsLinearRailFor3Presses ? 'Butuh Linear Rail' : 'Tanpa Rail'}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="ctrl-section">
        <div className="ctrl-heading">
          <Wrench size={15} />
          <span>Metode Gripper / Suction (EOAT)</span>
        </div>
        <div className="option-stack">
          {GRIPPER_ORDER.map((id) => {
            const g = GRIPPERS[id];
            const active = config.gripperId === id;
            const warnMagnetic =
              g.requiresFerrous && config.material === 'copper-brass';
            return (
              <button
                key={id}
                type="button"
                className={`option-card ${active ? 'active' : ''} ${
                  warnMagnetic ? 'warn-card' : ''
                }`}
                onClick={() => onChange({ gripperId: id })}
              >
                <div className="option-card-top">
                  <span className="option-title">{g.shortName}</span>
                  <span className="mono-tag">
                    {g.actuationMs}ms • {g.batchCapacity}×
                  </span>
                </div>
                <div className="option-sub">
                  {warnMagnetic
                    ? 'Non-ferrous: tidak mengangkat Cu/Kuningan'
                    : g.principle}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="ctrl-section">
        <div className="ctrl-heading">
          <Layers size={15} />
          <span>Produk Solderless Terminal</span>
        </div>
        <div className="segmented-grid">
          {TERMINAL_ORDER.map((tid) => {
            const t = TERMINALS[tid];
            return (
              <button
                key={tid}
                type="button"
                className={`seg-btn ${config.terminalId === tid ? 'active' : ''}`}
                onClick={() => onChange({ terminalId: tid })}
              >
                <span className="seg-main">{t.name.split(' ')[0]}</span>
                <span className="seg-sub">{t.dimensionsMm.split('×')[0].trim()} mm</span>
              </button>
            );
          })}
        </div>

        <label className="field-label" style={{ marginTop: 10 }}>
          Material Terminal
        </label>
        <div className="segmented-2">
          {(
            [
              { id: 'copper-brass', label: 'Tembaga / Kuningan' },
              { id: 'nickel-steel', label: 'Nickel-Clad Steel' },
            ] as { id: TerminalMaterial; label: string }[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              className={`seg-btn ${config.material === m.id ? 'active' : ''}`}
              onClick={() => onChange({ material: m.id })}
            >
              {m.label}
            </button>
          ))}
        </div>
      </section>

      <section className="ctrl-section">
        <div className="ctrl-heading">
          <Gauge size={15} />
          <span>Konfigurasi Lini & Kecepatan</span>
        </div>

        <label className="field-label">Metode Transfer Antar Mesin Press</label>
        <div className="segmented-2">
          {(
            [
              { id: 'sequential', label: 'Sekuensial (P1→P2→P3)' },
              { id: 'parallel-conveyor', label: 'Parallel Take-Out' },
            ] as { id: LineMode; label: string }[]
          ).map((lm) => (
            <button
              key={lm.id}
              type="button"
              className={`seg-btn ${config.lineMode === lm.id ? 'active' : ''}`}
              onClick={() => onChange({ lineMode: lm.id })}
            >
              {lm.label}
            </button>
          ))}
        </div>

        <label className="field-label" style={{ marginTop: 10 }}>
          <Shield size={12} style={{ display: 'inline', marginRight: 4 }} />
          Mode Keselamatan Kerja
        </label>
        <div className="segmented-2">
          {(
            [
              { id: 'collaborative', label: 'Kolaboratif (ISO 15066)' },
              { id: 'fenced-highspeed', label: 'Fenced High-Speed' },
            ] as { id: SafetyMode; label: string }[]
          ).map((sm) => (
            <button
              key={sm.id}
              type="button"
              className={`seg-btn ${config.safetyMode === sm.id ? 'active' : ''}`}
              onClick={() => onChange({ safetyMode: sm.id })}
            >
              {sm.label}
            </button>
          ))}
        </div>

        <div className="slider-row">
          <div className="slider-head">
            <span>Kecepatan Mesin Press</span>
            <strong className="mono-accent">{config.pressSpm} SPM</strong>
          </div>
          <input
            type="range"
            min={20}
            max={90}
            step={5}
            value={config.pressSpm}
            onChange={(e) => onChange({ pressSpm: Number(e.target.value) })}
          />
          <div className="slider-hints">
            <span>20 SPM (Heavy)</span>
            <span>90 SPM (High-Speed)</span>
          </div>
        </div>

        <div className="recommendation-box">
          <div className="rec-head">
            <Sparkles size={14} />
            <span>Rekomendasi Engineering</span>
          </div>
          <p>{recommendation.reason}</p>
          <button
            type="button"
            className="rec-apply-btn"
            onClick={() =>
              onChange({
                robotId: recommendation.robotId,
                gripperId: recommendation.gripperId,
              })
            }
          >
            Terapkan {ROBOTS[recommendation.robotId].shortName} +{' '}
            {GRIPPERS[recommendation.gripperId].shortName}
          </button>
        </div>
      </section>
    </aside>
  );
};
