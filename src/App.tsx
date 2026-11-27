import React, { useEffect, useState } from 'react';
import {
  Box,
  Code2,
  Cpu,
  Moon,
  Network,
  PanelRight,
  Sliders,
  Sun,
} from 'lucide-react';
import {
  BOARDS,
  PATH_PROFILES,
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
  { id: 'mindmap', label: 'Mapa Mental', icon: <Network size={15} /> },
  { id: '3d', label: 'Bancada 3D', icon: <Box size={15} /> },
  { id: 'schematic', label: 'Esquema & Pinagens', icon: <Cpu size={15} /> },
  { id: 'thd', label: 'Mods THD & Térmica', icon: <Sliders size={15} /> },
  { id: 'esp32', label: 'Firmware ESP32', icon: <Code2 size={15} /> },
];

const PATH_ORDER: PathId[] = ['original', 'level1', 'level2', 'level3'];

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activeTab, setActiveTab] = useState<MainTab>('mindmap');
  const [activePath, setActivePath] = useState<PathId>('level2');
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [selection, setSelection] = useState<SelectionTarget>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const pathProfile = PATH_PROFILES[activePath];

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
            <h1>Sony MHC-RG22 · Blueprint Lab</h1>
            <span>HCD-RG22 · STK402-070S · BD3873FS · ESP32</span>
          </div>
        </div>

        <nav className="segmented-control" aria-label="Módulos de Engenharia">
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
            title={theme === 'dark' ? 'Alternar para modo claro' : 'Alternar para modo escuro'}
            aria-label="Alternar tema"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            className={`icon-btn ${inspectorOpen ? 'active' : ''}`}
            onClick={() => setInspectorOpen((v) => !v)}
            title="Alternar Inspetor Lateral"
            aria-label="Alternar Inspetor Lateral"
          >
            <PanelRight size={16} />
          </button>
        </div>
      </header>

      {/* Global Path & Debloat Selector Bar */}
      <div className="pathbar">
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

        <div className="path-telemetry">
          <span className="telemetry-item">
            <span className="telemetry-dot" />
            Potência Limpa: <strong>40+40 W</strong>
          </span>
          <span className="telemetry-item">
            Dissipador: <strong>&lt; 1,58 °C/W</strong>
          </span>
          <span className="telemetry-item">
            Debloat: <strong>-{pathProfile.boardsRemovedCount} placas</strong>
          </span>
        </div>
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
            />
          )}

          {activeTab === '3d' && (
            <Board3DView
              activePath={activePath}
              theme={theme}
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
            <ThdModsView activePath={activePath} onSelectBoard={handleSelectBoard} />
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
