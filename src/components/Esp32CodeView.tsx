import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Cpu,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import {
  ESP32_GPIO_MAP,
  FIRMWARE_CODE,
  type FirmwareMode,
} from '../data/esp32Firmware';
import type { PathId } from '../data/rg22Data';

interface Esp32CodeViewProps {
  activePath: PathId;
}

export const Esp32CodeView: React.FC<Esp32CodeViewProps> = ({ activePath }) => {
  const defaultMode: FirmwareMode =
    activePath === 'level1' ? 'archA' : activePath === 'level3' ? 'archC' : 'archB';
  const [mode, setMode] = useState<FirmwareMode>(defaultMode);
  const [copied, setCopied] = useState(false);

  const current = FIRMWARE_CODE[mode];
  const pins = ESP32_GPIO_MAP.filter((p) => (mode === 'platformio' ? true : p.modes.includes(mode)));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="scroll-stage">
      <div className="scroll-container">
        {/* Logic Level Compatibility & Power Isolation Visual */}
        <div className="grid-2">
          <section className="glass-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Compatibilidade Lógica Direta (ESP32 3,3 V × BD3873FS)</h2>
                <p className="card-subtitle">Sem conversor de nível lógico — apenas resistores de proteção 470 Ω–1 kΩ</p>
              </div>
              <span className="badge badge-ok">
                <ShieldCheck size={12} /> +1,1 V de Margem
              </span>
            </div>

            <div style={{ marginTop: 12 }}>
              <div
                style={{
                  display: 'flex',
                  height: 28,
                  borderRadius: 8,
                  overflow: 'hidden',
                  border: '1px solid var(--border-subtle)',
                  fontSize: 10.5,
                  fontWeight: 600,
                }}
              >
                <div style={{ width: '18.2%', background: 'var(--sig-ok-soft)', color: 'var(--sig-ok)', display: 'grid', placeItems: 'center' }}>
                  LOW (0–1,0 V)
                </div>
                <div style={{ width: '21.8%', background: 'var(--material-pill)', color: 'var(--text-secondary)', display: 'grid', placeItems: 'center' }}>
                  Indef. (1,0–2,2 V)
                </div>
                <div style={{ width: '60%', background: 'var(--accent-soft)', color: 'var(--accent)', display: 'grid', placeItems: 'center', position: 'relative' }}>
                  HIGH VIH (2,2–5,5 V) · ESP32 = 3,3 V ✓
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 10.5, color: 'var(--text-secondary)' }} className="mono">
                <span>0,0 V</span>
                <span>1,0 V</span>
                <span>2,2 V</span>
                <span style={{ color: 'var(--accent)', fontWeight: 700 }}>3,3 V (ESP32)</span>
                <span>5,5 V</span>
              </div>
            </div>
          </section>

          <section className="glass-card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Regras Críticas de Áudio &amp; Alimentação do ESP32</h2>
                <p className="card-subtitle">Evita resets por pico de RF e piso de ruído sob ganho de 30 dB</p>
              </div>
              <span className="badge badge-danger">
                <Zap size={12} /> Obrigatório
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="callout callout-danger">
                <AlertTriangle size={15} style={{ color: 'var(--sig-danger)', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>NUNCA usar T901 (BU +5,6 V):</strong> O standby Sony suporta apenas 0,5 W. Use fonte isolada dedicada de <strong>5 V / 1 A</strong> com fusível primário e filtro LC.
                </div>
              </div>
              <div className="callout callout-warn">
                <Cpu size={15} style={{ color: 'var(--sig-power)', flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>DAC I2S Externo + Atenuador:</strong> Evite o DAC interno de 8 bits. Use <strong>PCM5102A</strong> com divisor resistivo passivo (2,1 Vrms → ~450 mVrms) antes do BD3873FS.
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Firmware Studio */}
        <section className="glass-card">
          <div className="card-header" style={{ flexWrap: 'wrap' }}>
            <div>
              <h2 className="card-title">{current.title}</h2>
              <p className="card-subtitle">{current.subtitle}</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div className="segmented-control">
                {(
                  [
                    ['archB', 'Arq. B · BD3873FS (Padrão)'],
                    ['archA', 'Arq. A · IR SIRCS'],
                    ['archC', 'Arq. C · DSP Direto'],
                    ['platformio', 'platformio.ini'],
                  ] as [FirmwareMode, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    className={`seg-btn ${mode === id ? 'active' : ''}`}
                    onClick={() => setMode(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                onClick={handleCopy}
                style={{
                  height: 36,
                  padding: '0 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: copied ? 'var(--sig-ok-soft)' : 'var(--accent)',
                  color: copied ? 'var(--sig-ok)' : 'var(--text-on-accent)',
                  fontWeight: 600,
                  fontSize: 12,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copiado' : 'Copiar Código'}
              </button>
            </div>
          </div>

          <div className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 8 }}>
            Arquivo: {current.filename}
          </div>
          <pre className="code-block">{current.code}</pre>
        </section>

        {/* GPIO Pinout Table */}
        <section className="glass-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Mapa de Pinos GPIO do ESP32 ({pins.length} conexões)</h2>
              <p className="card-subtitle">Condicionamento elétrico recomendado para bancada segura</p>
            </div>
          </div>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>GPIO</th>
                  <th>Sinal</th>
                  <th>Tipo</th>
                  <th>Destino no HCD-RG22</th>
                  <th>Condicionamento</th>
                </tr>
              </thead>
              <tbody>
                {pins.map((p) => (
                  <tr key={p.gpio + p.signal}>
                    <td className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                      {p.gpio}
                    </td>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      {p.signal}
                    </td>
                    <td>
                      <span className="badge badge-muted mono">{p.direction}</span>
                    </td>
                    <td>{p.target}</td>
                    <td style={{ color: 'var(--text-secondary)' }}>{p.conditioning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
