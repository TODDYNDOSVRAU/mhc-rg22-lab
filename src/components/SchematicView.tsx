import React, { useState } from 'react';
import { AlertTriangle, Cable, Cpu, ShieldAlert, Zap } from 'lucide-react';
import {
  BD3873_PINOUT,
  BOARDS,
  HARNESSES,
  PATH_PROFILES,
  STK402_PINOUT,
  type BoardSpec,
  type HarnessSpec,
  type PathId,
} from '../data/rg22Data';

interface SchematicViewProps {
  activePath: PathId;
  onSelectBoard: (board: BoardSpec) => void;
  onSelectHarness: (harness: HarnessSpec) => void;
}

export const SchematicView: React.FC<SchematicViewProps> = ({
  activePath,
  onSelectBoard,
  onSelectHarness,
}) => {
  // Interactive BD3873FS 10-bit Serial Frame Simulator
  const [bdAddr, setBdAddr] = useState<'00' | '01' | '10'>('00');
  const [inSel, setInSel] = useState(0); // 0..2
  const [gainIdx, setGainIdx] = useState(0); // 0=18dB, 1=21dB, 2=24dB, 3=27dB
  const [surround, setSurround] = useState(false);
  const [volStep, setVolStep] = useState(24); // 0..63 preview
  const [bassLvl, setBassLvl] = useState(3); // 0..7
  const [trebleLvl, setTrebleLvl] = useState(3); // 0..7

  const data6 =
    bdAddr === '00'
      ? ((inSel & 0x7) << 3) | ((gainIdx & 0x3) << 1) | (surround ? 1 : 0)
      : bdAddr === '01'
      ? volStep & 0x3f
      : ((bassLvl & 0x7) << 3) | (trebleLvl & 0x7);

  const addr2 = bdAddr === '00' ? 0 : bdAddr === '01' ? 1 : 2;
  const frame10 = ((data6 & 0x3f) << 4) | addr2;
  const bits = Array.from({ length: 10 }, (_, i) => (frame10 >> (9 - i)) & 1);

  const activeHarnesses = HARNESSES.filter((h) => h.activePaths.includes(activePath));
  const clickBoard = (id: string) => {
    const b = BOARDS.find((x) => x.id === id);
    if (b) onSelectBoard(b);
  };

  const isKept = (id: string) => {
    const b = BOARDS.find((x) => x.id === id);
    if (!b) return false;
    const r = b.roles[activePath];
    return r === 'keep' || r === 'add';
  };

  return (
    <div className="scroll-stage">
      <div className="scroll-container">
        {/* Interactive Inter-Board Block Schematic */}
        <section className="glass-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Esquema Elétrico de Ligação das Placas ({PATH_PROFILES[activePath].shortName})</h2>
              <p className="card-subtitle">
                Fluxo de energia, áudio, controle serial e proteção — clique em qualquer bloco para abrir a ficha técnica no Inspetor
              </p>
            </div>
            <span className="badge badge-accent">{activeHarnesses.length} chicotes ativos</span>
          </div>

          <div style={{ width: '100%', overflowX: 'auto', paddingBottom: 4 }}>
            <svg viewBox="0 0 980 390" style={{ width: '100%', minWidth: 760, height: 'auto', display: 'block' }}>
              <defs>
                <marker id="arr-ac" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M0,1 L9,5 L0,9 z" fill="#f59e0b" />
                </marker>
                <marker id="arr-aud" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M0,1 L9,5 L0,9 z" fill="#a78bfa" />
                </marker>
                <marker id="arr-dig" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M0,1 L9,5 L0,9 z" fill="#7ee3ea" />
                </marker>
                <marker id="arr-prot" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M0,1 L9,5 L0,9 z" fill="#ef4444" />
                </marker>
              </defs>

              {/* Zone Background Bands */}
              <rect x="10" y="12" width="960" height="112" rx="12" fill="rgba(245, 158, 11, 0.05)" stroke="rgba(245,158,11,0.22)" />
              <text x="24" y="30" fill="var(--sig-power)" fontSize="10.5" fontWeight="600" fontFamily="var(--font-mono)">
                ZONA DE ENERGIA &amp; POTÊNCIA (AC → ±30..36 V DC)
              </text>

              <rect x="10" y="138" width="960" height="116" rx="12" fill="rgba(167, 139, 250, 0.05)" stroke="rgba(167,139,250,0.22)" />
              <text x="24" y="156" fill="var(--sig-audio)" fontSize="10.5" fontWeight="600" fontFamily="var(--font-mono)">
                CAMINHO DE ÁUDIO &amp; PROCESSAMENTO (I2S → DAC → BD3873FS → STK402-070S → RELÉ → CAIXAS 6 Ω)
              </text>

              <rect x="10" y="268" width="960" height="110" rx="12" fill="rgba(126, 227, 234, 0.05)" stroke="rgba(126,227,234,0.22)" />
              <text x="24" y="286" fill="var(--accent)" fontSize="10.5" fontWeight="600" fontFamily="var(--font-mono)">
                CONTROLE DIGITAL, STANDBY &amp; MALHA DE PROTEÇÃO (PROTECT ATIVO LOW)
              </text>

              {/* POWER ROW */}
              <g onClick={() => clickBoard('subtrans')} style={{ cursor: 'pointer' }}>
                <rect x="28" y="42" width="165" height="68" rx="10" fill="var(--bg-surface-1)" stroke="var(--sig-power)" strokeWidth="1.5" />
                <text x="40" y="64" fill="var(--text-primary)" fontSize="12.5" fontWeight="600">SUB TRANS Board</text>
                <text x="40" y="81" fill="var(--text-secondary)" fontSize="10.5">T901 (0,5W) · RY901</text>
                <text x="40" y="96" fill="var(--sig-power)" fontSize="10" fontFamily="var(--font-mono)">AC 127/220V · Q901</text>
              </g>

              <line x1="193" y1="76" x2="246" y2="76" stroke="#f59e0b" strokeWidth="2.2" markerEnd="url(#arr-ac)" />

              <g onClick={() => clickBoard('trans')} style={{ cursor: 'pointer' }}>
                <rect x="252" y="42" width="175" height="68" rx="10" fill="var(--bg-surface-1)" stroke="var(--sig-power)" strokeWidth="1.5" />
                <text x="264" y="64" fill="var(--text-primary)" fontSize="12.5" fontWeight="600">TRANS Board (T911)</text>
                <text x="264" y="81" fill="var(--text-secondary)" fontSize="10.5">S901 · F919/F920 · R920</text>
                <text x="264" y="96" fill="var(--sig-power)" fontSize="10" fontFamily="var(--font-mono)">Secundário AC → CN915</text>
              </g>

              <line x1="427" y1="76" x2="486" y2="76" stroke="#f59e0b" strokeWidth="2.2" markerEnd="url(#arr-ac)" />

              <g onClick={() => clickBoard('power')} style={{ cursor: 'pointer' }}>
                <rect x="492" y="42" width="235" height="68" rx="10" fill="var(--bg-surface-1)" stroke="var(--sig-danger)" strokeWidth="1.8" />
                <text x="504" y="64" fill="var(--text-primary)" fontSize="12.5" fontWeight="700">POWER Board · STK402-070S</text>
                <text x="504" y="81" fill="var(--text-secondary)" fontSize="10.5">±B (±30..36V) · C546 · R511/R561</text>
                <text x="504" y="96" fill="var(--sig-danger)" fontSize="10" fontFamily="var(--font-mono)">Q581 → –36V Pin 12 (Sufixo S)</text>
              </g>

              <g onClick={() => clickBoard('psu5v')} style={{ cursor: 'pointer', opacity: isKept('psu5v') ? 1 : 0.25 }}>
                <rect x="762" y="42" width="190" height="68" rx="10" fill="var(--bg-surface-1)" stroke="var(--sig-ok)" strokeWidth="1.5" strokeDasharray={isKept('psu5v') ? undefined : '4 3'} />
                <text x="774" y="64" fill="var(--text-primary)" fontSize="12.5" fontWeight="600">Fonte Isolada 5V/1A</text>
                <text x="774" y="81" fill="var(--text-secondary)" fontSize="10.5">Dedicada p/ ESP32 + DAC</text>
                <text x="774" y="96" fill="var(--sig-ok)" fontSize="10" fontFamily="var(--font-mono)">Filtro LC · Nunca T901</text>
              </g>

              {/* AUDIO ROW */}
              <g onClick={() => clickBoard('dac')} style={{ cursor: 'pointer', opacity: isKept('dac') ? 1 : 0.25 }}>
                <rect x="28" y="170" width="195" height="70" rx="10" fill="var(--bg-surface-1)" stroke="var(--sig-audio)" strokeWidth="1.5" />
                <text x="40" y="192" fill="var(--text-primary)" fontSize="12.5" fontWeight="600">DAC I2S PCM5102A</text>
                <text x="40" y="209" fill="var(--text-secondary)" fontSize="10.5">2,1 Vrms → Divisor ~450 mV</text>
                <text x="40" y="224" fill="var(--sig-audio)" fontSize="10" fontFamily="var(--font-mono)">SNR 112 dB · 32-bit I2S</text>
              </g>

              <line x1="223" y1="205" x2="274" y2="205" stroke="#a78bfa" strokeWidth="2.2" markerEnd="url(#arr-aud)" opacity={isKept('dac') ? 1 : 0.25} />

              <g onClick={() => clickBoard('main')} style={{ cursor: 'pointer', opacity: isKept('main') ? 1 : 0.25 }}>
                <rect x="280" y="170" width="255" height="70" rx="10" fill="var(--bg-surface-1)" stroke="var(--sig-audio)" strokeWidth="1.8" />
                <text x="292" y="192" fill="var(--text-primary)" fontSize="12.5" fontWeight="700">MAIN Board · BD3873FS + IC303</text>
                <text x="292" y="209" fill="var(--text-secondary)" fontSize="10.5">Vol 1 dB · EQ · NJM4565D · IC801–804</text>
                <text x="292" y="224" fill="var(--accent)" fontSize="10" fontFamily="var(--font-mono)">CN502/CN503 (13P+13P) ↔ POWER</text>
              </g>

              <line x1="535" y1="205" x2="588" y2="205" stroke="#a78bfa" strokeWidth="2.2" markerEnd="url(#arr-aud)" />

              <g
                onClick={() => clickBoard(activePath === 'level3' ? 'upc1237' : 'main')}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x="594"
                  y="170"
                  width="185"
                  height="70"
                  rx="10"
                  fill="var(--bg-surface-1)"
                  stroke="var(--sig-danger)"
                  strokeWidth="1.5"
                />
                <text x="606" y="192" fill="var(--text-primary)" fontSize="12.5" fontWeight="600">
                  {activePath === 'level3' ? 'Proteção UPC1237' : 'Relé RY2 + DC Detect'}
                </text>
                <text x="606" y="209" fill="var(--text-secondary)" fontSize="10.5">
                  {activePath === 'level3' ? 'Módulo Externo Obrigatório' : 'Q809/Q810 → Q805/Q806'}
                </text>
                <text x="606" y="224" fill="var(--sig-danger)" fontSize="10" fontFamily="var(--font-mono)">
                  Anti-pop 2,5 s · Corte DC
                </text>
              </g>

              <line x1="779" y1="205" x2="824" y2="205" stroke="#a78bfa" strokeWidth="2.2" markerEnd="url(#arr-aud)" />

              <g>
                <rect x="830" y="170" width="122" height="70" rx="10" fill="var(--bg-surface-2)" stroke="var(--border-strong)" />
                <text x="844" y="194" fill="var(--text-primary)" fontSize="12.5" fontWeight="600">Caixas 6 Ω</text>
                <text x="844" y="211" fill="var(--text-secondary)" fontSize="10.5">40+40 W limpos</text>
                <text x="844" y="226" fill="var(--text-secondary)" fontSize="10" fontFamily="var(--font-mono)">0,4% THD máx.</text>
              </g>

              {/* CONTROL ROW */}
              <g onClick={() => clickBoard('esp32')} style={{ cursor: 'pointer', opacity: isKept('esp32') ? 1 : 0.25 }}>
                <rect x="28" y="298" width="245" height="68" rx="10" fill="var(--bg-surface-1)" stroke="var(--accent)" strokeWidth="1.8" />
                <text x="40" y="320" fill="var(--text-primary)" fontSize="12.5" fontWeight="700">ESP32-WROOM-32 (3,3 V)</text>
                <text x="40" y="337" fill="var(--text-secondary)" fontSize="10.5">BT A2DP · Wi-Fi · SC/SI · PWM Fan</text>
                <text x="40" y="352" fill="var(--accent)" fontSize="10" fontFamily="var(--font-mono)">GPIO 18/19 → BD3873FS | 16/17/21/34</text>
              </g>

              <line x1="273" y1="332" x2="346" y2="332" stroke="#7ee3ea" strokeWidth="2" markerEnd="url(#arr-dig)" opacity={isKept('esp32') ? 1 : 0.25} />

              <g onClick={() => clickBoard('panel')} style={{ cursor: 'pointer', opacity: isKept('panel') ? 1 : 0.28 }}>
                <rect x="352" y="298" width="225" height="68" rx="10" fill="var(--bg-surface-1)" stroke="var(--border-strong)" strokeWidth="1.4" strokeDasharray={isKept('panel') ? undefined : '5 4'} />
                <text x="364" y="320" fill="var(--text-primary)" fontSize="12.5" fontWeight="600">PANEL + REM + KEY (CN601)</text>
                <text x="364" y="337" fill="var(--text-secondary)" fontSize="10.5">IC601 LC876662W · VFD –30 V</text>
                <text x="364" y="352" fill="var(--text-secondary)" fontSize="10" fontFamily="var(--font-mono)">
                  {isKept('panel') ? 'ATIVA (SIRCS 40 kHz)' : 'REMOVIDA (Substituída ESP32)'}
                </text>
              </g>

              <g onClick={() => clickBoard('cd')} style={{ cursor: 'pointer', opacity: isKept('cd') ? 1 : 0.22 }}>
                <rect x="612" y="298" width="340" height="68" rx="10" fill="var(--bg-surface-1)" stroke="var(--border-default)" strokeDasharray={isKept('cd') ? undefined : '5 4'} />
                <text x="624" y="320" fill="var(--text-primary)" fontSize="12.5" fontWeight="600">Bloco CD (5 Placas) + Tape + Video + Sensor</text>
                <text x="624" y="337" fill="var(--text-secondary)" fontSize="10.5">CDM58F-K6 · KSM-213D · CWL43FF48</text>
                <text x="624" y="352" fill="var(--text-secondary)" fontSize="10" fontFamily="var(--font-mono)">
                  {isKept('cd') ? 'ATIVA (Original de fábrica)' : 'DESCARTADA (-7 placas no Debloat)'}
                </text>
              </g>
            </svg>
          </div>
        </section>

        {/* Interactive BD3873FS 10-bit Serial Frame Builder */}
        <section className="glass-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Simulador de Quadro Serial 10 Bits — ROHM BD3873FS (SC / SI em 3,3 V)</h2>
              <p className="card-subtitle">
                MSB primeiro (D9 → D0) · Captura na borda de subida de SC · Latch na descida · Pulso mín. 2,0 µs · Término obrigatório SC=LOW, SI=LOW
              </p>
            </div>
            <span className="badge badge-accent mono">
              0x{frame10.toString(16).toUpperCase().padStart(3, '0')} · 0b{bits.join('')}
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 14, alignItems: 'center' }}>
            <div className="segmented-control">
              {(
                [
                  ['00', '00 · Entrada / Ganho / Surround'],
                  ['01', '01 · Volume (0 a –87 dB)'],
                  ['10', '10 · Graves & Agudos'],
                ] as ['00' | '01' | '10', string][]
              ).map(([addr, label]) => (
                <button
                  key={addr}
                  className={`seg-btn ${bdAddr === addr ? 'active' : ''}`}
                  onClick={() => setBdAddr(addr)}
                >
                  {label}
                </button>
              ))}
            </div>

            {bdAddr === '00' && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', fontSize: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  Entrada:
                  <select
                    value={inSel}
                    onChange={(e) => setInSel(Number(e.target.value))}
                    style={{ background: 'var(--bg-surface-1)', color: 'var(--text-primary)', border: '1px solid var(--border-default)', borderRadius: 6, padding: '4px 8px' }}
                  >
                    <option value={0}>A (DAC ESP32)</option>
                    <option value={1}>B (Auxiliar)</option>
                    <option value={2}>C (Tuner / Reserva)</option>
                  </select>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  Ganho:
                  <select
                    value={gainIdx}
                    onChange={(e) => setGainIdx(Number(e.target.value))}
                    style={{ background: 'var(--bg-surface-1)', color: 'var(--text-primary)', border: '1px solid var(--border-default)', borderRadius: 6, padding: '4px 8px' }}
                  >
                    <option value={0}>18 dB (Recomendado p/ DAC)</option>
                    <option value={1}>21 dB</option>
                    <option value={2}>24 dB</option>
                    <option value={3}>27 dB</option>
                  </select>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input type="checkbox" checked={surround} onChange={(e) => setSurround(e.target.checked)} />
                  Surround Interno
                </label>
              </div>
            )}

            {bdAddr === '01' && (
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>
                Código Volume (6 bits):
                <input type="range" min={0} max={63} value={volStep} onChange={(e) => setVolStep(Number(e.target.value))} />
                <span className="mono">{volStep} / 63</span>
              </label>
            )}

            {bdAddr === '10' && (
              <div style={{ display: 'flex', gap: 16, fontSize: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  Bass:
                  <input type="range" min={0} max={7} value={bassLvl} onChange={(e) => setBassLvl(Number(e.target.value))} />
                  <span className="mono">{bassLvl}</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  Treble:
                  <input type="range" min={0} max={7} value={trebleLvl} onChange={(e) => setTrebleLvl(Number(e.target.value))} />
                  <span className="mono">{trebleLvl}</span>
                </label>
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, minmax(0, 1fr))', gap: 6 }}>
            {bits.map((b, i) => {
              const bitName = `D${9 - i}`;
              const isAddr = i >= 8;
              const isUnused = i === 6 || i === 7;
              return (
                <div
                  key={bitName}
                  style={{
                    padding: '10px 6px',
                    borderRadius: 8,
                    textAlign: 'center',
                    background: isAddr
                      ? 'var(--accent-soft)'
                      : isUnused
                      ? 'var(--material-pill)'
                      : b
                      ? 'var(--sig-audio-soft)'
                      : 'var(--bg-surface-1)',
                    border: `1px solid ${isAddr ? 'var(--accent-border)' : 'var(--border-subtle)'}`,
                  }}
                >
                  <div className="mono" style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                    {bitName}
                  </div>
                  <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: isAddr ? 'var(--accent)' : 'var(--text-primary)' }}>
                    {b}
                  </div>
                  <div style={{ fontSize: 9.5, color: 'var(--text-tertiary)' }}>
                    {isAddr ? 'ADDR' : isUnused ? 'N/U' : 'DATA'}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Active Harnesses Table */}
        <section className="glass-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Mapa de Conectores &amp; Chicotes ({activeHarnesses.length} ativos neste caminho)</h2>
              <p className="card-subtitle">Clique em qualquer linha para abrir os detalhes completos no Inspetor</p>
            </div>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Conector / Chicote</th>
                  <th>Vias</th>
                  <th>Tensão / Domínio</th>
                  <th>Sinais Transportados</th>
                </tr>
              </thead>
              <tbody>
                {activeHarnesses.map((h) => (
                  <tr key={h.id} onClick={() => onSelectHarness(h)} style={{ cursor: 'pointer' }}>
                    <td style={{ fontWeight: 600 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <Cable size={13} style={{ color: 'var(--accent)' }} />
                        {h.label}
                      </span>
                    </td>
                    <td className="mono">{h.pins}</td>
                    <td className="mono" style={{ color: 'var(--text-secondary)' }}>
                      {h.voltage}
                    </td>
                    <td>{h.signals}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* STK402-070S & BD3873FS Pinouts side-by-side */}
        <div className="grid-2">
          <section className="glass-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Pinagem STK402-070 / Alerta Sufixo S</h2>
                <p className="card-subtitle">Híbrido IMST 4189-SIP15 (16 transistores internos)</p>
              </div>
              <span className="badge badge-danger">
                <ShieldAlert size={11} /> Pino 12 Crítico
              </span>
            </div>

            <div className="callout callout-danger" style={{ marginBottom: 12 }}>
              <AlertTriangle size={16} style={{ color: 'var(--sig-danger)', flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Divergência Sufixo S:</strong> No HCD-RG22 (STK402-070<strong>S</strong>), Q581 fornece ~–36 V ao pino 12 para liberar o mute. Nunca substitua por STK402-070 sem sufixo sem rastrear fisicamente a p. 33 do manual.
              </div>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Pino</th>
                    <th>Função</th>
                    <th>Descrição</th>
                  </tr>
                </thead>
                <tbody>
                  {STK402_PINOUT.map((p) => (
                    <tr key={p.pin} style={p.alert ? { background: 'var(--sig-danger-soft)' } : undefined}>
                      <td className="mono" style={{ fontWeight: 700 }}>
                        {p.pin}
                      </td>
                      <td className="mono" style={{ fontWeight: 600, color: p.alert ? 'var(--sig-danger)' : undefined }}>
                        {p.name}
                      </td>
                      <td>{p.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="glass-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Pinagem Completa ROHM BD3873FS (IC301)</h2>
                <p className="card-subtitle">SMD 24-SSOP-A · 0,01% THD · 15 µVrms ruído · 3,3 V direto</p>
              </div>
              <span className="badge badge-accent">
                <Cpu size={11} /> Pinos 13 &amp; 14 ESP32
              </span>
            </div>

            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Pino</th>
                    <th>Nome</th>
                    <th>Função</th>
                    <th>Pino</th>
                    <th>Nome</th>
                    <th>Função</th>
                  </tr>
                </thead>
                <tbody>
                  {BD3873_PINOUT.map((r) => (
                    <tr key={r.pL}>
                      <td className="mono" style={{ fontWeight: 600 }}>{r.pL}</td>
                      <td className="mono">{r.nL}</td>
                      <td>{r.fL}</td>
                      <td className="mono" style={{ fontWeight: 700, color: r.hiR ? 'var(--accent)' : undefined }}>{r.pR}</td>
                      <td className="mono" style={{ fontWeight: 700, color: r.hiR ? 'var(--accent)' : undefined }}>{r.nR}</td>
                      <td style={r.hiR ? { color: 'var(--accent)', fontWeight: 600 } : undefined}>{r.fR}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="callout callout-accent" style={{ marginTop: 12 }}>
              <Zap size={15} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>4 Malhas de Proteção Sony:</strong> (1) <code>STK MUTE</code> (PT8300 pin 19 → Q504 → Q503 → Q581 = –36 V pin 12); (2) <code>SYS MUTE</code> (Q313/Q314); (3) <code>Overload</code> (Q501/Q551 em R511/R561); (4) <code>DC Detect</code> (Q809/Q810 → Q805/Q806 desarma RY2 e derruba <code>PROTECT</code> para LOW).
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
