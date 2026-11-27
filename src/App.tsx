import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Box,
  ChevronDown,
  Code2,
  Cpu,
  Flame,
  Moon,
  Network,
  PanelRight,
  Sliders,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  BOARDS,
  PATH_PROFILES,
  THD_MODS,
  type BoardSpec,
  type HarnessSpec,
  type PathId,
} from './data/rg22Data';
import type { MindNode } from './data/mindMapData';
import { InspectorPanel, type MainTab, type SelectionTarget } from './components/InspectorPanel';
import { MindMapView } from './components/MindMapView';
import { Board3DView } from './components/Board3DView';
import { SchematicView } from './components/SchematicView';
import { ThdModsView } from './components/ThdModsView';
import { Esp32CodeView } from './components/Esp32CodeView';

const TABS: { id: MainTab; label: string; icon: React.ReactNode }[] = [
  { id: 'mindmap', label: 'Resumo & Mapa', icon: <Network size={15} /> },
  { id: '3d', label: 'Bancada 3D', icon: <Box size={15} /> },
  { id: 'schematic', label: 'Esquema & Pinagens', icon: <Cpu size={15} /> },
  { id: 'thd', label: 'Upgrades THD', icon: <Sliders size={15} /> },
  { id: 'esp32', label: 'Firmware ESP32', icon: <Code2 size={15} /> },
];

