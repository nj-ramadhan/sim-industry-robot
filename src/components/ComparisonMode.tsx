import React from 'react';
import { computeCycleBreakdown, ROBOTS } from '../data/engineeringData';
import { LiveSimState, RobotId, SimConfig } from '../types/simulation';
import { SimulationCanvas } from './SimulationCanvas';
import { Trophy, AlertCircle } from 'lucide-react';

interface ComparisonModeProps {
  baseConfig: SimConfig;
  states: Record<RobotId, LiveSimState>;
}

const ROBOT_IDS: RobotId[] = ['ur3', 'cr10', 'delta'];

export const ComparisonMode: React.FC<ComparisonModeProps> = ({
  baseConfig,
  states,
}) => {
  const breakdowns = {
    ur3: computeCycleBreakdown({ ...baseConfig, robotId: 'ur3' }),
    cr10: computeCycleBreakdown({ ...baseConfig, robotId: 'cr10' }),
    delta: computeCycleBreakdown({ ...baseConfig, robotId: 'delta' }),
  };

  // Find highest effective PPM winner
  let winnerId: RobotId = 'cr10';
  let maxPpm = -1;
  for (const id of ROBOT_IDS) {
    if (breakdowns[id].effectivePpm > maxPpm) {
      maxPpm = breakdowns[id].effectivePpm;
      winnerId = id;
    }
  }

  return (
    <div className="compare-container">
      <div className="compare-banner">
        <div>
          <h3>Simulasi Perbandingan Serentak: Cobot UR3 vs Cobot Yaskawa HC10 vs Delta Yaskawa MPP3S</h3>
          <p>
            Ketiga lini berjalan paralel dengan parameter identik ({baseConfig.pressSpm} SPM,{' '}
            {baseConfig.lineMode === 'sequential' ? 'Transfer Sekuensial P1→P2→P3' : 'Parallel Take-Out'},{' '}
            {baseConfig.safetyMode === 'collaborative' ? 'Mode Kolaboratif' : 'Fenced High-Speed'}).
          </p>
        </div>
        {maxPpm > 0 && (
          <div className="winner-pill">
            <Trophy size={16} />
            <span>
              Throughput Tertinggi: <strong>{ROBOTS[winnerId].shortName}</strong> ({maxPpm} PPM)
            </span>
          </div>
        )}
      </div>

      <div className="compare-grid">
        {ROBOT_IDS.map((rid) => {
          const spec = ROBOTS[rid];
          const bd = breakdowns[rid];
          const st = states[rid];
          const cellConfig: SimConfig = { ...baseConfig, robotId: rid };
          const isWinner = rid === winnerId && maxPpm > 0;
          const ppmRatio = maxPpm > 0 ? (bd.effectivePpm / maxPpm) * 100 : 0;

          return (
            <div
              key={rid}
              className={`compare-card ${isWinner ? 'compare-winner' : ''}`}
            >
              <div className="compare-card-head">
                <div>
                  <div className="compare-robot-name" style={{ color: spec.accentColor }}>
                    {spec.name}
                  </div>
                  <div className="compare-robot-meta">
                    Reach {spec.reachMm} mm • Payload {spec.payloadKg} kg •{' '}
                    {spec.needsLinearRailFor3Presses ? 'Memerlukan 7th-Axis Rail' : 'Fixed Base / Overhead'}
                  </div>
                </div>
                {isWinner && <span className="winner-tag">Tercepat</span>}
              </div>

              <div className="compare-canvas-wrap">
                <SimulationCanvas
                  config={cellConfig}
                  simState={st}
                  compact
                  labelOverride={`${spec.shortName} • ${bd.effectivePpm} PPM`}
                />
              </div>

              <div className="compare-metrics">
                <div className="metric-row">
                  <span>Throughput Efektif</span>
                  <strong className="mono-accent">{bd.effectivePpm} PPM</strong>
                </div>
                <div className="mini-progress">
                  <div
                    className="mini-progress-fill"
                    style={{
                      width: `${ppmRatio}%`,
                      backgroundColor: spec.accentColor,
                    }}
                  />
                </div>

                <div className="compare-stat-grid">
                  <div>
                    <span className="stat-lbl">Cycle Time</span>
                    <strong className="stat-val">{bd.totalCycleMs} ms</strong>
                  </div>
                  <div>
                    <span className="stat-lbl">Hasil OK</span>
                    <strong className="stat-val text-ok">{st.totalGoodParts} pcs</strong>
                  </div>
                  <div>
                    <span className="stat-lbl">Drop / NG</span>
                    <strong className="stat-val text-warn">
                      {st.totalDroppedParts + st.totalDeformedParts} pcs
                    </strong>
                  </div>
                  <div>
                    <span className="stat-lbl">Risiko Slip</span>
                    <strong className="stat-val">{bd.dropRiskPercent}%</strong>
                  </div>
                </div>

                {bd.alerts.length > 0 && (
                  <div className="compare-note">
                    <AlertCircle size={13} />
                    <span>{bd.alerts[0].title}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
