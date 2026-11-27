import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Layers,
  Wrench,
  X,
  Cable,
  Sparkles,
} from 'lucide-react';
import {
  BOARDS,
  HARNESSES,
  PATH_PROFILES,
  type BoardSpec,
  type HarnessSpec,
  type PathId,
} from '../data/rg22Data';
import type { MindNode } from '../data/mindMapData';

export type MainTab = 'mindmap' | '3d' | 'schematic' | 'thd' | 'esp32';

export type SelectionTarget =
  | { type: 'node'; node: MindNode }
  | { type: 'board'; board: BoardSpec }
  | { type: 'harness'; harness: HarnessSpec }
  | null;

interface InspectorPanelProps {
  open: boolean;
  onClose: () => void;
  selection: SelectionTarget;
  activePath: PathId;
  onSelectPath: (path: PathId) => void;
  onNavigateTab: (tab: MainTab) => void;
  onSelectBoard: (boardId: string) => void;
}

const ROLE_LABELS: Record<string, { label: string; cls: string }> = {
  keep: { label: 'Mantida', cls: 'badge-ok' },
  remove: { label: 'Removida', cls: 'badge-muted' },
  replace: { label: 'Substituída pelo ESP32', cls: 'badge-warn' },
  add: { label: 'Adicionada (Mod)', cls: 'badge-accent' },
};

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  open,
  onClose,
  selection,
  activePath,
  onSelectPath,
  onNavigateTab,
  onSelectBoard,
}) => {
  const pathProfile = PATH_PROFILES[activePath];

  return (
    <aside className={`inspector-drawer ${open ? '' : 'closed'}`} aria-label="Inspetor Técnico">
      <div className="inspector-header">
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <span className="badge badge-accent">
              {selection?.type === 'board'
                ? `Placa #${selection.board.num}`
                : selection?.type === 'harness'
                ? 'Chicote / Ligação'
                : selection?.type === 'node'
                ? 'Nó do Mapa Mental'
                : `Caminho · ${pathProfile.shortName}`}
            </span>
          </div>
          <h2 className="card-title" style={{ fontSize: 16 }}>
            {selection?.type === 'board'
              ? selection.board.name
              : selection?.type === 'harness'
              ? selection.harness.label
              : selection?.type === 'node'
              ? selection.node.label
              : pathProfile.title}
          </h2>
          <p className="card-subtitle">
            {selection?.type === 'board'
              ? `${selection.board.sonyCode} · ${selection.board.zone}`
              : selection?.type === 'harness'
              ? `${selection.harness.pins} · ${selection.harness.voltage}`
              : selection?.type === 'node'
              ? selection.node.subtitle
              : pathProfile.architecture}
          </p>
        </div>
        <button className="icon-btn" onClick={onClose} title="Fechar Inspetor" aria-label="Fechar Inspetor">
          <X size={16} />
        </button>
      </div>

      <div className="inspector-body">
        {/* --- NODE INSPECTOR --- */}
        {selection?.type === 'node' && (
          <>
            <p style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.55 }}>
              {selection.node.summary}
            </p>

            {selection.node.variables && selection.node.variables.length > 0 && (
              <div className="inspector-section">
                <span className="inspector-section-title">Variáveis Críticas</span>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {selection.node.variables.map((v) => (
                    <div
                      key={v.name}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-surface-1)',
                        border: '1px solid var(--border-subtle)',
                        fontSize: 12,
                      }}
                    >
                      <span style={{ color: 'var(--text-secondary)' }}>{v.name}</span>
                      <span className="mono" style={{ fontWeight: 600 }}>
                        {v.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="inspector-section">
              <span className="inspector-section-title">Pontos-Chave</span>
              <ul style={{ paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5 }}>
                {selection.node.bullets.map((b, i) => (
                  <li key={i} style={{ color: 'var(--text-primary)' }}>
                    {b}
                  </li>
                ))}
              </ul>
            </div>

            {selection.node.pros && (
              <div className="inspector-section">
                <span className="inspector-section-title">Vantagens</span>
                {selection.node.pros.map((p, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, fontSize: 12.5, color: 'var(--sig-ok)' }}>
                    <CheckCircle2 size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span style={{ color: 'var(--text-primary)' }}>{p}</span>
                  </div>
                ))}
              </div>
            )}

            {selection.node.cons && (
              <div className="inspector-section">
                <span className="inspector-section-title">Trade-offs & Cuidados</span>
                {selection.node.cons.map((c, i) => (
                  <div key={i} style={{ display: 'flex', gap: 8, fontSize: 12.5, color: 'var(--sig-power)' }}>
                    <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span style={{ color: 'var(--text-primary)' }}>{c}</span>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
              {selection.node.linkedPathId && (
                <button
                  onClick={() => onSelectPath(selection.node.linkedPathId!)}
                  style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--accent)',
                    color: 'var(--text-on-accent)',
                    fontWeight: 600,
                    fontSize: 12.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  <Sparkles size={15} />
                  Ativar este Caminho em Todas as Visões
                </button>
              )}
              {selection.node.linkedBoardId && (
                <button
                  onClick={() => {
                    onSelectBoard(selection.node.linkedBoardId!);
                    onNavigateTab('3d');
                  }}
                  style={{
                    padding: '9px 14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--material-pill)',
                    border: '1px solid var(--border-default)',
                    fontWeight: 500,
                    fontSize: 12.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>Inspecionar Placa em 3D</span>
                  <ArrowRight size={14} />
                </button>
              )}
              {selection.node.linkedTab && selection.node.linkedTab !== 'mindmap' && (
                <button
                  onClick={() => onNavigateTab(selection.node.linkedTab!)}
                  style={{
                    padding: '9px 14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--accent-soft)',
                    border: '1px solid var(--accent-border)',
                    color: 'var(--accent)',
                    fontWeight: 600,
                    fontSize: 12.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>
                    Abrir módulo{' '}
                    {selection.node.linkedTab === '3d'
                      ? 'Bancada 3D'
                      : selection.node.linkedTab === 'schematic'
                      ? 'Esquema Elétrico'
                      : selection.node.linkedTab === 'thd'
                      ? 'Mods Baixo THD'
                      : 'Firmware ESP32'}
                  </span>
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
          </>
        )}

        {/* --- BOARD INSPECTOR --- */}
        {selection?.type === 'board' && (
          <>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(() => {
                const r = ROLE_LABELS[selection.board.roles[activePath]];
                return <span className={`badge ${r.cls}`}>No {pathProfile.shortName}: {r.label}</span>;
              })()}
            </div>

            <p style={{ fontSize: 13, lineHeight: 1.55 }}>{selection.board.functionDetail}</p>

            <div className="callout callout-accent">
              <Layers size={15} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Papel no Downsizing:</strong> {selection.board.downsizingNote}
              </div>
            </div>

            {selection.board.warnings.map((w, i) => (
              <div key={i} className="callout callout-danger">
                <AlertTriangle size={15} style={{ color: 'var(--sig-danger)', flexShrink: 0, marginTop: 2 }} />
                <div>{w}</div>
              </div>
            ))}

            <div className="inspector-section">
              <span className="inspector-section-title">CIs & Componentes Principais</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selection.board.ics.map((ic) => (
                  <span key={ic} className="badge badge-muted mono" style={{ fontWeight: 500 }}>
                    <Cpu size={11} />
                    {ic}
                  </span>
                ))}
              </div>
            </div>

            <div className="inspector-section">
              <span className="inspector-section-title">Conectores</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selection.board.connectors.map((c) => (
                  <span key={c} className="badge badge-muted mono">
                    <Cable size={11} />
                    {c}
                  </span>
                ))}
              </div>
            </div>

            {selection.board.modifications.length > 0 && (
              <div className="inspector-section">
                <span className="inspector-section-title">Modificações Possíveis nesta Placa</span>
                <ul style={{ paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5 }}>
                  {selection.board.modifications.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        {/* --- HARNESS INSPECTOR --- */}
        {selection?.type === 'harness' && (
          <>
            <div className="metric-tile">
              <span className="m-label">Interligação</span>
              <span className="m-val" style={{ fontSize: 14 }}>
                {BOARDS.find((b) => b.id === selection.harness.from)?.name} ↔{' '}
                {BOARDS.find((b) => b.id === selection.harness.to)?.name}
              </span>
              <span className="m-sub">{selection.harness.pins} · {selection.harness.voltage}</span>
            </div>

            <div className="inspector-section">
              <span className="inspector-section-title">Sinais Transportados</span>
              <p style={{ fontSize: 13 }}>{selection.harness.signals}</p>
            </div>

            <div className="callout callout-warn">
              <Wrench size={15} style={{ color: 'var(--sig-power)', flexShrink: 0, marginTop: 2 }} />
              <div>{selection.harness.notes}</div>
            </div>

            <div className="inspector-section">
              <span className="inspector-section-title">Ativo nos Caminhos</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selection.harness.activePaths.map((pid) => (
                  <span key={pid} className="badge badge-accent">
                    {PATH_PROFILES[pid].shortName}
                  </span>
                ))}
              </div>
            </div>
          </>
        )}

        {/* --- DEFAULT: CURRENT PATH SUMMARY --- */}
        {!selection && (
          <>
            <div className="grid-2" style={{ gap: 8 }}>
              <div className="metric-tile">
                <span className="m-label">Placas Sony</span>
                <span className="m-val">{pathProfile.boardsKeptCount} / 14</span>
                <span className="m-sub">-{pathProfile.boardsRemovedCount} removidas</span>
              </div>
              <div className="metric-tile">
                <span className="m-label">Massa Estimada</span>
                <span className="m-val" style={{ fontSize: 15 }}>
                  {pathProfile.estimatedMass}
                </span>
                <span className="m-sub">{pathProfile.estimatedVolumeReduction}</span>
              </div>
            </div>

            <div className="inspector-section">
              <span className="inspector-section-title">Caminho do Áudio</span>
              <p className="mono" style={{ fontSize: 11.5, padding: 10, background: 'var(--bg-surface-1)', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                {pathProfile.audioPath}
              </p>
            </div>

            <div className="inspector-section">
              <span className="inspector-section-title">Estado da Proteção</span>
              <div className={`callout ${activePath === 'level3' ? 'callout-danger' : 'callout-accent'}`}>
                <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>{pathProfile.protectionStatus}</div>
              </div>
            </div>

            <div className="inspector-section">
              <span className="inspector-section-title">Como Seguir (Passo a Passo)</span>
              <ol style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5 }}>
                {pathProfile.howToSteps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>

            <div className="inspector-section">
              <span className="inspector-section-title">Com o que Seguir (Peças)</span>
              <ul style={{ paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                {pathProfile.requiredParts.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>

            <div className="inspector-section">
              <span className="inspector-section-title">Chicotes Ativos ({HARNESSES.filter((h) => h.activePaths.includes(activePath)).length})</span>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Clique em qualquer nó do mapa mental, placa 3D ou conexão para inspecionar pinagem, mods e alertas.
              </p>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