const PATH_ORDER: PathId[] = ['original', 'level1', 'level2', 'level3'];

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activeTab, setActiveTab] = useState<MainTab>('mindmap');
  const [activePath, setActivePath] = useState<PathId>('level2');
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [selection, setSelection] = useState<SelectionTarget>(null);
  const [quickModsOpen, setQuickModsOpen] = useState(false);

  // Shared live Upgrade state (synchronized across Live HUD, 3D Bench, and THD Lab)
  const [enabledMods, setEnabledMods] = useState<string[]>([
    'star_ground',
    'recap_psu',
    'dac_attenuator',
    'pwm_thermal',
  ]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleMod = (id: string) => {
    setEnabledMods((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const pathProfile = PATH_PROFILES[activePath];

  // Real-Time Upgrade Telemetry (always visible on screen)
  const liveMetrics = useMemo(() => {
    let thd5w = pathProfile.baseThd5W;
    let thd40w = pathProfile.baseThd40W;
    let noiseDb = pathProfile.baseNoiseFloorDb;
    let count = 0;

    THD_MODS.forEach((m) => {
      if (enabledMods.includes(m.id) && m.compatiblePaths.includes(activePath)) {
        thd5w += m.thd5wDelta;
        thd40w += m.thd40wDelta;
        noiseDb -= m.noiseFloorGainDb;
        count += 1;
      }
    });

    const hasFan = enabledMods.includes('pwm_thermal') && activePath !== 'original';
    const tcEst = 50 + 42 * (hasFan ? 0.92 : 1.52);

    return {
      thd5w: Math.max(0.006, Number(thd5w.toFixed(4))),
      thd40w: Math.max(0.22, Number(thd40w.toFixed(2))),
      noiseDb: Math.max(-106, Math.round(noiseDb)),
      tcEst: Math.round(tcEst),
      tcOk: tcEst < 125,
      activeModsCount: count,
      compatibleCount: THD_MODS.filter((m) => m.compatiblePaths.includes(activePath)).length,
    };
  }, [activePath, enabledMods, pathProfile]);

  const handleSelectNode = (node: MindNode) => {
    setSelection({ type: 'node', node });
    setInspectorOpen(true);
  };

  const handleSelectBoard = (board: BoardSpec) => {
    setSelection({ type: 'board', board });
    setInspectorOpen(true);
  };

  const handleSelectBoardById = (boardId: string) => {
    const found = BOARDS.find((b) => b.id === boardId);
    if (found) handleSelectBoard(found);
  };

  const handleSelectHarness = (harness: HarnessSpec) => {
    setSelection({ type: 'harness', harness });
    setInspectorOpen(true);
  };

  return (
    <div className="app-shell">
      {/* Apple HIG Vibrancy Top Toolbar */}
      <header className="topbar">
        <div className="brand-cluster">
          <div className="brand-mark" aria-hidden="true">
            TAL
          </div>
          <div className="brand-title">
            <h1>Sony MHC-RG22 · Lab</h1>
            <span>HCD-RG22 · STK402-070S · BD3873FS</span>
          </div>
        </div>

        <nav className="segmented-control" aria-label="Módulos">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`seg-btn ${activeTab === t.id ? 'active' : ''}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </nav>

        <div className="topbar-actions">
          <button
            className="icon-btn"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            title={theme === 'dark' ? 'Modo claro' : 'Modo escuro'}
            aria-label="Alternar tema"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            className={`icon-btn ${inspectorOpen ? 'active' : ''}`}
            onClick={() => setInspectorOpen((v) => !v)}
            title="Abrir / Fechar Inspetor"
            aria-label="Alternar Inspetor"
          >
            <PanelRight size={16} />
          </button>
        </div>
      </header>

      {/* Always-On Path Selector + Live Real-Time Upgrade Telemetry Bar */}
      <div className="pathbar" style={{ position: 'relative' }}>
        <div className="path-pills" role="group" aria-label="Caminho de Engenharia">
          <span className="path-label">Caminho:</span>
          {PATH_ORDER.map((pid) => {
            const p = PATH_PROFILES[pid];
            const active = activePath === pid;
            return (
              <button
                key={pid}
                className={`path-pill ${active ? 'active' : ''}`}
                onClick={() => {
                  setActivePath(pid);
                  setSelection(null);
                }}
              >
                <span>{p.shortName}</span>
                <span className="pill-badge">{p.boardsKeptCount}/14</span>
              </button>
            );
          })}
        </div>

        {/* Always-Visible Real-Time Measurement Strip + Quick Upgrades Popover */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 12,
              padding: '4px 12px',
              borderRadius: 'var(--radius-pill)',
              background: 'var(--bg-surface-1)',
              border: '1px solid var(--border-subtle)',
              fontSize: 11.5,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-secondary)' }}>
              <Activity size={13} style={{ color: 'var(--accent)' }} />
              THD 5W: <strong className="mono" style={{ color: 'var(--accent)' }}>{liveMetrics.thd5w.toFixed(4)}%</strong>
            </span>
            <span style={{ color: 'var(--text-secondary)' }}>
              40W: <strong className="mono" style={{ color: 'var(--text-primary)' }}>{liveMetrics.thd40w.toFixed(2)}%</strong>
            </span>
            <span style={{ color: 'var(--text-secondary)' }}>
              Ruído: <strong className="mono" style={{ color: 'var(--sig-ok)' }}>{liveMetrics.noiseDb} dBV</strong>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--text-secondary)' }}>
              <Flame size={12} style={{ color: liveMetrics.tcOk ? 'var(--sig-ok)' : 'var(--sig-danger)' }} />
              STK: <strong className="mono" style={{ color: liveMetrics.tcOk ? 'var(--sig-ok)' : 'var(--sig-danger)' }}>{liveMetrics.tcEst}°C</strong>
            </span>
          </div>

          <button
            onClick={() => setQuickModsOpen((v) => !v)}
            className={`path-pill ${quickModsOpen ? 'active' : ''}`}
            style={{ fontWeight: 600 }}
          >
            <Sparkles size={13} />
            <span>Upgrades ({liveMetrics.activeModsCount}/{liveMetrics.compatibleCount})</span>
            <ChevronDown size={13} style={{ transform: quickModsOpen ? 'rotate(180deg)' : undefined }} />
          </button>
        </div>

        {/* Floating Quick-Upgrades Popover (works over 3D Bench and every tab!) */}
        {quickModsOpen && (
          <div
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              right: 24,
              width: 340,
              maxWidth: 'calc(100vw - 32px)',
              padding: 14,
              borderRadius: 'var(--radius-md)',
              background: 'var(--material-popover)',
              backdropFilter: 'blur(28px)',
              border: '1px solid var(--border-default)',
              boxShadow: 'var(--shadow-lg)',
              zIndex: 60,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="display" style={{ fontSize: 13.5, fontWeight: 600 }}>
                Upgrades em Tempo Real (Afeta 3D &amp; Medições)
              </span>
              <button
                onClick={() => setQuickModsOpen(false)}
                style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}
              >
                Fechar
              </button>
            </div>
            {THD_MODS.map((m) => {
              const ok = m.compatiblePaths.includes(activePath);
              const on = enabledMods.includes(m.id) && ok;
              return (
                <label
                  key={m.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '6px 8px',
                    borderRadius: 8,
                    background: on ? 'var(--accent-soft)' : 'var(--material-pill)',
                    border: `1px solid ${on ? 'var(--accent-border)' : 'transparent'}`,
                    opacity: ok ? 1 : 0.4,
                    cursor: ok ? 'pointer' : 'not-allowed',
                    fontSize: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={!ok}
                      onChange={() => ok && toggleMod(m.id)}
                      style={{ accentColor: 'var(--accent)' }}
                    />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {m.title}
                    </span>
                  </div>
                  <span className="mono" style={{ fontSize: 10.5, color: 'var(--sig-ok)', flexShrink: 0 }}>
                    -{m.noiseFloorGainDb}dB
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Split Stage + Retractable Inspector */}
      <div className="workspace-body">
        <main className="main-stage">
          {activeTab === 'mindmap' && (
            <MindMapView
              activePath={activePath}
              selectedNodeId={selection?.type === 'node' ? selection.node.id : null}
              onSelectNode={handleSelectNode}
              onSelectPath={(p) => setActivePath(p)}
              onNavigateTab={(t) => setActiveTab(t)}
            />
          )}

          {activeTab === '3d' && (
            <Board3DView
              activePath={activePath}
              theme={theme}
              enabledMods={enabledMods}
              selectedBoardId={selection?.type === 'board' ? selection.board.id : null}
              selectedHarnessId={selection?.type === 'harness' ? selection.harness.id : null}
              onSelectBoard={handleSelectBoard}
              onSelectHarness={handleSelectHarness}
            />
          )}

          {activeTab === 'schematic' && (
            <SchematicView
              activePath={activePath}
              onSelectBoard={handleSelectBoard}
              onSelectHarness={handleSelectHarness}
            />
          )}

          {activeTab === 'thd' && (
            <ThdModsView
              activePath={activePath}
              enabledMods={enabledMods}
              onToggleMod={toggleMod}
              onSelectBoard={handleSelectBoard}
            />
          )}

          {activeTab === 'esp32' && <Esp32CodeView activePath={activePath} />}
        </main>

        <InspectorPanel
          open={inspectorOpen}
          onClose={() => setInspectorOpen(false)}
          selection={selection}
          activePath={activePath}
          onSelectPath={(p) => setActivePath(p)}
          onNavigateTab={(t) => setActiveTab(t)}
          onSelectBoard={handleSelectBoardById}
        />
      </div>
    </div>
  );
}

export default App;
