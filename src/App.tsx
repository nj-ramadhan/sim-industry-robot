import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeCycleBreakdown,
  GRIPPERS,
  ROBOTS,
  TERMINALS,
} from './data/engineeringData';
import { createInitialSimState, stepSimulation } from './simulation/engine';
import {
  GripperId,
  LiveSimState,
  RobotId,
  SimConfig,
  ViewMode,
} from './types/simulation';
import { SimulationCanvas } from './components/SimulationCanvas';
import { ControlPanel } from './components/ControlPanel';
import { TelemetryPanel } from './components/TelemetryPanel';
import { ComparisonMode } from './components/ComparisonMode';
import { ComparisonMatrix } from './components/ComparisonMatrix';
import {
  Play,
  Pause,
  RotateCcw,
  Monitor,
  Columns3,
  Table2,
  Factory,
} from 'lucide-react';

const INITIAL_CONFIG: SimConfig = {
  robotId: 'cr10',
  gripperId: 'micro-vacuum',
  terminalId: 'ring-m3',
  material: 'copper-brass',
  lineMode: 'sequential',
  safetyMode: 'collaborative',
  pressSpm: 45,
  simSpeed: 1,
  running: true,
};

export function App() {
  const [config, setConfig] = useState<SimConfig>(INITIAL_CONFIG);
  const [viewMode, setViewMode] = useState<ViewMode>('single');

  const [singleState, setSingleState] = useState<LiveSimState>(() =>
    createInitialSimState(INITIAL_CONFIG)
  );
  const [compareStates, setCompareStates] = useState<Record<RobotId, LiveSimState>>(
    () => ({
      ur3: createInitialSimState({ ...INITIAL_CONFIG, robotId: 'ur3' }),
      cr10: createInitialSimState({ ...INITIAL_CONFIG, robotId: 'cr10' }),
      delta: createInitialSimState({ ...INITIAL_CONFIG, robotId: 'delta' }),
    })
  );

  const configRef = useRef(config);
  configRef.current = config;
  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;

  const resetSimulation = useCallback((nextCfg: SimConfig) => {
    setSingleState(createInitialSimState(nextCfg));
    setCompareStates({
      ur3: createInitialSimState({ ...nextCfg, robotId: 'ur3' }),
      cr10: createInitialSimState({ ...nextCfg, robotId: 'cr10' }),
      delta: createInitialSimState({ ...nextCfg, robotId: 'delta' }),
    });
  }, []);

  const handleConfigChange = useCallback(
    (patch: Partial<SimConfig>) => {
      setConfig((prev) => {
        const next = { ...prev, ...patch };
        if (patch.lineMode && patch.lineMode !== prev.lineMode) {
          setSingleState(createInitialSimState(next));
          setCompareStates({
            ur3: createInitialSimState({ ...next, robotId: 'ur3' }),
            cr10: createInitialSimState({ ...next, robotId: 'cr10' }),
            delta: createInitialSimState({ ...next, robotId: 'delta' }),
          });
        }
        return next;
      });
    },
    []
  );

  // Main 60fps animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const cfg = configRef.current;

      if (cfg.running) {
        if (viewModeRef.current === 'single') {
          setSingleState((prev) => stepSimulation(prev, cfg, dtSec));
        } else if (viewModeRef.current === 'compare') {
          setCompareStates((prev) => ({
            ur3: stepSimulation(prev.ur3, { ...cfg, robotId: 'ur3' }, dtSec),
            cr10: stepSimulation(prev.cr10, { ...cfg, robotId: 'cr10' }, dtSec),
            delta: stepSimulation(prev.delta, { ...cfg, robotId: 'delta' }, dtSec),
          }));
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const breakdown = useMemo(() => computeCycleBreakdown(config), [config]);

  const handleMatrixSelect = useCallback((robotId: RobotId, gripperId: GripperId) => {
    setConfig((prev) => ({ ...prev, robotId, gripperId }));
    setViewMode('single');
  }, []);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <Factory size={20} />
          </div>
          <div>
            <h1>Digital Twin Lini Press Solderless Terminal</h1>
            <p className="brand-sub">
              Simulasi Transfer Multi-Mesin Press: Cobot UR3 vs Cobot Yaskawa HC10 vs Delta Yaskawa MPP3S &amp; Variasi EOAT
            </p>
          </div>
        </div>

        <nav className="view-tabs" aria-label="Mode Tampilan">
          <button
            type="button"
            className={`tab-btn ${viewMode === 'single' ? 'active' : ''}`}
            onClick={() => setViewMode('single')}
          >
            <Monitor size={15} />
            <span>Simulasi Sel Tunggal</span>
          </button>
          <button
            type="button"
            className={`tab-btn ${viewMode === 'compare' ? 'active' : ''}`}
            onClick={() => setViewMode('compare')}
          >
            <Columns3 size={15} />
            <span>Bandingkan 3 Robot Live</span>
          </button>
          <button
            type="button"
            className={`tab-btn ${viewMode === 'matrix' ? 'active' : ''}`}
            onClick={() => setViewMode('matrix')}
          >
            <Table2 size={15} />
            <span>Matriks Engineering</span>
          </button>
        </nav>

        <div className="transport-controls">
          <div className="speed-pills">
            {[0.5, 1, 2, 4].map((spd) => (
              <button
                key={spd}
                type="button"
                className={`spd-btn ${config.simSpeed === spd ? 'active' : ''}`}
                onClick={() => handleConfigChange({ simSpeed: spd })}
              >
                {spd}×
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`play-btn ${config.running ? 'running' : ''}`}
            onClick={() => handleConfigChange({ running: !config.running })}
          >
            {config.running ? <Pause size={15} /> : <Play size={15} />}
            <span>{config.running ? 'Pause' : 'Simulasikan'}</span>
          </button>

          <button
            type="button"
            className="reset-btn"
            onClick={() => resetSimulation(config)}
            title="Reset counter & posisi simulasi"
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </header>

      <div className="workspace-layout">
        <ControlPanel
          config={config}
          onChange={handleConfigChange}
          hideRobotSelector={viewMode === 'compare'}
        />

        <main className="main-stage">
          {viewMode === 'single' && (
            <>
              <div className="stage-header-bar">
                <div className="stage-pills">
                  <span className="info-pill">
                    Robot: <strong>{ROBOTS[config.robotId].shortName}</strong>
                  </span>
                  <span className="info-pill">
                    EOAT: <strong>{GRIPPERS[config.gripperId].shortName}</strong>
                  </span>
                  <span className="info-pill">
                    Part: <strong>{TERMINALS[config.terminalId].name}</strong>
                  </span>
                  <span className="info-pill">
                    Lini:{' '}
                    <strong>
                      {config.lineMode === 'sequential'
                        ? '3 Press Sekuensial'
                        : '3 Press Parallel Conveyor'}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="canvas-container">
                <SimulationCanvas config={config} simState={singleState} />
              </div>

              <TelemetryPanel
                config={config}
                breakdown={breakdown}
                simState={singleState}
              />
            </>
          )}

          {viewMode === 'compare' && (
            <ComparisonMode baseConfig={config} states={compareStates} />
          )}

          {viewMode === 'matrix' && (
            <ComparisonMatrix
              config={config}
              onSelectCombo={handleMatrixSelect}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
