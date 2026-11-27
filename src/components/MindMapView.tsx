import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Maximize2,
  Minus,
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
import type { PathId } from '../data/rg22Data';

interface MindMapViewProps {
  activePath: PathId;
  selectedNodeId: string | null;
  onSelectNode: (node: MindNode) => void;
  onSelectPath: (path: PathId) => void;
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
}) => {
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
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setPan({ x: dragStart.current.panX + dx, y: dragStart.current.panY + dy });
  };

  const handlePointerUp = () => {
    setDragging(false);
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

  const focusNode = (node: MindNode) => {
    onSelectNode(node);
    setPan({ x: -node.x * zoom, y: -node.y * zoom });
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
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
      {/* Top Floating Apple HIG Filter + Search Pill */}
      <div
        className="mind-hud"
        style={{
          position: 'absolute',
          top: 16,
          left: 16,
          right: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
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
            padding: 6,
            borderRadius: 'var(--radius-md)',
            background: 'var(--material-panel)',
            backdropFilter: 'blur(20px)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-sm)',
            pointerEvents: 'auto',
            flexWrap: 'wrap',
          }}
        >
          {MIND_CATEGORIES.map((c) => {
            const active = categoryFilter === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setCategoryFilter(c.id)}
                style={{
                  height: 28,
                  padding: '0 10px',
                  borderRadius: 8,
                  fontSize: 11.5,
                  fontWeight: active ? 600 : 500,
                  background: active ? 'var(--accent-soft)' : 'transparent',
                  color: active ? 'var(--accent)' : 'var(--text-secondary)',
                  border: active ? '1px solid var(--accent-border)' : '1px solid transparent',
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
            boxShadow: 'var(--shadow-sm)',
            pointerEvents: 'auto',
          }}
        >
          <Search size={14} style={{ color: 'var(--text-secondary)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar nós (ex: BD3873FS, THD, RY2...)"
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-primary)',
              fontSize: 12,
              width: 210,
              fontFamily: 'inherit',
            }}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              style={{ fontSize: 11, color: 'var(--text-secondary)' }}
            >
              Limpar
            </button>
          )}
        </div>
      </div>

      {/* Spatial Canvas Transform Layer */}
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
        {/* Curved SVG Edges */}
        <svg
          width="2400"
          height="1600"
          viewBox="-1200 -800 2400 1600"
          style={{
            position: 'absolute',
            left: -1200,
            top: -800,
            pointerEvents: 'none',
            overflow: 'visible',
          }}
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

        {/* Mind Nodes */}
        {MIND_NODES.map((node) => {
          const isRoot = node.category === 'root';
          const isSelected = selectedNodeId === node.id;
          const isVisible = matchedIds.has(node.id);
          const isActivePathNode = node.linkedPathId === activePath;
          const accentColor = CAT_COLORS[node.category];

          return (
            <div
              key={node.id}
              className="mind-node-card"
              onClick={(e) => {
                e.stopPropagation();
                focusNode(node);
              }}
              style={{
                position: 'absolute',
                left: node.x,
                top: node.y,
                transform: 'translate(-50%, -50%)',
                width: isRoot ? 290 : 244,
                padding: isRoot ? '16px 18px' : '12px 14px',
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
                transition:
                  'opacity 200ms var(--ease-spring), border-color 180ms var(--ease-spring), transform 180ms var(--ease-spring)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 4 }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: accentColor,
                    flexShrink: 0,
                  }}
                />
                {node.critical && (
                  <span className="badge badge-danger" style={{ fontSize: 10 }}>
                    <AlertTriangle size={10} /> Crítico
                  </span>
                )}
                {isActivePathNode && (
                  <span className="badge badge-accent" style={{ fontSize: 10 }}>
                    <Sparkles size={10} /> Ativo
                  </span>
                )}
              </div>

              <div
                className="display"
                style={{
                  fontSize: isRoot ? 17 : 13.5,
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  lineHeight: 1.25,
                }}
              >
                {node.label}
              </div>
              <div
                style={{
                  fontSize: 11.5,
                  color: 'var(--text-secondary)',
                  marginTop: 3,
                  lineHeight: 1.35,
                }}
              >
                {node.subtitle}
              </div>

              {node.linkedPathId && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPath(node.linkedPathId!);
                    onSelectNode(node);
                  }}
                  style={{
                    marginTop: 8,
                    width: '100%',
                    padding: '5px 8px',
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 600,
                    background: isActivePathNode ? 'var(--accent)' : 'var(--material-pill)',
                    color: isActivePathNode ? 'var(--text-on-accent)' : 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {isActivePathNode ? 'Caminho Selecionado' : 'Ativar este Caminho'}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom-Left Help & Zoom Stepper Controls (WCAG 2.5.7 tap alternative + double-click reset) */}
      <div
        className="mind-hud"
        style={{
          position: 'absolute',
          bottom: 16,
          left: 16,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '6px 10px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--material-panel)',
          backdropFilter: 'blur(20px)',
          border: '1px solid var(--border-subtle)',
          fontSize: 11.5,
          color: 'var(--text-secondary)',
          zIndex: 15,
        }}
      >
        <span>Arraste o canvas · Scroll para zoom · Duplo clique centraliza · Clique no nó para inspecionar</span>
      </div>

      <div
        className="mind-hud"
        style={{
          position: 'absolute',
          bottom: 16,
          right: 16,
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
        <button
          className="icon-btn"
          style={{ width: 30, height: 30 }}
          onClick={() => setZoom((z) => Math.max(0.42, Number((z - 0.12).toFixed(2))))}
          title="Diminuir zoom"
          aria-label="Diminuir zoom"
        >
          <Minus size={14} />
        </button>
        <span className="mono" style={{ fontSize: 11.5, minWidth: 44, textAlign: 'center' }}>
          {Math.round(zoom * 100)}%
        </span>
        <button
          className="icon-btn"
          style={{ width: 30, height: 30 }}
          onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.12).toFixed(2))))}
          title="Aumentar zoom"
          aria-label="Aumentar zoom"
        >
          <Plus size={14} />
        </button>
        <button
          className="icon-btn"
          style={{ width: 30, height: 30 }}
          onClick={resetView}
          title="Centralizar mapa"
          aria-label="Centralizar mapa"
        >
          <RotateCcw size={14} />
        </button>
        <button
          className="icon-btn"
          style={{ width: 30, height: 30 }}
          onClick={() => {
            setCategoryFilter('all');
            setQuery('');
            setPan({ x: 0, y: 0 });
            setZoom(0.68);
          }}
          title="Ajustar todos os nós"
          aria-label="Ajustar todos os nós"
        >
          <Maximize2 size={14} />
        </button>
      </div>
    </div>
  );
};
