import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Flame,
  Info,
  Wrench,
} from 'lucide-react';
import {
  BOARDS,
  CHRONIC_DEFECTS,
  PATH_PROFILES,
  SERVICE_COMMANDS,
  THD_MODS,
  type BoardSpec,
  type PathId,
} from '../data/rg22Data';

interface ThdModsViewProps {
  activePath: PathId;
  onSelectBoard: (board: BoardSpec) => void;
}

export const ThdModsView: React.FC<ThdModsViewProps> = ({ activePath, onSelectBoard }) => {
  const [enabledMods, setEnabledMods] = useState<string[]>([
    'star_ground',
    'recap_psu',
    'dac_attenuator',
  ]);

  // Interactive Sanyo Thermal Budget Calculator
  const [ta, setTa] = useState(50); // Ambient temp inside case (°C)
  const [pd, setPd] = useState(42); // Power dissipation (42W musical, up to 63W sine)
  const [thetaCa, setThetaCa] = useState(1.4); // Heatsink thermal resistance (°C/W)

  const toggleMod = (id: string) => {
    setEnabledMods((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const pathProfile = PATH_PROFILES[activePath];

  const sim = useMemo(() => {
    let thd5w = pathProfile.baseThd5W;
    let thd40w = pathProfile.baseThd40W;
    let noiseDb = pathProfile.baseNoiseFloorDb;

    THD_MODS.forEach((m) => {
      if (enabledMods.includes(m.id) && m.compatiblePaths.includes(activePath)) {
        thd5w += m.thd5wDelta;
        thd40w += m.thd40wDelta;
        noiseDb -= m.noiseFloorGainDb;
      }
    });

    // Respect honest physical silicon floor of STK402-070S IMST hybrid
    return {
      thd5w: Math.max(0.006, Number(thd5w.toFixed(4))),
      thd40w: Math.max(0.22, Number(thd40w.toFixed(3))),
      noiseDb: Math.max(-106, Math.round(noiseDb)),
      activeCount: THD_MODS.filter((m) => enabledMods.includes(m.id) && m.compatiblePaths.includes(activePath)).length,
    };
  }, [activePath, enabledMods, pathProfile]);

  // Sanyo STK402-070 equations: N=4 internal transistors, θj-c = 3.2 °C/W
  const tc = ta + pd * thetaCa;
  const tj = tc + (pd / 4) * 3.2;
  const maxThetaReq = Math.min((125 - ta) / pd, (150 - ta) / pd - 3.2 / 4);
  const thermalOk = tc < 125 && tj < 150;

  return (
    <div className="scroll-stage">
      <div className="scroll-container">
        {/* Live Low-THD Simulator Summary */}
        <section className="glass-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Laboratório de Modificações para Baixo THD &amp; Ruído</h2>
              <p className="card-subtitle">
                Ative ou desative mods abaixo para simular o impacto elétrico real no {pathProfile.shortName}
              </p>
            </div>
            <span className="badge badge-accent">{sim.activeCount} mods ativos</span>
          </div>

          <div className="grid-4" style={{ marginBottom: 14 }}>
            <div className="metric-tile">
              <span className="m-label">THD Estimado @ 5 W / 1 kHz</span>
              <span className="m-val" style={{ color: 'var(--accent)' }}>
                {sim.thd5w.toFixed(4)}%
              </span>
              <span className="m-sub">Datasheet base: 0,0100% típico</span>
            </div>
            <div className="metric-tile">
              <span className="m-label">THD Estimado @ 40 W / 6 Ω</span>
              <span className="m-val">{sim.thd40w.toFixed(2)}%</span>
              <span className="m-sub">Limite limpo Sanyo: ≤ 0,40%</span>
            </div>
            <div className="metric-tile">
              <span className="m-label">Piso de Ruído (Noise Floor)</span>
              <span className="m-val" style={{ color: 'var(--sig-ok)' }}>
                {sim.noiseDb} dBV
              </span>
              <span className="m-sub">Ganho real contra hum 60/120 Hz</span>
            </div>
            <div className="metric-tile">
              <span className="m-label">Teto Físico do Silício</span>
              <span className="m-val" style={{ fontSize: 14 }}>
                STK402-070S IMST
              </span>
              <span className="m-sub">Mods eliminam distorções externas</span>
            </div>
          </div>

          <div className="callout callout-accent" style={{ marginBottom: 16 }}>
            <Info size={15} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Realidade de Engenharia:</strong> Nenhuma modificação altera o casamento interno dos 16 transistores selados no híbrido STK402-070S (nem aumenta a potência limpa sem trocar o transformador T911). O ganho real vem de eliminar ripple de fonte, loops de terra, absorção dielétrica em capacitores de 2003 e saturação na entrada do pré.
            </div>
          </div>

          <div className="grid-2">
            {THD_MODS.map((m) => {
              const compatible = m.compatiblePaths.includes(activePath);
              const checked = enabledMods.includes(m.id) && compatible;
              return (
                <div
                  key={m.id}
                  onClick={() => compatible && toggleMod(m.id)}
                  className="glass-card interactive"
                  style={{
                    cursor: compatible ? 'pointer' : 'not-allowed',
                    opacity: compatible ? 1 : 0.42,
                    borderColor: checked ? 'var(--accent-border)' : 'var(--border-subtle)',
                    background: checked ? 'var(--accent-soft)' : 'var(--bg-surface-1)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                        <span className="badge badge-muted">{m.category}</span>
                        <span className="badge badge-muted">{m.boardName}</span>
                        <span className="badge badge-muted">Dif.: {m.difficulty}</span>
                      </div>
                      <h3 className="card-title" style={{ fontSize: 14.5 }}>
                        {m.title}
                      </h3>
                    </div>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!compatible}
                      onChange={() => {}}
                      style={{ width: 18, height: 18, accentColor: 'var(--accent)', marginTop: 2 }}
                    />
                  </div>

                  <p style={{ fontSize: 12.5, marginTop: 8, color: 'var(--text-primary)' }}>{m.whatItDoes}</p>
                  <p style={{ fontSize: 12, marginTop: 6, color: 'var(--text-secondary)' }}>
                    <strong>Por que reduz THD:</strong> {m.whyItLowersThd}
                  </p>
                  <div className="mono" style={{ fontSize: 11, marginTop: 8, color: 'var(--accent)' }}>
                    Peças: {m.components}
                  </div>
                  <div style={{ fontSize: 11, marginTop: 6, color: 'var(--sig-power)' }}>
                    Cuidado: {m.precautions}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Interactive Sanyo Thermal Budget Calculator */}
        <section className="glass-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Calculadora Térmica Sanyo STK402-070S (N = 4 · θj-c = 3,2 °C/W)</h2>
              <p className="card-subtitle">
                Valide se o dissipador ou gabinete compactado mantém substrato Tc &lt; 125 °C e junção Tj &lt; 150 °C
              </p>
            </div>
            <span className={`badge ${thermalOk ? 'badge-ok' : 'badge-danger'}`}>
              {thermalOk ? <CheckCircle2 size={12} /> : <Flame size={12} />}
              {thermalOk ? 'Dentro do Limite Sanyo' : 'RISCO TÉRMICO — Exige Ventoinha'}
            </span>
          </div>

          <div className="grid-3" style={{ marginBottom: 14 }}>
            <label className="metric-tile" style={{ gap: 8 }}>
              <span className="m-label">Temp. Ambiente Interna (Ta): <strong className="mono">{ta} °C</strong></span>
              <input type="range" min={25} max={65} value={ta} onChange={(e) => setTa(Number(e.target.value))} />
              <span className="m-sub">Padrão Sanyo: 50 °C em gabinete fechado</span>
            </label>
            <label className="metric-tile" style={{ gap: 8 }}>
              <span className="m-label">Dissipação Interna (Pd): <strong className="mono">{pd} W</strong></span>
              <input type="range" min={15} max={63} value={pd} onChange={(e) => setPd(Number(e.target.value))} />
              <span className="m-sub">42 W musical (1/8 Po) · 63 W senoide 1 kHz</span>
            </label>
            <label className="metric-tile" style={{ gap: 8 }}>
              <span className="m-label">Dissipador (θc-a): <strong className="mono">{thetaCa.toFixed(2)} °C/W</strong></span>
              <input
                type="range"
                min={0.6}
                max={3.0}
                step={0.05}
                value={thetaCa}
                onChange={(e) => setThetaCa(Number(e.target.value))}
              />
              <span className="m-sub">Máx. permitido p/ este cenário: {maxThetaReq.toFixed(2)} °C/W</span>
            </label>
          </div>

          <div className="grid-3">
            <div className="metric-tile">
              <span className="m-label">Temperatura do Substrato (Tc)</span>
              <span className="m-val" style={{ color: tc < 125 ? 'var(--sig-ok)' : 'var(--sig-danger)' }}>
                {tc.toFixed(1)} °C
              </span>
              <span className="m-sub">Limite máximo: 125,0 °C</span>
            </div>
            <div className="metric-tile">
              <span className="m-label">Temperatura de Junção (Tj)</span>
              <span className="m-val" style={{ color: tj < 150 ? 'var(--sig-ok)' : 'var(--sig-danger)' }}>
                {tj.toFixed(1)} °C
              </span>
              <span className="m-sub">Limite máximo: 150,0 °C</span>
            </div>
            <div className="metric-tile">
              <span className="m-label">Resistência Térmica Exigida</span>
              <span className="m-val" style={{ color: 'var(--accent)' }}>
                &lt; {maxThetaReq.toFixed(2)} °C/W
              </span>
              <span className="m-sub">Base Sanyo (50 °C / 42 W): &lt; 1,58 °C/W</span>
            </div>
          </div>
        </section>

        {/* 7 Chronic Bench Defects + Service Commands */}
        <section className="glass-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">7 Defeitos Crônicos de Bancada &amp; Comandos de Serviço</h2>
              <p className="card-subtitle">
                Estabilize o equipamento antes de modificar — clique na placa para inspecionar seus alertas
              </p>
            </div>
            <span className="badge badge-warn">
              <Wrench size={11} /> Checklist Pré-Mod
            </span>
          </div>

          <div className="grid-3" style={{ marginBottom: 14 }}>
            {SERVICE_COMMANDS.map((cmd) => (
              <div key={cmd.name} className="metric-tile">
                <span className="m-label">{cmd.name}</span>
                <span className="mono" style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)', marginTop: 2 }}>
                  {cmd.keys}
                </span>
                <span className="m-sub">{cmd.result}</span>
              </div>
            ))}
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Sintoma em Bancada</th>
                  <th>Causa Recorrente</th>
                  <th>Procedimento de Reparo</th>
                  <th>Placa</th>
                </tr>
              </thead>
              <tbody>
                {CHRONIC_DEFECTS.map((d) => {
                  const board = BOARDS.find((b) => b.id === d.boardId);
                  return (
                    <tr key={d.symptom}>
                      <td style={{ fontWeight: 600 }}>{d.symptom}</td>
                      <td style={{ color: 'var(--sig-power)' }}>{d.cause}</td>
                      <td>{d.procedure}</td>
                      <td>
                        {board && (
                          <button
                            onClick={() => onSelectBoard(board)}
                            className="badge badge-accent"
                            style={{ cursor: 'pointer' }}
                          >
                            {board.name}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {activePath === 'level3' && (
            <div className="callout callout-danger" style={{ marginTop: 14 }}>
              <AlertTriangle size={16} style={{ color: 'var(--sig-danger)', flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Checklist Obrigatório Nível 3 (POWER Board isolada):</strong> Sempre ligar com lâmpada série de 60–100 W → (1) Conferir simetria +B/–B (±30..36 V DC) → (2) Aplicar 3,3–5 V na base de Q504 e confirmar –36 V no pino 12 do IC501 → (3) Medir offset DC nas saídas (&lt; ±70 mV) → (4) Instalar placa UPC1237 externa → (5) Garantir controle de volume antes dos 30 dB de ganho fixo.
              </div>
            </div>
          )}
        </section>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: 'var(--text-tertiary)', paddingTop: 4 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Activity size={13} /> Dados baseados no Manual de Serviço Sony HCD-GX30/RG22/RG33 Ver. 1.3 + Datasheets Sanyo &amp; ROHM.
          </span>
          <span className="mono">© 2026 Totally Accurate Labs · MADE BY T.A.L.</span>
        </div>
      </div>
    </div>
  );
};
