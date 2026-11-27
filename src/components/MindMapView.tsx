import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Maximize2,
  Minus,
  Network,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  MIND_CATEGORIES,
  MIND_EDGES,
  MIND_NODES,
  type MindCategory,
  type MindNode,
} from '../data/mindMapData';
import { PATH_PROFILES, type PathId } from '../data/rg22Data';
import type { MainTab } from './InspectorPanel';

interface MindMapViewProps {
  activePath: PathId;
  selectedNodeId: string | null;
  onSelectNode: (node: MindNode) => void;
  onSelectPath: (path: PathId) => void;
  onNavigateTab: (tab: MainTab) => void;
}

const CAT_COLORS: Record<MindCategory, string> = {
  root: 'var(--accent)',
  pecas: 'var(--sig-audio)',
  caminhos: 'var(--accent)',
  esp32: 'var(--sig-ok)',
  thd: 'var(--sig-audio)',
  termica: 'var(--sig-power)',
  protecao: 'var(--sig-danger)',
  bancada: 'var(--sig-power)',
};

export const MindMapView: React.FC<MindMapViewProps> = ({
  activePath,
  selectedNodeId,
  onSelectNode,
  onSelectPath,
  onNavigateTab,
}) => {
  const [viewMode, setViewMode] = useState<'guided' | 'canvas'>('guided');
  const containerRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(0.76);
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const [categoryFilter, setCategoryFilter] = useState<MindCategory | 'all'>('all');
  const [query, setQuery] = useState('');

  const nodeMap = useMemo(() => {
    const map = new Map<string, MindNode>();
    MIND_NODES.forEach((n) => map.set(n.id, n));
    return map;
  }, []);

  const matchedIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    const set = new Set<string>();
    MIND_NODES.forEach((n) => {
      const catOk = categoryFilter === 'all' || n.category === categoryFilter || n.category === 'root';
      const textOk =
        !q ||
        n.label.toLowerCase().includes(q) ||
        n.subtitle.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q) ||
        n.bullets.some((b) => b.toLowerCase().includes(q));
      if (catOk && textOk) set.add(n.id);
    });
    return set;
  }, [categoryFilter, query]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('.mind-node-card') || (e.target as HTMLElement).closest('.mind-hud')) {
      return;
    }
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setPan({
      x: dragStart.current.panX + (e.clientX - dragStart.current.x),
      y: dragStart.current.panY + (e.clientY - dragStart.current.y),
    });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    setZoom((z) => Math.min(1.6, Math.max(0.42, Number((z * factor).toFixed(3)))));
  };

  const resetView = () => {
    setPan({ x: 0, y: 0 });
    setZoom(0.76);
  };

  // --- GUIDED SIMPLE OVERVIEW (Easy & Fast to Read in 5 Seconds) ---
  if (viewMode === 'guided') {
    const comparePaths: { id: PathId; tag: string; headline: string; simpleDesc: string; difficulty: string }[] = [
      {
        id: 'level1',
        tag: 'Mais Fácil · 7 placas',
        headline: 'Nível 1 · Smart Receiver',
        simpleDesc: 'Tira só o CD e o Tape. Mantém o painel original com display VFD e o ESP32 manda comando por infravermelho.',
        difficulty: 'Baixa (sem cortar trilhas)',
      },
      {
        id: 'level2',
        tag: 'RECOMENDADO · 4 placas',
        headline: 'Nível 2 · ESP32 Nativo',
        simpleDesc: 'Tira 10 placas (incluindo o painel antigo). O ESP32 fala direto em 3,3 V com o BD3873FS e mantém toda a proteção original.',
        difficulty: 'Média (melhor custo × benefício)',
      },
      {
        id: 'level3',
        tag: 'Menor de Todos · 3 placas',
        headline: 'Nível 3 · Amp Puro',
        simpleDesc: 'Fica só transformador + placa de potência STK402-070S. Obrigatório comprar placa externa UPC1237 para não queimar caixas.',
        difficulty: 'Alta (exige proteção DC externa)',
      },
    ];

    const topicCards = MIND_NODES.filter((n) => n.parentId === 'root' || n.id === 'b_bancada');

    return (
      <div className="scroll-stage">
        <div className="scroll-container">
          {/* Header with Simple / Spatial Canvas Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 className="display" style={{ fontSize: 22, fontWeight: 700 }}>
                Entenda o Sony MHC-RG22 em 1 Minuto
              </h2>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                Resumo direto do que temos, qual caminho escolher e o que fazer agora — sem jargão escondido.
              </p>
            </div>
            <div className="segmented-control">
              <button className="seg-btn active" onClick={() => setViewMode('guided')}>
                <Compass size={14} /> Resumo Fácil
              </button>
              <button className="seg-btn" onClick={() => setViewMode('canvas')}>
                <Network size={14} /> Mapa Espacial (Nós)
              </button>
            </div>
          </div>

          {/* Step 1: 4 Simple Blocks of What We Have */}
          <section className="glass-card">
            <div className="card-header">
              <div>
                <h3 className="card-title">1. O que existe dentro do aparelho (14 placas → só 4 importam)</h3>
                <p className="card-subtitle">Você pode jogar fora mais de 70% do volume sem perder qualidade de som</p>
              </div>
              <button
                onClick={() => onNavigateTab('3d')}
                className="badge badge-accent"
                style={{ cursor: 'pointer', padding: '6px 12px', fontSize: 12 }}
              >
                Ver tudo no 3D <ArrowRight size={13} />
              </button>
            </div>

            <div className="grid-4">
              <div className="metric-tile">
                <span className="badge badge-ok" style={{ width: 'fit-content' }}>SEMPRE FICA</span>
                <span style={{ fontWeight: 600, fontSize: 13.5, marginTop: 4 }}>Energia + Amplificador</span>
                <span className="m-sub">3 placas: SUB TRANS, TRANS (T911) e POWER (STK402-070S, 40+40 W limpos).</span>
              </div>
              <div className="metric-tile">
                <span className="badge badge-accent" style={{ width: 'fit-content' }}>FICA NO NÍVEL 1 e 2</span>
                <span style={{ fontWeight: 600, fontSize: 13.5, marginTop: 4 }}>Placa Principal (MAIN)</span>
                <span className="m-sub">Tem o chip BD3873FS (volume de 1 dB), reguladores e proteção contra curto/DC (RY2).</span>
              </div>
              <div className="metric-tile">
                <span className="badge badge-muted" style={{ width: 'fit-content' }}>PODE REMOVER</span>
                <span style={{ fontWeight: 600, fontSize: 13.5, marginTop: 4 }}>CD + Fita + Painel Velho</span>
                <span className="m-sub">Até 10 placas descartáveis (carrossel 3 CDs, duplo deck, VFD –30 V, teclas oxidadas).</span>
              </div>
              <div className="metric-tile">
                <span className="badge badge-audio" style={{ width: 'fit-content' }}>NOVO CÉREBRO</span>
                <span style={{ fontWeight: 600, fontSize: 13.5, marginTop: 4 }}>ESP32 + DAC PCM5102A</span>
                <span className="m-sub">Adiciona Bluetooth/Wi-Fi, controla o BD3873FS em 3,3 V direto e usa fonte isolada 5V/1A.</span>
              </div>
            </div>
          </section>

          {/* Step 2: Choose Your Path */}
          <section className="glass-card">
            <div className="card-header">
              <div>
                <h3 className="card-title">2. Escolha o seu Caminho (clique para atualizar o 3D e os cálculos)</h3>
                <p className="card-subtitle">A barra de medição lá em cima mostra o ganho real de cada escolha</p>
              </div>
            </div>

            <div className="grid-3">
              {comparePaths.map((cp) => {
                const prof = PATH_PROFILES[cp.id];
                const isSelected = activePath === cp.id;
                return (
                  <div
                    key={cp.id}
                    onClick={() => onSelectPath(cp.id)}
                    className="glass-card interactive"
                    style={{
                      cursor: 'pointer',
                      borderColor: isSelected ? 'var(--accent)' : 'var(--border-subtle)',
                      background: isSelected ? 'var(--accent-soft)' : 'var(--bg-surface-1)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span className={`badge ${cp.id === 'level2' ? 'badge-accent' : 'badge-muted'}`}>{cp.tag}</span>
                        {isSelected && (
                          <span className="badge badge-ok">
                            <CheckCircle2 size={11} /> Ativo
                          </span>
                        )}
                      </div>
                      <h4 className="card-title" style={{ fontSize: 15.5 }}>
                        {cp.headline}
                      </h4>
                      <p style={{ fontSize: 12.5, color: 'var(--text-primary)', marginTop: 6 }}>{cp.simpleDesc}</p>
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', borderTop: '1px solid var(--border-subtle)', paddingTop: 8 }}>
                      <div>Dificuldade: <strong>{cp.difficulty}</strong></div>
                      <div>Tamanho: <strong>{prof.estimatedVolumeReduction}</strong></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Step 3: 7 Thematic Topics (Click to inspect or jump straight to module) */}
          <section className="glass-card">
            <div className="card-header">
              <div>
                <h3 className="card-title">3. Mapa de Assuntos (clique em qualquer tema para ver detalhes)</h3>
                <p className="card-subtitle">Tudo filtrado por tema: peças, ESP32, mods para baixo THD, térmica, proteção e defeitos crônicos</p>
              </div>
            </div>

            <div className="grid-2">
              {topicCards.map((node) => (
                <div
                  key={node.id}
                  onClick={() => onSelectNode(node)}
                  className="glass-card interactive"
                  style={{
                    cursor: 'pointer',
                    background: 'var(--bg-surface-1)',
                    borderColor: selectedNodeId === node.id ? 'var(--accent)' : 'var(--border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 9, height: 9, borderRadius: '50%', background: CAT_COLORS[node.category] }} />
                      <h4 className="card-title" style={{ fontSize: 14.5 }}>
                        {node.label}
                      </h4>
                    </div>
                    {node.critical && (
                      <span className="badge badge-danger">
                        <AlertTriangle size={10} /> Atenção
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{node.summary}</p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                    <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{node.subtitle}</span>
                    {node.linkedTab && node.linkedTab !== 'mindmap' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onNavigateTab(node.linkedTab!);
                        }}
                        style={{
                          fontSize: 11.5,
                          fontWeight: 600,
                          color: 'var(--accent)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        Abrir aba <ArrowRight size={12} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // --- SPATIAL NODE-GRAPH CANVAS MODE ---
  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={() => setDragging(false)}
      onWheel={handleWheel}
      onDoubleClick={resetView}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        cursor: dragging ? 'grabbing' : 'grab',
        backgroundImage: `radial-gradient(var(--canvas-dot) 1.25px, transparent 1.25px)`,
        backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
        backgroundPosition: `calc(50% + ${pan.x}px) calc(50% + ${pan.y}px)`,
        userSelect: 'none',
      }}
    >
      <div
        className="mind-hud"
        style={{
          position: 'absolute',
          top: 14,
          left: 14,
          right: 14,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
          pointerEvents: 'none',
          zIndex: 15,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: 5,
            borderRadius: 'var(--radius-md)',
            background: 'var(--material-panel)',
            backdropFilter: 'blur(20px)',
            border: '1px solid var(--border-subtle)',
            pointerEvents: 'auto',
            flexWrap: 'wrap',
          }}
        >
          <button
            onClick={() => setViewMode('guided')}
            style={{
              height: 28,
              padding: '0 10px',
              borderRadius: 8,
              fontSize: 11.5,
              fontWeight: 600,
              background: 'var(--accent)',
              color: 'var(--text-on-accent)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Compass size={13} /> Voltar ao Resumo Fácil
          </button>
          {MIND_CATEGORIES.map((c) => {
            const active = categoryFilter === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setCategoryFilter(c.id)}
                style={{
                  height: 28,
                  padding: '0 9px',
                  borderRadius: 8,
                  fontSize: 11.5,
                  fontWeight: active ? 600 : 500,
                  background: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '4px 10px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--material-panel)',
            backdropFilter: 'blur(20px)',
            border: '1px solid var(--border-subtle)',
            pointerEvents: 'auto',
          }}
        >
          <Search size={14} style={{ color: 'var(--text-secondary)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar nó..."
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-primary)',
              fontSize: 12,
              width: 170,
              fontFamily: 'inherit',
            }}
          />
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: '0 0',
          transition: dragging ? 'none' : 'transform 220ms var(--ease-spring)',
        }}
      >
        <svg
          width="2400"
          height="1600"
          viewBox="-1200 -800 2400 1600"
          style={{ position: 'absolute', left: -1200, top: -800, pointerEvents: 'none', overflow: 'visible' }}
        >
          {MIND_EDGES.map((edge) => {
            const from = nodeMap.get(edge.from);
            const to = nodeMap.get(edge.to);
            if (!from || !to) return null;
            const visible = matchedIds.has(from.id) && matchedIds.has(to.id);
            const isHighlightedPath = to.highlightPaths?.includes(activePath);
            const midX = (from.x + to.x) / 2;
            const pathD = `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`;
            return (
              <path
                key={`${edge.from}-${edge.to}`}
                d={pathD}
                fill="none"
                stroke={isHighlightedPath ? 'var(--accent)' : CAT_COLORS[to.category]}
                strokeWidth={isHighlightedPath ? 3 : 1.75}
                strokeOpacity={visible ? (isHighlightedPath ? 0.95 : 0.45) : 0.1}
                strokeDasharray={to.critical ? '6 4' : undefined}
              />
            );
          })}
        </svg>

        {MIND_NODES.map((node) => {
          const isRoot = node.category === 'root';
          const isSelected = selectedNodeId === node.id;
          const isVisible = matchedIds.has(node.id);
          const isActivePathNode = node.linkedPathId === activePath;
          return (
            <div
              key={node.id}
              className="mind-node-card"
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode(node);
                setPan({ x: -node.x * zoom, y: -node.y * zoom });
              }}
              style={{
                position: 'absolute',
                left: node.x,
                top: node.y,
                transform: 'translate(-50%, -50%)',
                width: isRoot ? 280 : 238,
                padding: isRoot ? '14px 16px' : '11px 13px',
                borderRadius: isRoot ? 'var(--radius-lg)' : 'var(--radius-md)',
                background: isRoot ? 'var(--bg-surface-1)' : 'var(--material-card)',
                backdropFilter: 'blur(20px)',
                border: `1.5px solid ${
                  isSelected || isActivePathNode
                    ? 'var(--accent)'
                    : node.critical
                    ? 'rgba(239, 68, 68, 0.45)'
                    : 'var(--border-default)'
                }`,
                boxShadow: isSelected || isActivePathNode ? 'var(--shadow-lg)' : 'var(--shadow-md)',
                opacity: isVisible ? 1 : 0.18,
                cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: CAT_COLORS[node.category] }} />
                {isActivePathNode && (
                  <span className="badge badge-accent" style={{ fontSize: 10 }}>
                    <Sparkles size={10} /> Ativo
                  </span>
                )}
              </div>
              <div className="display" style={{ fontSize: isRoot ? 16.5 : 13.5, fontWeight: 600 }}>
                {node.label}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>{node.subtitle}</div>
            </div>
          );
        })}
      </div>

      <div
        className="mind-hud"
        style={{
          position: 'absolute',
          bottom: 14,
          right: 14,
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          padding: 4,
          borderRadius: 'var(--radius-md)',
          background: 'var(--material-panel)',
          backdropFilter: 'blur(20px)',
          border: '1px solid var(--border-subtle)',
          zIndex: 15,
        }}
      >
        <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => setZoom((z) => Math.max(0.42, Number((z - 0.12).toFixed(2))))}>
          <Minus size={14} />
        </button>
        <span className="mono" style={{ fontSize: 11.5, minWidth: 44, textAlign: 'center' }}>
          {Math.round(zoom * 100)}%
        </span>
        <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.12).toFixed(2))))}>
          <Plus size={14} />
        </button>
        <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={resetView}>
          <RotateCcw size={14} />
        </button>
        <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => { setCategoryFilter('all'); setQuery(''); setPan({ x: 0, y: 0 }); setZoom(0.68); }}>
          <Maximize2 size={14} />
        </button>
      </div>
    </div>
  );
};
