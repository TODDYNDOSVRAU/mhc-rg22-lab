import type { PathId } from './rg22Data';

export type MindCategory =
  | 'root'
  | 'pecas'
  | 'caminhos'
  | 'esp32'
  | 'thd'
  | 'termica'
  | 'protecao'
  | 'bancada';

export interface MindNode {
  id: string;
  label: string;
  subtitle: string;
  category: MindCategory;
  x: number;
  y: number;
  parentId?: string;
  summary: string;
  bullets: string[];
  variables?: { name: string; value: string }[];
  pros?: string[];
  cons?: string[];
  linkedBoardId?: string;
  linkedPathId?: PathId;
  linkedTab?: 'mindmap' | '3d' | 'schematic' | 'thd' | 'esp32';
  highlightPaths?: PathId[];
  critical?: boolean;
}

export interface MindEdge {
  from: string;
  to: string;
  label?: string;
}

export const MIND_CATEGORIES: { id: MindCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Todos os Ramos' },
  { id: 'pecas', label: 'Peças & 14 Placas' },
  { id: 'caminhos', label: 'Caminhos & Variáveis' },
  { id: 'esp32', label: 'Integração ESP32' },
  { id: 'thd', label: 'Mods Baixo THD' },
  { id: 'termica', label: 'Potência & Térmica' },
  { id: 'protecao', label: 'Proteção & Mute' },
  { id: 'bancada', label: 'Bancada & Defeitos' },
];

