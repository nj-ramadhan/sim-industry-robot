import React from 'react';
import { computeCycleBreakdown, GRIPPERS, ROBOTS } from '../data/engineeringData';
import { GripperId, RobotId, SimConfig } from '../types/simulation';

interface ComparisonMatrixProps {
  config: SimConfig;
  onSelectCombo: (robotId: RobotId, gripperId: GripperId) => void;
}

const ROBOT_IDS: RobotId[] = ['ur3', 'cr10', 'delta'];
const GRIPPER_IDS: GripperId[] = [
  'micro-vacuum',
  'parallel-jaw',
  'servo-finger',
  'dual-vacuum',
  'magnetic',
];

export const ComparisonMatrix: React.FC<ComparisonMatrixProps> = ({
  config,
  onSelectCombo,
}) => {
  return (
    <div className="matrix-container">
      <div className="card-block">
        <div className="card-block-head">
          <h3>Matriks Perbandingan Arsitektur Robot (Lini 3 Mesin Press)</h3>
          <span className="mono-tag">Klik baris untuk simulasi langsung</span>
        </div>
        <div className="table-scroll">
          <table className="eng-table">
            <thead>
              <tr>
                <th>Model Robot</th>
                <th>Konfigurasi</th>
                <th>Reach & Payload</th>
                <th>Linear Rail (3 Press)</th>
                <th>Safety Fence</th>
                <th>TCP Efektif</th>
                <th>Estimasi PPM*</th>
                <th>Est. Investasi Cell</th>
              </tr>
            </thead>
            <tbody>
              {ROBOT_IDS.map((rid) => {
                const r = ROBOTS[rid];
                const bd = computeCycleBreakdown({ ...config, robotId: rid });
                const isSelected = config.robotId === rid;
                return (
                  <tr
                    key={rid}
                    className={isSelected ? 'row-active' : ''}
                    onClick={() => onSelectCombo(rid, config.gripperId)}
                  >
                    <td>
                      <strong style={{ color: r.accentColor }}>{r.name}</strong>
                    </td>
                    <td>{r.category}</td>
                    <td className="mono-cell">
                      {r.reachMm} mm / {r.payloadKg} kg
                    </td>
                    <td>
                      {r.needsLinearRailFor3Presses ? (
                        <span className="pill-warn">Ya (+{r.railShiftPenaltyMs} ms)</span>
                      ) : (
                        <span className="pill-ok">Tidak Perlu</span>
                      )}
                    </td>
                    <td>
                      {r.requiresSafetyFence ? (
                        <span className="pill-warn">Wajib Pagar / Curtain</span>
                      ) : (
                        <span className="pill-ok">Opsional (Kolaboratif)</span>
                      )}
                    </td>
                    <td className="mono-cell">{bd.effectiveTcpMmS} mm/s</td>
                    <td className="mono-cell">
                      <strong>{bd.effectivePpm} PPM</strong>
                    </td>
                    <td className="mono-cell">${r.estimatedCostUsd.toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card-block">
        <div className="card-block-head">
          <h3>Matriks Metode Gripper & Suction untuk Micro-Solderless Terminal</h3>
          <span className="mono-tag">Kompatibilitas Ukuran 6–8 mm & Oli Stamping</span>
        </div>
        <div className="table-scroll">
          <table className="eng-table">
            <thead>
              <tr>
                <th>Metode EOAT</th>
                <th>Aktuasi</th>
                <th>Bobot & Kapasitas</th>
                <th>Toleransi Oli Stamping</th>
                <th>Aman Lubang Ring M3</th>
                <th>Aman Cu Lunak (Ferrule)</th>
                <th>Celah Die Min.</th>
                <th>Est. Harga EOAT</th>
              </tr>
            </thead>
            <tbody>
              {GRIPPER_IDS.map((gid) => {
                const g = GRIPPERS[gid];
                const isSelected = config.gripperId === gid;
                return (
                  <tr
                    key={gid}
                    className={isSelected ? 'row-active' : ''}
                    onClick={() => onSelectCombo(config.robotId, gid)}
                  >
                    <td>
                      <strong>{g.name}</strong>
                    </td>
                    <td className="mono-cell">
                      {g.actuationMs} / {g.releaseMs} ms
                    </td>
                    <td className="mono-cell">
                      {g.massKg} kg ({g.batchCapacity}× pick)
                    </td>
                    <td>{Math.round(g.oilTolerance * 100)}%</td>
                    <td>
                      {g.holeTolerance >= 0.9 ? (
                        <span className="pill-ok">Sangat Baik</span>
                      ) : (
                        <span className="pill-warn">Butuh Alignment</span>
                      )}
                    </td>
                    <td>
                      {g.softCopperSafe ? (
                        <span className="pill-ok">Aman</span>
                      ) : (
                        <span className="pill-warn">Atur Tekanan</span>
                      )}
                    </td>
                    <td className="mono-cell">±{g.dieClearanceMm} mm</td>
                    <td className="mono-cell">${g.estimatedCostUsd.toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