export const MIND_NODES: MindNode[] = [
  // CENTER ROOT
  {
    id: 'root',
    label: 'Sony MHC-RG22 (HCD-RG22)',
    subtitle: 'Engenharia Reversa · Debloat · ESP32 · Baixo THD',
    category: 'root',
    x: 0,
    y: 0,
    summary:
      'Mini system classe AB de 2003 baseado no híbrido Sanyo STK402-070S (40+40 W limpos a 0,4% THD) e processador ROHM BD3873FS (controle serial 3,3 V nativo). Dividido em 14 placas altamente modularizadas.',
    bullets: [
      'Plataforma idêntica ao HCD-RG33 e HCD-GX30 (Manual de Serviço Ver. 1.3)',
      'Até 11 de 14 placas podem ser removidas conforme o nível de debloat',
      'Excelente candidato para amplificador compacto hi-fi com ESP32 + DAC I2S',
    ],
    variables: [
      { name: 'Potência Limpa', value: '40 + 40 W @ 0,4% THD (6 Ω)' },
      { name: 'Consumo AC', value: '105 W (0,5 W standby)' },
      { name: 'Placas Totais', value: '14 PCBs em 4 zonas' },
    ],
    linkedTab: '3d',
  },

  // BRANCH 1: PEÇAS & 14 PLACAS (Top-Left)
  {
    id: 'b_pecas',
    label: '1. Peças que Temos (14 Placas)',
    subtitle: '4 Zonas Funcionais · 16 CIs Documentados',
    category: 'pecas',
    x: -430,
    y: -250,
    parentId: 'root',
    summary:
      'O HCD-RG22 separa energia, processamento principal, painel frontal e mecânica óptica em 14 placas independentes — permitindo remover blocos inteiros sem quebrar o núcleo amplificador.',
    bullets: [
      'Energia & Potência (3): SUB TRANS, TRANS (T911), POWER (STK402-070S)',
      'Processamento Principal (3): MAIN (BD3873FS, RY2, Q809/Q810), VIDEO OUT, SENSOR',
      'Interface Frontal (3): PANEL (IC601, VFD –30 V), REM (RM601 40 kHz), KEY',
      'Mecanismo CD (5): CD, DRIVER, SPDL, MOTOR, ADDRESS SENSOR (100% descartáveis)',
    ],
    linkedTab: '3d',
  },
  {
    id: 'n_power_board',
    label: 'POWER Board + STK402-070S',
    subtitle: 'Núcleo Obrigatório · Alerta Sufixo S',
    category: 'pecas',
    x: -760,
    y: -380,
    parentId: 'b_pecas',
    critical: true,
    summary:
      'Retifica ±B (±30 a ±36 V DC), aloja o híbrido STK402-070S no dissipador, transistores de STK MUTE (Q503/Q504/Q581) e detecção de sobrecarga (Q501/Q551 sobre R511/R561).',
    bullets: [
      'ALERTA: Sufixo S usa ~–36 V no pino 12 (via Q581) para sair de mute — pinagem diverge do STK402-070 base',
      'Ganho fixo de 30 dB (~31,6× em tensão), entrada ~55 kΩ',
      'Manter STK402-070S genuíno saudável é preferível a STK402-090S paralelo/falsificado',
    ],
    linkedBoardId: 'power',
    linkedTab: '3d',
  },
  {
    id: 'n_main_board',
    label: 'MAIN Board + BD3873FS',
    subtitle: 'Pré-Amp · EQ · Volume 1 dB · Proteção DC',
    category: 'pecas',
    x: -780,
    y: -230,
    parentId: 'b_pecas',
    summary:
      'Concentra o ROHM BD3873FS (volume 0 a –87 dB, 0,01% THD), buffer NJM4565D, 4 reguladores lineares (+9/+12/+5,6/+5 V), relé anti-pop RY2 e proteção DC Q809/Q810.',
    bullets: [
      'Mantida nos Níveis 1 e 2; descartada apenas no Nível 3',
      'Pinos 13 (SC) e 14 (SI) do BD3873FS aceitam 3,3 V direto do ESP32',
      'Preserva toda a malha de proteção das caixas sem custo extra',
    ],
    linkedBoardId: 'main',
    linkedTab: 'schematic',
  },
  {
    id: 'n_discard_cd',
    label: 'Bloco CD + Tape + Video (7 Placas)',
    subtitle: 'Descartáveis no Debloat (-50% placas)',
    category: 'pecas',
    x: -750,
    y: -90,
    parentId: 'b_pecas',
    summary:
      'Carrossel de 3 CDs (CDM58F-K6 + 5 placas), duplo tape deck (CWL43FF48), VIDEO OUT Board e SENSOR Board ocupam a maior parte do volume de 280 × 325 × 412 mm.',
    bullets: [
      'Removíveis desconectando CN731 (16P FFC) e CN735 (10P)',
      'Zero impacto no funcionamento do núcleo amplificador',
    ],
    linkedBoardId: 'cd',
    linkedTab: '3d',
  },

  // BRANCH 2: CAMINHOS & VARIÁVEIS (Top-Right)
  {
    id: 'b_caminhos',
    label: '2. Caminhos que Podemos Seguir',
    subtitle: '3 Níveis Progressivos de Debloat (clique para ativar)',
    category: 'caminhos',
    x: 430,
    y: -260,
    parentId: 'root',
    summary:
      'Escolha o equilíbrio ideal entre tamanho final, esforço de firmware, qualidade do controle de volume e preservação das proteções originais Sony.',
    bullets: [
      'Nível 1 (Arq. A): 7 placas mantidas — conserva VFD e controle remoto; ESP32 fala IR SIRCS',
      'Nível 2 (Arq. B — Recomendado): 4 placas mantidas — ESP32 assume BD3873FS em 3,3 V + proteção original',
      'Nível 3 (Arq. C): 3 placas mantidas — ultracompacto, exige módulo externo UPC1237',
    ],
    linkedTab: '3d',
  },
  {
    id: 'n_path1',
    label: 'Caminho 1 · Smart Receiver (Arq. A)',
    subtitle: '7 Placas (-50%) · Baixo Esforço · Mantém VFD',
    category: 'caminhos',
    x: 780,
    y: -400,
    parentId: 'b_caminhos',
    linkedPathId: 'level1',
    highlightPaths: ['level1'],
    summary:
      'Remove apenas a mecânica (CD, tape, video, sensor) e injeta áudio do ESP32 + PCM5102A em GAME AUDIO IN, emulando o controle RM-SR200 via IR 40 kHz.',
    bullets: ['Zero corte de trilhas', 'Display VFD e rádio FM/AM preservados', 'Risco mínimo de bancada'],
    pros: ['Mais rápido de concluir', 'Mantém estética clássica VFD'],
    cons: ['Ainda ocupa altura da PANEL Board', 'Sem telemetria de retorno para o ESP32'],
  },
  {
    id: 'n_path2',
    label: 'Caminho 2 · Nativo BD3873FS (Arq. B)',
    subtitle: '4 Placas (-71%) · RECOMENDADO · Melhor Engenharia',
    category: 'caminhos',
    x: 800,
    y: -250,
    parentId: 'b_caminhos',
    linkedPathId: 'level2',
    highlightPaths: ['level2'],
    summary:
      'Remove PANEL, REM e KEY (dispensa IC601 e VFD de –30 V). O ESP32 comanda diretamente o BD3873FS em 3,3 V e os 4 sinais de relés/proteção na MAIN Board.',
    bullets: [
      'Volume analógico em passos de 1 dB sem perda de resolução digital do DAC',
      'Mantém RY2, Q809/Q810 (DC), Q501/Q551 (sobrecarga) e reguladores IC801–IC804',
      'Permite App/Web, Home Assistant, OLED próprio e ventoinha PWM',
    ],
    pros: ['Melhor relação tamanho × fidelidade × segurança', 'Zero conversor de nível (3,3 V nativo)'],
    cons: ['Requer validar quadros SC/SI com analisador lógico ou datasheet completo'],
  },
  {
    id: 'n_path3',
    label: 'Caminho 3 · Amp Puro (Arq. C)',
    subtitle: '3 Placas (-79%) · Ultracompacto · Requer UPC1237',
    category: 'caminhos',
    x: 780,
    y: -100,
    parentId: 'b_caminhos',
    linkedPathId: 'level3',
    highlightPaths: ['level3'],
    critical: true,
    summary:
      'Mantém somente TRANS, SUB TRANS e POWER Board. Volume e EQ biquad rodam por DSP no ESP32 ou potenciômetro externo.',
    bullets: [
      'Menor volume físico possível',
      'OBRIGATÓRIO adicionar placa externa de proteção DC (UPC1237)',
      'Atenuação puramente digital perde SNR em volumes baixos',
    ],
    pros: ['Caminho de áudio ultracurto', 'Gabinete minimalista'],
    cons: ['Perde RY2 e Q809/Q810 originais', 'Exige checklist rigoroso com lâmpada série'],
  },

  // BRANCH 3: INTEGRAÇÃO ESP32 (Right)
  {
    id: 'b_esp32',
    label: '3. Uso e Integração do ESP32',
    subtitle: 'BT A2DP · Wi-Fi · Serial 2 Fios · DAC I2S',
    category: 'esp32',
    x: 460,
    y: 70,
    parentId: 'root',
    summary:
      'O ESP32 moderniza o amplificador com streaming sem fio, controle web/automação e supervisão térmica/proteção em tempo real.',
    bullets: [
      'Compatibilidade elétrica direta: ESP32 3,3 V tem +1,1 V de margem sobre VIH mín. (2,2 V) do BD3873FS',
      'Protocolo síncrono 10 bits (D9→D0), pulso mín. 2,0 µs, término obrigatório SC=LOW e SI=LOW',
      '4 GPIOs adicionais assumem P.S. RELAY, STK MUTE, SPK RELAY (atraso 2–3 s) e leitura PROTECT',
    ],
    linkedBoardId: 'esp32',
    linkedTab: 'esp32',
  },
  {
    id: 'n_dac_i2s',
    label: 'DAC I2S Externo (PCM5102A)',
    subtitle: 'Evitar DAC interno 8-bit · Atenuador 2 V → 450 mV',
    category: 'esp32',
    x: 820,
    y: 40,
    parentId: 'b_esp32',
    summary:
      'O DAC interno de 8 bits do ESP32 gera chiado evidente sob o ganho de 30 dB do STK402-070S. Um PCM5102A (SNR 112 dB) resolve o problema com baixo custo.',
    bullets: [
      'Saída 2,1 Vrms exige divisor resistivo passivo (ex. 10 kΩ / 3,3 kΩ) para casar com 450 mV da entrada',
      'Alimentar seção analógica com LDO separado + filtro LC',
    ],
    linkedBoardId: 'dac',
    linkedTab: 'esp32',
  },
  {
    id: 'n_psu_iso',
    label: 'Fonte Isolada 5 V / 1 A Dedicada',
    subtitle: 'NUNCA usar T901 (BU +5,6 V · 0,5 W)',
    category: 'esp32',
    x: 810,
    y: 175,
    parentId: 'b_esp32',
    critical: true,
    summary:
      'O sub-transformador T901 foi dimensionado para 0,5 W em Power Saving Mode. Picos de rádio Wi-Fi/BT do ESP32 derrubam a tensão e causam resets/ruído.',
    bullets: [
      'Usar módulo AC-DC isolado 5V/1A com fusível primário',
      'Manter ESP32 sempre vivo em standby para acordar o RY901 via app/Bluetooth',
    ],
    linkedBoardId: 'psu5v',
    linkedTab: 'esp32',
  },

  // BRANCH 4: MODS BAIXO THD (Bottom-Right)
  {
    id: 'b_thd',
    label: '4. Mods para Baixo THD & Ruído',
    subtitle: 'Extrair o limite real de 0,01% do STK402-070S',
    category: 'thd',
    x: 240,
    y: 310,
    parentId: 'root',
    summary:
      'O silício interno do híbrido IMST impõe o piso físico de THD, mas 8 modificações cirúrgicas eliminam distorções externas de fonte, terra, capacitores envelhecidos e saturação de entrada.',
    bullets: [
      'Aterramento estrela estrito (P GND × A GND) — maior ganho em piso de ruído e IMD',
      'Recap de C546 (3.300 → 4.700–6.800 µF Low-ESR) + bypass MKP 100 nF',
      'Capacitores de filme na entrada (C501) e bipolar na malha NFB (pinos 2 e 9)',
      'Upgrade IC303 (NJM4565D → OPA2134 / LM4562) + desacoplamento local 100 nF',
    ],
    linkedTab: 'thd',
  },
  {
    id: 'n_thd_ground',
    label: 'Star Ground + Recap Fonte/Sinal',
    subtitle: '–8 dB piso de ruído · Menor IMD em graves',
    category: 'thd',
    x: 520,
    y: 410,
    parentId: 'b_thd',
    summary:
      'Elimina correntes de retorno dos alto-falantes modulando o terra do pré-amplificador e renova eletrolíticos com mais de 20 anos.',
    bullets: [
      'Unir P GND, A GND e GND da fonte 5V em um único ponto estrela no center tap',
      'Não exagerar acima de 6.800–10.000 µF para preservar D541–D543',
    ],
    linkedTab: 'thd',
  },
  {
    id: 'n_thd_opamp',
    label: 'IC303 OPA2134 + Filtro Graves f0',
    subtitle: 'Pré-Amp transparente · Sub-graves < 80 Hz',
    category: 'thd',
    x: 190,
    y: 470,
    parentId: 'b_thd',
    summary:
      'Troca o NJM4565D por OPA2134/LM4562 e recalcula os pinos BOUT/BNF (18–21) do BD3873FS para caixas modernas.',
    bullets: [
      'Adicionar 100 nF rente aos pinos V+/V– do op-amp para impedir oscilação',
      'Deslocar reforço de graves de ~80 Hz para ~50 Hz evita clipping precoce',
    ],
    linkedTab: 'thd',
  },

  // BRANCH 5: POTÊNCIA & TÉRMICA (Bottom-Left)
  {
    id: 'b_termica',
    label: '5. Potência Real & Térmica',
    subtitle: '40+40 W Limpos · θc-a < 1,58 °C/W',
    category: 'termica',
    x: -250,
    y: 310,
    parentId: 'root',
    summary:
      'Os 1.300 W PMPO e 120 W musicais são marketing. O limite físico contínuo é regido pelo consumo de 105 W AC e pela curva térmica da Sanyo para o STK402-070.',
    bullets: [
      '40 + 40 W contínuos (0,4% THD, 20 Hz–20 kHz, 6 Ω) · 0,01% típico a 5 W / 1 kHz',
      '60 + 60 W RMS equivale a 10% THD (ceifamento severo que queima tweeters)',
      'Dissipação típica Pd = 42 W (até 63 W senoide contínua) → exige θc-a < 1,58 °C/W a Ta = 50 °C',
    ],
    variables: [
      { name: 'Tc máx.', value: '125 °C (substrato)' },
      { name: 'Tj máx.', value: '150 °C (4 transistores, θj-c = 3,2 °C/W)' },
      { name: 'Dissipador', value: 'θc-a < 1,58 °C/W ou Fan 12 V PWM' },
    ],
    linkedTab: 'thd',
  },

  // BRANCH 6: PROTEÇÃO & MUTE (Left)
  {
    id: 'b_protecao',
    label: '6. Malhas de Proteção & Mute',
    subtitle: '4 Estágios Interdependentes Sony',
    category: 'protecao',
    x: -460,
    y: 70,
    parentId: 'root',
    critical: true,
    summary:
      'Principal barreira técnica ao ligar sem painel frontal ou diagnosticar "PUSH POWER PROTECT". Todas operam em sequência para evitar pops e salvar os alto-falantes.',
    bullets: [
      '1. STK MUTE: Pino 19 PT8300 → Q504 → Q503 → Q581 aplica –36 V no pino 12 do IC501',
      '2. SYS MUTE: Pino 3 IC601 → Q313/Q314 aterra áudio de baixo nível em transições',
      '3. Overload: Q501/Q551 medem queda em R511/R561 (1 Ω / 1 W) → diodo D502',
      '4. DC Detect: Q809/Q810 → Q805/Q806 desarmam RY2 e puxam PROTECT para LOW',
    ],
    linkedTab: 'schematic',
  },

  // BRANCH 7: BANCADA & DEFEITOS CRÔNICOS (Bottom-Far-Left)
  {
    id: 'b_bancada',
    label: '7. Bancada & Defeitos Crônicos',
    subtitle: '7 Falhas Recorrentes · Cold Reset · Lâmpada Série',
    category: 'bancada',
    x: -630,
    y: 250,
    parentId: 'b_protecao',
    summary:
      'Estabilize o aparelho antes de qualquer modificação. O manual Sony e oficinas especializadas mapeiam 7 falhas crônicas recorrentes no MHC-RG22.',
    bullets: [
      'R511/R561 (1 Ω) abertos → sem som nos dois canais',
      'R920 (0,33 Ω) alterado → RY2 não atraca (mede bom a frio!)',
      'Solda fria no CN501 → desliga ao ligar as caixas',
      'C610/C611 no painel → volume dispara ao máximo',
      'Ferro a 270 °C e máximo 3 ressoldagens por terminal',
    ],
    linkedTab: 'thd',
  },
];

export const MIND_EDGES: MindEdge[] = MIND_NODES.filter((n) => n.parentId).map((n) => ({
  from: n.parentId!,
  to: n.id,
}));
