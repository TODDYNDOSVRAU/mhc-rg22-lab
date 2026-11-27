export type PathId = 'original' | 'level1' | 'level2' | 'level3';

export type BoardZone =
  | 'Energia e Potência'
  | 'Processamento Principal'
  | 'Interface Frontal'
  | 'Mecanismo Óptico (CD)'
  | 'Modernização ESP32';

export type BoardRole = 'keep' | 'remove' | 'replace' | 'add';

export interface BoardSpec {
  id: string;
  num: number;
  name: string;
  sonyCode: string;
  zone: BoardZone;
  ics: string[];
  functionDetail: string;
  downsizingNote: string;
  roles: Record<PathId, BoardRole>;
  modifications: string[];
  warnings: string[];
  connectors: string[];
  // 3D physical representation (scaled in scene units: 1 unit = 10 cm approx)
  size: [number, number, number]; // [width, thickness/height, depth]
  pcbColor: string;
  posOriginal: [number, number, number];
  rotOriginal?: [number, number, number];
  posCompact: [number, number, number];
  rotCompact?: [number, number, number];
  kind:
    | 'subtrans'
    | 'trans'
    | 'power'
    | 'main'
    | 'panel'
    | 'rem'
    | 'key'
    | 'video'
    | 'sensor'
    | 'cd'
    | 'driver'
    | 'spdl'
    | 'motor'
    | 'address'
    | 'esp32'
    | 'dac'
    | 'psu5v'
    | 'upc1237';
}

export type SignalDomain = 'power_ac' | 'power_dc' | 'audio' | 'digital' | 'protection';

export interface HarnessSpec {
  id: string;
  label: string;
  from: string;
  to: string;
  pins: string;
  domain: SignalDomain;
  signals: string;
  voltage: string;
  activePaths: PathId[];
  notes: string;
}

export interface PathProfile {
  id: PathId;
  shortName: string;
  title: string;
  architecture: string;
  boardsKeptCount: number;
  boardsRemovedCount: number;
  addedModules: string[];
  estimatedVolumeReduction: string;
  estimatedMass: string;
  audioPath: string;
  controlInterface: string;
  volumeQuality: string;
  firmwareEffort: string;
  protectionStatus: string;
  baseThd5W: number; // %
  baseThd40W: number; // %
  baseNoiseFloorDb: number; // dBV approx
  pros: string[];
  cons: string[];
  howToSteps: string[];
  requiredParts: string[];
}

export interface ThdMod {
  id: string;
  title: string;
  boardId: string;
  boardName: string;
  category: 'Fonte' | 'Sinal' | 'Aterramento' | 'Pré-Amp' | 'Térmica';
  components: string;
  whatItDoes: string;
  whyItLowersThd: string;
  thd5wDelta: number; // multiplier reduction (e.g. -0.0015)
  thd40wDelta: number; // percentage points reduction
  noiseFloorGainDb: number; // dB improvement
  difficulty: 'Baixa' | 'Média' | 'Alta';
  costTier: 'Baixo' | 'Médio';
  precautions: string;
  compatiblePaths: PathId[];
}

export interface ChronicDefect {
  symptom: string;
  cause: string;
  procedure: string;
  boardId: string;
}

export const SYSTEM_SPECS = {
  model: 'Sony MHC-RG22 (Unidade HCD-RG22)',
  siblings: 'HCD-RG33 / HCD-GX30 (mesmo manual de serviço Ver. 1.3, 2003.12)',
  ampIc: 'Sanyo STK402-070S (IC501, P/N 8-749-016-93)',
  cleanPower: '40 W + 40 W (0,4% THD, 20 Hz–20 kHz, 6 Ω)',
  typicalThd5W: '0,01% típico a 5 W / 1 kHz',
  rmsRefPower: '60 W + 60 W RMS (10% THD, 1 kHz — ceifamento severo)',
  musicalPower: '120 W + 120 W Musical / 1.300 W PMPO (comercial)',
  acConsumption: '105 W (0,5 W Power Saving na Europa)',
  thermalLimit: 'θc-a < 1,58 °C/W (Ta = 50 °C, Pd = 42 W, Tc < 125 °C, Tj < 150 °C)',
  dimensions: '280 × 325 × 412 mm (~8,5 a 9,0 kg)',
  speakers: 'SS-RG22B (3 vias, bass-reflex, 6 Ω nominal)',
  remote: 'RM-SR200 (protocolo IR Sony SIRCS em 40 kHz)',
  gain: '30 dB fixo (~31,6× em tensão), impedância de entrada ~55 kΩ',
};

export const PATH_PROFILES: Record<PathId, PathProfile> = {
  original: {
    id: 'original',
    shortName: 'Original',
    title: 'Original de Fábrica (14 Placas)',
    architecture: 'Microcontrolador LC876662W-5Z15 (IC601)',
    boardsKeptCount: 14,
    boardsRemovedCount: 0,
    addedModules: [],
    estimatedVolumeReduction: '0% (280 × 325 × 412 mm)',
    estimatedMass: '~8,5 a 9,0 kg',
    audioPath: 'CD / Tuner / Tape / GAME IN → BD3873FS → IC303 (NJM4565D) → STK402-070S → RY2 → Caixas',
    controlInterface: 'Painel frontal VFD + Matriz KEY + Controle remoto RM-SR200 (SIRCS 40 kHz)',
    volumeQuality: 'Analógico escalonado (0 a –87 dB em passos de 1 dB no BD3873FS)',
    firmwareEffort: 'Nenhum (firmware original Sony em ROM)',
    protectionStatus: 'Completa original (RY901 + STK MUTE + SYS MUTE + Q501/Q551 + Q809/Q810 → RY2)',
    baseThd5W: 0.015,
    baseThd40W: 0.4,
    baseNoiseFloorDb: -82,
    pros: [
      'Preserva 100% da originalidade, rádio AM/FM, carrossel 3 CDs e duplo tape deck',
      'Nenhuma modificação de firmware ou fiação necessária',
      'Todas as 4 malhas de proteção Sony operam de fábrica',
    ],
    cons: [
      'Gabinete volumoso e pesado dedicado majoritariamente à mecânica CD/Tape',
      'Sem Bluetooth, Wi-Fi, streaming ou automação',
      'Capacitores eletrolíticos de 2003–2004 (>20 anos) e defeitos crônicos em CN501/C610/R920',
    ],
    howToSteps: [
      'Executar Cold Reset (GROOVE + POWER ou STOP + GROOVE + POWER)',
      'Inspecionar soldas frias em CN501 e RY2 e conferir R511/R561 (1 Ω / 1 W)',
      'Realizar recap preventivo nos eletrolíticos críticos de fonte e sinal',
    ],
    requiredParts: ['Capacitores de recap (C546, C501, C911–C913)', 'Álcool isopropílico / limpa-contatos'],
  },
  level1: {
    id: 'level1',
    shortName: 'Nível 1 · Arq. A',
    title: 'Debloat Mecânico + Smart Receiver (Arq. A)',
    architecture: 'Arquitetura A: ESP32 + DAC I2S + Emulação IR SIRCS (40 kHz)',
    boardsKeptCount: 7,
    boardsRemovedCount: 7,
    addedModules: ['ESP32 DevKit', 'DAC I2S PCM5102A', 'Fonte Isolada 5V / 1A'],
    estimatedVolumeReduction: '~45% menor (sem carrossel 3 CDs e duplo deck)',
    estimatedMass: '~5,8 kg',
    audioPath: 'ESP32 (BT A2DP / Wi-Fi) → DAC I2S PCM5102A → Divisor resistivo → GAME AUDIO IN (450 mV) → BD3873FS → STK402-070S → RY2',
    controlInterface: 'ESP32 emite protocolo IR Sony SIRCS (40 kHz) direto para o receptor RM601 + mantém painel VFD e RM-SR200',
    volumeQuality: 'Analógico escalonado (1 dB via BD3873FS sob comando do IC601)',
    firmwareEffort: 'Baixo (bibliotecas prontas de A2DP + IRremoteESP8266 Sony SIRCS)',
    protectionStatus: 'Completa original intacta (IC601 gerencia PROTECT e exibe alertas no VFD)',
    baseThd5W: 0.012,
    baseThd40W: 0.38,
    baseNoiseFloorDb: -86,
    pros: [
      'Remove 7 das 14 placas (50% das placas: todo bloco CD, duplo deck, VIDEO OUT, SENSOR)',
      'Mantém display VFD, rádio FM/AM, controle remoto original e todas as proteções sem cortar trilhas',
      'Menor risco de bancada e firmware muito simples de implementar',
    ],
    cons: [
      'Ainda depende da PANEL Board (display VFD de –30 V e botões táteis envelhecidos)',
      'ESP32 não tem leitura direta de telemetria (volume exato ou estado PROTECT) sem sensores extras',
      'Gabinete precisa acomodar a altura da PANEL Board frontal',
    ],
    howToSteps: [
      'Desconectar CN731/CN735 e remover as 5 placas do bloco CD + mecânica CDM58F-K6',
      'Remover duplo deck CWL43FF48, VIDEO OUT Board e SENSOR Board',
      'Alimentar ESP32 + PCM5102A com fonte isolada 5V/1A (nunca pelo T901 de standby)',
      'Atenuar saída 2 Vrms do PCM5102A para ~450 mVrms com divisor resistivo antes de GAME AUDIO IN',
      'Acoplar LED IR (ou sinal modulado 40 kHz) próximo ao RM601 para controle via Sony SIRCS',
    ],
    requiredParts: [
      'ESP32 DevKit V1 (clássico com Bluetooth A2DP)',
      'Módulo DAC I2S PCM5102A',
      'Fonte isolada 5V / 1A com fusível primário',
      'LED IR 940 nm + transistor driver (2N2222) + resistor',
      'Divisor resistivo de atenuação (~10 kΩ / 3,3 kΩ por canal)',
    ],
  },
  level2: {
    id: 'level2',
    shortName: 'Nível 2 · Arq. B',
    title: 'Controle Nativo BD3873FS + ESP32 (Arq. B — Recomendado)',
    architecture: 'Arquitetura B: ESP32 substitui IC601 e controla BD3873FS nativamente em 3,3 V',
    boardsKeptCount: 4,
    boardsRemovedCount: 10,
    addedModules: ['ESP32 DevKit', 'DAC I2S PCM5102A', 'Fonte Isolada 5V / 1A'],
    estimatedVolumeReduction: '~65% menor (apenas núcleo de fonte + MAIN + POWER)',
    estimatedMass: '~4,8 kg',
    audioPath: 'ESP32 (BT A2DP / Wi-Fi) → DAC I2S PCM5102A → Atenuador → Entrada A/B/C do BD3873FS → IC303 → STK402-070S → RY2',
    controlInterface: 'ESP32 fala barramento serial 2 fios (SC/SI em 3,3 V direto) com BD3873FS + 4 GPIOs para Q901, Q504, Q807 e PROTECT',
    volumeQuality: 'Superior: controle analógico escalonado de 1 dB no BD3873FS sem perder resolução digital do DAC',
    firmwareEffort: 'Médio (bit-banging serial 10 bits + máquina de estados de boot/protect + PWM fan)',
    protectionStatus: 'Completa nativa na MAIN Board (Q501/Q551 sobrecarga + Q809/Q810 DC + RY2 + corte instantâneo via PROTECT no ESP32)',
    baseThd5W: 0.01,
    baseThd40W: 0.35,
    baseNoiseFloorDb: -90,
    pros: [
      'Melhor equilíbrio de engenharia: elimina 10 de 14 placas (-71%), incluindo VFD de –30 V e PANEL/KEY/REM',
      'BD3873FS aceita lógica 3,3 V nativa do ESP32 (VIH mín. 2,2 V) sem conversor de nível',
      'Preserva reguladores lineares (IC801–IC804), pré-amp/EQ analógico, relé anti-pop RY2 e proteção DC original',
      'Permite controle total por App/Web/Home Assistant, encoder novo, OLED e ventoinha PWM inteligente',
    ],
    cons: [
      'Exige capturar quadros do IC601 ou validar a tabela binária do BD3873FS antes de remover a PANEL Board',
      'Requer soldagem precisa nas trilhas SC (pino 13), SI (pino 14) e bases de Q901, Q504, Q807 e linha PROTECT',
      'Necessita máquina de estados cuidadosa no ESP32 para sequenciar boot e desligar RY901 se PROTECT cair a LOW',
    ],
    howToSteps: [
      'Com o aparelho original ainda montado, capturar os quadros SC/SI do IC601 com analisador lógico USB',
      'Desconectar CN601 e remover PANEL, REM, KEY, bloco CD, tape deck, VIDEO OUT e SENSOR',
      'Conectar 2 GPIOs do ESP32 aos pinos 13 (SC) e 14 (SI) do BD3873FS via resistores de 470 Ω–1 kΩ + GND comum',
      'Conectar 4 GPIOs (via resistores limitadores) para Q901 (P.S. RELAY), Q504 (STK MUTE), Q807 (SPK RELAY) e leitura de PROTECT (condicionado para 3,3 V)',
      'Instalar fonte isolada 5V/1A para ESP32 + PCM5102A e atenuador resistivo na entrada do BD3873FS',
      'Adicionar sensor NTC/DS18B20 no dissipador + ventoinha 12 V (via IC802) controlada por PWM se o gabinete for compacto',
    ],
    requiredParts: [
      'ESP32 DevKit V1 + DAC I2S PCM5102A',
      'Fonte isolada 5V / 1A dedicada com fusível',
      'Resistores de proteção 470 Ω–1 kΩ (SC, SI, bases Q901/Q504/Q807) e divisor para PROTECT',
      'Sensor térmico DS18B20/NTC + MOSFET + ventoinha 12 V PWM (para gabinete reduzido)',
      'Analisador lógico USB 8ch (opcional, recomendado para validar tabela BD3873FS)',
    ],
  },
  level3: {
    id: 'level3',
    shortName: 'Nível 3 · Arq. C',
    title: 'Amplificador Puro Ultracompacto (Arq. C)',
    architecture: 'Arquitetura C: DSP/Volume no ESP32 → DAC I2S → POWER Board direta + Proteção DC externa',
    boardsKeptCount: 3,
    boardsRemovedCount: 11,
    addedModules: ['ESP32 DevKit', 'DAC I2S PCM5102A', 'Fonte Isolada 5V / 1A', 'Módulo Proteção DC UPC1237'],
    estimatedVolumeReduction: '~78% menor (menor volume físico possível)',
    estimatedMass: '~4,1 kg',
    audioPath: 'ESP32 (DSP Biquad + Volume digital) → DAC I2S PCM5102A → Potenciômetro/Atenuador → CN502/CN503 → STK402-070S → Módulo UPC1237 → Caixas',
    controlInterface: 'ESP32 comanda relé AC (RY901), STK MUTE (Q504), monitora temperatura e estado do módulo DC externo',
    volumeQuality: 'Atenuação digital no ESP32 (perde SNR em volumes muito baixos se não usar potenciômetro analógico)',
    firmwareEffort: 'Baixo a Médio (sequenciamento de relés + filtros digitais biquad IIR no ESP32)',
    protectionStatus: 'CRÍTICO: retirar a MAIN Board remove RY2 e Q809/Q810 — módulo externo UPC1237 é OBRIGATÓRIO',
    baseThd5W: 0.009,
    baseThd40W: 0.34,
    baseNoiseFloorDb: -84,
    pros: [
      'Remove 11 das 14 placas (-79%), alcançando o menor gabinete possível',
      'Caminho de áudio mais curto e direto (elimina estágios extras da MAIN Board)',
      'Permite EQ paramétrica biquad totalmente programável via DSP no ESP32',
    ],
    cons: [
      'Perde o relé de saída RY2 e toda proteção DC (Q809/Q810) da MAIN Board — risco de queimar caixas sem UPC1237 externo',
      'Perde os reguladores lineares IC801–IC804 e o controle de volume analógico de 1 dB do BD3873FS',
      'Exige cuidado redobrado no primeiro acionamento (lâmpada série 60–100 W e validação de –36 V no pino 12)',
    ],
    howToSteps: [
      'Manter apenas TRANS, SUB TRANS (ou relé AC externo) e POWER Board com dissipador original',
      'Testar obrigatoriamente com lâmpada série incandescente/halógena de 60–100 W na entrada AC',
      'Medir simetria dos trilhos +B / –B (±30 V a ±36 V DC) nos capacitores de filtro em relação a P GND',
      'Aplicar 3,3–5 V (via resistor) na trilha STK MUTE (base de Q504 → Q503 → Q581) e confirmar –36 V no pino 12 do IC501',
      'Medir offset DC nas saídas L e R (após R511/R561): deve ficar dentro de ±70 mV (ideal ~0 mV)',
      'Intercalar módulo de proteção DC + anti-pop baseado no UPC1237 antes de conectar as caixas',
    ],
    requiredParts: [
      'ESP32 DevKit V1 + DAC I2S PCM5102A',
      'Placa de proteção DC / anti-pop externa (UPC1237 + relé 10 A)',
      'Fonte isolada 5V / 1A + potenciômetro estéreo logarítmico 50 kΩ (recomendado para preservar SNR)',
      'Lâmpada série 60–100 W para bancada',
      'Ventoinha ativa + sensor de temperatura (obrigatório se reduzir dissipador)',
    ],
  },
};

export const BOARDS: BoardSpec[] = [
  {
    id: 'subtrans',
    num: 1,
    name: 'SUB TRANS Board',
    sonyCode: '1-684-302-21',
    zone: 'Energia e Potência',
    ics: ['T901 (1-437-778-11)', 'RY901 (Relé AC)', 'Q901', 'D902–D905'],
    functionDetail:
      'Recebe a entrada AC, mantém o sub-transformador T901 sempre energizado para gerar a linha BU +5,6 V de standby (0,5 W Power Saving) e abriga o relé RY901 que liga o transformador principal T911.',
    downsizingNote: 'Essencial (ou substituível por módulo relé AC + fonte 5 V isolada no Nível 3).',
    roles: { original: 'keep', level1: 'keep', level2: 'keep', level3: 'keep' },
    modifications: [
      'Inspecionar contatos do relé RY901 e ressoldar pinos de alta corrente AC',
      'No Nível 2/3, acionar a base de Q901 via GPIO do ESP32 com resistor de 1 kΩ',
      'Adicionar fusível primário dedicado se derivar a fonte isolada de 5V/1A da entrada AC',
    ],
    warnings: [
      'NUNCA alimentar o ESP32 a partir do T901 (BU +5,6 V): projetado para 0,5 W em standby, não suporta picos de Wi-Fi/BT.',
      'Tensão letal da rede AC (127/220 V) exposta nesta placa.',
    ],
    connectors: ['AC IN', 'CN915 (via TRANS)', 'P.S. RELAY (Q901)'],
    size: [0.95, 0.08, 0.8],
    pcbColor: '#3a4f39',
    posOriginal: [-1.55, -0.68, -1.25],
    posCompact: [-1.35, -0.68, -0.95],
    kind: 'subtrans',
  },
  {
    id: 'trans',
    num: 2,
    name: 'TRANS Board',
    sonyCode: '1-684-301-21',
    zone: 'Energia e Potência',
    ics: ['T911 (1-437-679-11)', 'S901 (Seletor AC)', 'IC901 (TA78057S)', 'F919/F920', 'R920 (0,33 Ω)'],
    functionDetail:
      'Aloja o transformador principal de potência T911, seletor de tensão S901 (127/220 V), fusíveis de proteção F919/F920, regulador IC901 e saídas dos secundários para potência (±B) e linhas auxiliares.',
    downsizingNote: 'Essencial — núcleo da alimentação linear.',
    roles: { original: 'keep', level1: 'keep', level2: 'keep', level3: 'keep' },
    modifications: [
      'Substituir preventivamente o resistor R920 (0,33 Ω) — defeito crônico que mede normal a frio e abre sob carga',
      'Recap de C911 (220 µF/63 V), C912 (10 µF/50 V) e C913 (100 µF/50 V)',
      'Reforçar ponto estrela de aterramento (center tap de T911) separando P GND de A GND',
    ],
    warnings: [
      'Confirmar posição do seletor S901 antes de energizar. T911 limita a potência limpa máxima mesmo trocando o STK.',
    ],
    connectors: ['CN915 (2P → POWER)', 'Secundários Auxiliares → MAIN'],
    size: [1.3, 0.08, 1.35],
    pcbColor: '#3a4f39',
    posOriginal: [-1.4, -0.68, 0.05],
    posCompact: [-1.25, -0.68, 0.2],
    kind: 'trans',
  },
  {
    id: 'power',
    num: 3,
    name: 'POWER Board',
    sonyCode: 'A-4729-719-A',
    zone: 'Energia e Potência',
    ics: ['IC501 (STK402-070S)', 'Q501/Q551 (Overload)', 'Q503/Q504/Q581 (STK MUTE)', 'D541–D543', 'C546 (3.300 µF/35 V)'],
    functionDetail:
      'Retifica e filtra o barramento simétrico (+B / –B ≈ ±30 a ±36 V DC), aloja o híbrido classe AB Sanyo STK402-070S montado no dissipador principal, transistores de mute (STK MUTE), resistores de emissor R511/R561 (1 Ω / 1 W) e detectores de sobrecarga.',
    downsizingNote: 'Núcleo obrigatório em todos os níveis.',
    roles: { original: 'keep', level1: 'keep', level2: 'keep', level3: 'keep' },
    modifications: [
      'Recap dos filtros principais (C546 3.300 µF/35 V → 4.700–6.800 µF/50 V baixa ESR + bypass MKP 100 nF)',
      'Troca dos capacitores de entrada (C501) por filme polipropileno ou áudio bipolar (Nichicon Muse)',
      'Upgrade do capacitor de NFB (realimentação negativa) por bipolar de baixa absorção dielétrica',
      'Trocar pasta térmica do STK402-070S e fixar sensor térmico + ventoinha 12 V PWM se reduzir o gabinete',
      'Ressoldar e reforçar trilhas do conector CN501 e conferir R511/R561 (1 Ω / 1 W)',
    ],
    warnings: [
      'ALERTA SUFIXO S: STK402-070S tem divergência de pinagem frente ao STK402-070 sem sufixo (Q581 injeta ~–36 V no pino 12 para liberar mute).',
      'Limite térmico Sanyo: θc-a < 1,58 °C/W (Tc < 125 °C, Tj < 150 °C). Nunca encolha o dissipador sem ventilação ativa.',
    ],
    connectors: ['CN915 (2P)', 'CN502 (13P ↔ MAIN)', 'CN503 (13P ↔ MAIN)', 'CN501 (Saída Potência)'],
    size: [2.1, 0.08, 1.05],
    pcbColor: '#2d4a3e',
    posOriginal: [0.45, -0.1, -1.35],
    rotOriginal: [Math.PI / 2, 0, 0],
    posCompact: [0.45, -0.12, -1.05],
    rotCompact: [Math.PI / 2, 0, 0],
    kind: 'power',
  },
  {
    id: 'main',
    num: 4,
    name: 'MAIN Board',
    sonyCode: 'HCD-RG22 MAIN',
    zone: 'Processamento Principal',
    ics: [
      'IC301 (BD3873FS)',
      'IC303 (NJM4565D)',
      'IC202 (PT8300)',
      'IC201 (HA12237F)',
      'IC101–IC103 (Tuner)',
      'IC801–IC804 (+9/+12/+5,6/+5 V)',
      'RY2 (Relé Caixas)',
      'Q805–Q810 (Proteção DC)',
    ],
    functionDetail:
      'Placa principal horizontal na base do chassi. Concentra os 4 reguladores lineares, o processador de áudio ROHM BD3873FS, o buffer NJM4565D, expansor PT8300, relé anti-pop RY2, detecção de DC (Q809/Q810), rádio AM/FM e pré de tape.',
    downsizingNote: 'Essencial nos Níveis 1 e 2; descartada no Nível 3 (exige UPC1237 externo).',
    roles: { original: 'keep', level1: 'keep', level2: 'keep', level3: 'remove' },
    modifications: [
      'Upgrade do op-amp buffer IC303 (NJM4565D → OPA2134, LM4562 ou NJM2068 com desacoplamento local 100 nF)',
      'Recalcular rede passiva de graves do BD3873FS nos pinos BOUT1/BNF1 (18/19) e BOUT2/BNF2 (20/21) para deslocar f0 abaixo de 80 Hz',
      'Levantar resistores série de SC (pino 13) e SI (pino 14) do BD3873FS para controle direto pelo ESP32 em 3,3 V',
      'Verificar Q313/Q314 (SYS MUTE) e reforçar soldas dos terminais de RY2',
    ],
    warnings: [
      'Separar terra de sinal (A GND) do terra de potência (P GND) até o ponto estrela na fonte para evitar zumbido 60/120 Hz.',
      'Ao trocar NJM4565D por op-amp muito rápido (ex. LM4562), adicionar capacitores cerâmicos de 100 nF rentes aos pinos V+/V– para evitar oscilação parasita.',
    ],
    connectors: ['CN502 (13P)', 'CN503 (13P)', 'CN601 (30P)', 'CN731 (16P)', 'CN735 (10P)', 'CN301/CN505'],
    size: [2.25, 0.08, 1.85],
    pcbColor: '#26443a',
    posOriginal: [0.45, -0.72, 0.15],
    posCompact: [0.45, -0.72, 0.1],
    kind: 'main',
  },
  {
    id: 'panel',
    num: 5,
    name: 'PANEL Board',
    sonyCode: 'A-4729-718-A',
    zone: 'Interface Frontal',
    ics: ['IC601 (LC876662W-5Z15)', 'IC602 (M51943BSL-TP)', 'X601', 'Display VFD', 'Encoder Volume'],
    functionDetail:
      'Montada verticalmente atrás da frente. Executa o firmware mestre de todo o aparelho, aciona o display VFD (filamento VF e polarização –30 V), lê teclado/encoder e comanda os barramentos seriais.',
    downsizingNote: 'Mantida no Nível 1; removida nos Níveis 2 e 3 (substituída pelo ESP32).',
    roles: { original: 'keep', level1: 'keep', level2: 'replace', level3: 'remove' },
    modifications: [
      'Trocar C610 e C611 (formato axial) e limpar encoder de volume se o volume disparar sozinho',
      'Antes de descartar no Nível 2, usar analisador lógico em CN601 para capturar quadros SC/SI do BD3873FS',
    ],
    warnings: [
      'Display VFD usa linha negativa de –30 V. Ao remover a PANEL Board, manter o conector CN601 isolado.',
    ],
    connectors: ['CN601 (30P ↔ MAIN)', 'CN662 (13P ↔ KEY)'],
    size: [2.6, 0.08, 1.05],
    pcbColor: '#2d3f4d',
    posOriginal: [0.0, -0.1, 1.55],
    rotOriginal: [Math.PI / 2, 0, 0],
    posCompact: [0.0, -0.1, 1.35],
    rotCompact: [Math.PI / 2, 0, 0],
    kind: 'panel',
  },
  {
    id: 'rem',
    num: 6,
    name: 'REM Board',
    sonyCode: 'Subplaca IR',
    zone: 'Interface Frontal',
    ics: ['RM601 (NJL64H400A-1(g))'],
    functionDetail:
      'Abriga o fotoreceptor infravermelho integrado de 40 kHz para o controle remoto original RM-SR200 (protocolo Sony SIRCS).',
    downsizingNote: 'Mantida no Nível 1 (alvo do LED IR do ESP32); removível ou reaproveitável como receptor IR do ESP32 no Nível 2.',
    roles: { original: 'keep', level1: 'keep', level2: 'remove', level3: 'remove' },
    modifications: [
      'No Nível 2, pode ser ligada diretamente a um GPIO do ESP32 para continuar usando o controle remoto Sony RM-SR200!',
    ],
    warnings: [],
    connectors: ['Ligada à PANEL Board'],
    size: [0.45, 0.06, 0.35],
    pcbColor: '#2d3f4d',
    posOriginal: [-0.95, 0.25, 1.48],
    rotOriginal: [Math.PI / 2, 0, 0],
    posCompact: [-0.95, 0.25, 1.28],
    rotCompact: [Math.PI / 2, 0, 0],
    kind: 'rem',
  },
  {
    id: 'key',
    num: 7,
    name: 'KEY Board',
    sonyCode: 'Subplaca Teclas',
    zone: 'Interface Frontal',
    ics: ['Chaves táteis S623, S624...'],
    functionDetail: 'Matriz resistiva de chaves táteis frontais de função e transporte ligada à PANEL Board via CN662.',
    downsizingNote: 'Mantida no Nível 1; removida nos Níveis 2 e 3.',
    roles: { original: 'keep', level1: 'keep', level2: 'remove', level3: 'remove' },
    modifications: ['Trocar chaves táteis oxidadas se mantiver o painel original no Nível 1'],
    warnings: ['Chaves com fuga alteram a leitura ADC do IC601 e causam comandos erráticos.'],
    connectors: ['CN662 (13P ↔ PANEL)'],
    size: [1.3, 0.06, 0.4],
    pcbColor: '#2d3f4d',
    posOriginal: [0.4, -0.42, 1.48],
    rotOriginal: [Math.PI / 2, 0, 0],
    posCompact: [0.4, -0.42, 1.28],
    rotCompact: [Math.PI / 2, 0, 0],
    kind: 'key',
  },
  {
    id: 'video',
    num: 8,
    name: 'VIDEO OUT Board',
    sonyCode: '1-684-298-21',
    zone: 'Processamento Principal',
    ics: ['Conectores RCA Vídeo Composto (Game Sync)'],
    functionDetail: 'Encaminha sinal de vídeo composto (1 Vp-p / 75 Ω) das entradas frontais para a saída traseira.',
    downsizingNote: 'Descartável em qualquer nível de debloat.',
    roles: { original: 'keep', level1: 'remove', level2: 'remove', level3: 'remove' },
    modifications: ['Reaproveitar o espaço traseiro para bornes RCA banhados a ouro ou entrada óptica/USB-C'],
    warnings: [],
    connectors: ['Chicote de vídeo composto'],
    size: [0.55, 0.06, 0.4],
    pcbColor: '#4a4332',
    posOriginal: [1.45, -0.55, -0.95],
    posCompact: [1.45, -0.55, -0.95],
    kind: 'video',
  },
  {
    id: 'sensor',
    num: 9,
    name: 'SENSOR Board',
    sonyCode: 'Sensores Mecânicos',
    zone: 'Processamento Principal',
    ics: ['Sensores auxiliares de chassi/mecanismo'],
    functionDetail: 'Detecção auxiliar associada ao conjunto mecânico de fita/chassi.',
    downsizingNote: 'Descartável no debloat mecânico.',
    roles: { original: 'keep', level1: 'remove', level2: 'remove', level3: 'remove' },
    modifications: [],
    warnings: [],
    connectors: ['MAIN Board'],
    size: [0.45, 0.06, 0.35],
    pcbColor: '#4a4332',
    posOriginal: [-0.35, -0.35, 0.85],
    posCompact: [-0.35, -0.35, 0.85],
    kind: 'sensor',
  },
  {
    id: 'cd',
    num: 10,
    name: 'CD Board',
    sonyCode: 'Seção Óptica KSM-213D',
    zone: 'Mecanismo Óptico (CD)',
    ics: ['IC731 (LA9242M)', 'IC751 (LC78622NE)', 'IC781 (MM1469XH)'],
    functionDetail: 'Processa RF da unidade óptica KSM-213D (laser 780 nm), servocontrole de foco/tracking, DSP de CD e saída de áudio estéreo.',
    downsizingNote: 'Descartável (todo o bloco CD é removível sem afetar o amplificador).',
    roles: { original: 'keep', level1: 'remove', level2: 'remove', level3: 'remove' },
    modifications: ['Se mantiver original, verificar trilha crônica entre R737 e pino 20 do IC781'],
    warnings: ['Proteção ESD obrigatória ao manusear o leitor KSM-213D (Laser Classe 1).'],
    connectors: ['CN731 (16P FFC)', 'CN735 (10P)'],
    size: [1.7, 0.08, 1.35],
    pcbColor: '#3f3b52',
    posOriginal: [0.1, 0.72, 0.1],
    posCompact: [0.1, 0.72, 0.1],
    kind: 'cd',
  },
  {
    id: 'driver',
    num: 11,
    name: 'DRIVER Board',
    sonyCode: 'Driver Carrossel',
    zone: 'Mecanismo Óptico (CD)',
    ics: ['IC701 (BA6956AN)'],
    functionDetail: 'Driver de motor DC para acionamento da bandeja e giro do carrossel de 3 discos (CDM58F-K6).',
    downsizingNote: 'Descartável (bloco CD).',
    roles: { original: 'keep', level1: 'remove', level2: 'remove', level3: 'remove' },
    modifications: [],
    warnings: [],
    connectors: ['CN735 (10P)'],
    size: [0.65, 0.06, 0.5],
    pcbColor: '#3f3b52',
    posOriginal: [-1.0, 0.75, 0.55],
    posCompact: [-1.0, 0.75, 0.55],
    kind: 'driver',
  },
  {
    id: 'spdl',
    num: 12,
    name: 'SPDL Board',
    sonyCode: '1-684-307-11',
    zone: 'Mecanismo Óptico (CD)',
    ics: ['Conexões Motor Spindle'],
    functionDetail: 'Pequena placa soldada em 4 pontos diretamente sobre o motor de giro do CD na mecânica CDM58F-K6.',
    downsizingNote: 'Descartável (bloco CD).',
    roles: { original: 'keep', level1: 'remove', level2: 'remove', level3: 'remove' },
    modifications: [],
    warnings: [],
    connectors: ['CD Board'],
    size: [0.35, 0.05, 0.35],
    pcbColor: '#3f3b52',
    posOriginal: [0.15, 0.96, 0.1],
    posCompact: [0.15, 0.96, 0.1],
    kind: 'spdl',
  },
  {
    id: 'motor',
    num: 13,
    name: 'MOTOR Board',
    sonyCode: 'Motor Bandeja',
    zone: 'Mecanismo Óptico (CD)',
    ics: ['Motor DC carregamento/came'],
    functionDetail: 'Interliga o motor DC de abertura/came do carrossel CDM58F-K6 à DRIVER Board.',
    downsizingNote: 'Descartável (bloco CD).',
    roles: { original: 'keep', level1: 'remove', level2: 'remove', level3: 'remove' },
    modifications: [],
    warnings: [],
    connectors: ['DRIVER Board'],
    size: [0.4, 0.05, 0.35],
    pcbColor: '#3f3b52',
    posOriginal: [-0.65, 0.96, 0.85],
    posCompact: [-0.65, 0.96, 0.85],
    kind: 'motor',
  },
  {
    id: 'address',
    num: 14,
    name: 'ADDRESS SENSOR Board',
    sonyCode: 'Posição Carrossel',
    zone: 'Mecanismo Óptico (CD)',
    ics: ['IC711 (Sensor de posição)'],
    functionDetail: 'Identifica qual dos 3 compartimentos do carrossel está alinhado sobre a unidade óptica KSM-213D.',
    downsizingNote: 'Descartável (bloco CD).',
    roles: { original: 'keep', level1: 'remove', level2: 'remove', level3: 'remove' },
    modifications: [],
    warnings: [],
    connectors: ['CD Board'],
    size: [0.4, 0.05, 0.35],
    pcbColor: '#3f3b52',
    posOriginal: [0.85, 0.96, 0.55],
    posCompact: [0.85, 0.96, 0.55],
    kind: 'address',
  },
  // --- MODERNIZATION MODULES ---
  {
    id: 'esp32',
    num: 15,
    name: 'ESP32 DevKit V1',
    sonyCode: 'Módulo Modernização',
    zone: 'Modernização ESP32',
    ics: ['ESP32-WROOM-32 (Dual Core 240 MHz)', 'Wi-Fi + Bluetooth A2DP', 'I2S + PWM + GPIO 3,3 V'],
    functionDetail:
      'Cérebro moderno do sistema: recebe áudio Bluetooth A2DP / Wi-Fi / WebRadio, gera barramento I2S digital para o DAC externo e controla nativamente o BD3873FS (SC/SI em 3,3 V), relés RY901/RY2, STK MUTE, leitura de PROTECT e ventoinha PWM.',
    downsizingNote: 'Adicionado nos Níveis 1, 2 e 3.',
    roles: { original: 'remove', level1: 'add', level2: 'add', level3: 'add' },
    modifications: [
      'Usar resistores de proteção de 470 Ω–1 kΩ nas linhas SC/SI e bases dos transistores',
      'Manter antena Wi-Fi/BT afastada do transformador T911 e do dissipador metálico do STK',
      'Adicionar interface Web local / Home Assistant MQTT + encoder rotativo KY-040 opcional',
    ],
    warnings: [
      'NUNCA usar o DAC interno de 8 bits do ESP32 (ruído de fundo inaceitável sob ganho de 30 dB).',
      'NUNCA alimentar pela linha BU +5,6 V do T901.',
    ],
    connectors: ['I2S → PCM5102A', 'SC/SI → BD3873FS', 'GPIOs → Relés/PROTECT', '5 V Isolado'],
    size: [0.75, 0.08, 0.42],
    pcbColor: '#1a2736',
    posOriginal: [0.1, 0.35, 1.05],
    posCompact: [0.25, 0.12, 0.95],
    kind: 'esp32',
  },
  {
    id: 'dac',
    num: 16,
    name: 'DAC I2S PCM5102A',
    sonyCode: 'Módulo Áudio 32-bit/384kHz',
    zone: 'Modernização ESP32',
    ics: ['TI PCM5102A (SNR 112 dB, THD –93 dB)', 'Regulador LDO 3,3 V analógico'],
    functionDetail:
      'Converte o fluxo digital I2S do ESP32 em áudio estéreo analógico limpo (2,1 Vrms) sem o piso de ruído do DAC interno do ESP32.',
    downsizingNote: 'Adicionado nos Níveis 1, 2 e 3 (com atenuador resistivo na saída).',
    roles: { original: 'remove', level1: 'add', level2: 'add', level3: 'add' },
    modifications: [
      'Instalar divisor resistivo passivo na saída (ex.: 10 kΩ série + 3,3 kΩ shunt) para casar 2 Vrms com os 450 mV nominais do BD3873FS',
      'Alimentar o estágio analógico via filtro LC ou LDO dedicado de baixo ruído separado do digital do ESP32',
      'Para THD mínimo extremo, pode ser trocado por placa DAC ES9038Q2M I2S',
    ],
    warnings: [
      'Sem atenuador na saída, os 2 Vrms do PCM5102A saturam o estágio de entrada do BD3873FS (ganho mínimo de 18 dB).',
    ],
    connectors: ['I2S (BCK/LCK/DIN)', 'Saída L/R/AGND'],
    size: [0.5, 0.07, 0.36],
    pcbColor: '#3f2259',
    posOriginal: [0.95, 0.35, 0.9],
    posCompact: [1.05, 0.12, 0.72],
    kind: 'dac',
  },
  {
    id: 'psu5v',
    num: 17,
    name: 'Fonte Isolada 5V / 1A',
    sonyCode: 'Standby Dedicado ESP32',
    zone: 'Modernização ESP32',
    ics: ['Módulo AC-DC Isolado 5V/1A (ex. Hi-Link HLK-5M05)', 'Fusível Primário', 'Filtro LC'],
    functionDetail:
      'Fornece alimentação limpa e dedicada de 5 V / 1 A para o ESP32 e o DAC I2S, suportando picos de corrente Wi-Fi/Bluetooth (~400 mA) sem sobrecarregar o sub-transformador T901.',
    downsizingNote: 'Obrigatória nos Níveis 1, 2 e 3.',
    roles: { original: 'remove', level1: 'add', level2: 'add', level3: 'add' },
    modifications: [
      'Adicionar filtro LC (indutor 10–47 µH + capacitor Low-ESR 470 µF + cerâmico 100 nF) na saída de 5 V',
      'Unir o GND da fonte 5V ao ponto estrela de terra único para evitar loops de massa',
    ],
    warnings: ['Instalar fusível rápido de 0,5 A / 250 V e varistor no primário AC.'],
    connectors: ['AC IN (pré-relé)', '5 V DC → ESP32 & DAC'],
    size: [0.6, 0.24, 0.42],
    pcbColor: '#1f2937',
    posOriginal: [-0.85, 0.2, -0.75],
    posCompact: [-0.55, 0.12, 0.95],
    kind: 'psu5v',
  },
  {
    id: 'upc1237',
    num: 18,
    name: 'Proteção DC UPC1237',
    sonyCode: 'Módulo Externo Nível 3',
    zone: 'Modernização ESP32',
    ics: ['NEC uPC1237HA', 'Relé Potência 10 A', 'Circuito Anti-Pop 3 s'],
    functionDetail:
      'Substitui o relé RY2 e os detectores DC Q809/Q810 quando a MAIN Board é descartada no Nível 3, protegendo as caixas contra fuga DC e eliminando pops ao ligar/desligar.',
    downsizingNote: 'Obrigatória exclusivamente no Nível 3.',
    roles: { original: 'remove', level1: 'remove', level2: 'remove', level3: 'add' },
    modifications: ['Configurar saída de falha para sinalizar ao ESP32 cortar o relé AC RY901'],
    warnings: ['Sem este módulo no Nível 3, qualquer curto no STK402-070S aplica ±35 V DC direto nas bobinas dos falantes.'],
    connectors: ['Entrada L/R da POWER Board', 'Saída Protegida → Bornes Caixas'],
    size: [0.85, 0.1, 0.55],
    pcbColor: '#6b2020',
    posOriginal: [1.35, -0.45, 0.1],
    posCompact: [0.85, -0.68, 0.05],
    kind: 'upc1237',
  },
];

export const HARNESSES: HarnessSpec[] = [
  {
    id: 'ac_sub_trans',
    label: 'AC Chaveado (RY901 → T911)',
    from: 'subtrans',
    to: 'trans',
    pins: '2P VH',
    domain: 'power_ac',
    signals: 'Rede AC 127/220 V comutada pelo relé RY901',
    voltage: '127 / 220 V AC',
    activePaths: ['original', 'level1', 'level2', 'level3'],
    notes: 'Só energiza o transformador principal T911 após comando P.S. RELAY (Q901).',
  },
  {
    id: 'cn915',
    label: 'CN915 (T911 → POWER)',
    from: 'trans',
    to: 'power',
    pins: '3P VH (CT)',
    domain: 'power_ac',
    signals: 'Secundário simétrico AC de alta corrente para ponte D5SBA20 (+B / –B)',
    voltage: '~24 V–0–24 V AC (→ ±30..36 V DC)',
    activePaths: ['original', 'level1', 'level2', 'level3'],
    notes: 'Preservar o center tap como ponto estrela único de terra (P GND).',
  },
  {
    id: 'cn502',
    label: 'CN502 (MAIN ↔ POWER)',
    from: 'main',
    to: 'power',
    pins: '13P B2B',
    domain: 'audio',
    signals: 'Áudio pré L/R → STK402-070S (pinos 1/11), retorno amplificado → RY2, A GND',
    voltage: 'Sinal Linha + Saída Potência',
    activePaths: ['original', 'level1', 'level2'],
    notes: 'Conector rígido placa-a-placa de 13 vias (lado esquerdo da interface MAIN↔POWER).',
  },
  {
    id: 'cn503',
    label: 'CN503 (MAIN ↔ POWER)',
    from: 'main',
    to: 'power',
    pins: '13P B2B',
    domain: 'protection',
    signals: 'STK MUTE (Q504), Overload Detect (Q501/Q551), retornos P GND e barramentos auxiliares',
    voltage: 'Controle + Proteção ±B',
    activePaths: ['original', 'level1', 'level2'],
    notes: 'Segundo conector rígido de 13 vias complementar ao CN502.',
  },
  {
    id: 'cn601',
    label: 'CN601 (MAIN ↔ PANEL)',
    from: 'main',
    to: 'panel',
    pins: '30P B2B',
    domain: 'digital',
    signals: 'BU +5,6 V, –30 V, VF (VFD), SC/SI BD3873FS, PT8300, P.S. RELAY, SYS MUTE, PROTECT, IR',
    voltage: '+5,6 V / –30 V / Lógica 5 V',
    activePaths: ['original', 'level1'],
    notes: 'Barramento principal de 30 pinos; desconectado nos Níveis 2 e 3.',
  },
  {
    id: 'cn662',
    label: 'CN662 (PANEL ↔ KEY)',
    from: 'panel',
    to: 'key',
    pins: '13P XH',
    domain: 'digital',
    signals: 'Matriz resistiva de teclas táteis frontais (S621–S627) e LEDs do painel',
    voltage: '+5 V ADC',
    activePaths: ['original', 'level1'],
    notes: 'Removido junto com a interface frontal nos Níveis 2 e 3.',
  },
  {
    id: 'cn731',
    label: 'CN731 (MAIN ↔ CD Board)',
    from: 'main',
    to: 'cd',
    pins: '16P FFC',
    domain: 'digital',
    signals: '+5 V CD, controle serial DSP LC78622NE, áudio estéreo CD L/R',
    voltage: '+5 V / Sinal CD',
    activePaths: ['original'],
    notes: 'Cabo flat FFC de 16 vias; removido em todos os níveis de debloat.',
  },
  {
    id: 'cn735',
    label: 'CN735 (MAIN ↔ DRIVER)',
    from: 'main',
    to: 'driver',
    pins: '10P XH',
    domain: 'digital',
    signals: 'CD CTL ON/OFF, comandos motor bandeja/carrossel BA6956AN e sensores',
    voltage: '+5 V / +9 V Motor',
    activePaths: ['original'],
    notes: 'Chicote de 10 vias do carrossel de 3 CDs; removido no debloat.',
  },
  {
    id: 'psu_to_esp',
    label: 'Fonte 5 V Isolada → ESP32',
    from: 'psu5v',
    to: 'esp32',
    pins: '2P 5V/GND',
    domain: 'power_dc',
    signals: '+5 V dedicado (HLK-5M05 + filtro LC) + GND estrela',
    voltage: '5,0 V DC / 1 A',
    activePaths: ['level1', 'level2', 'level3'],
    notes: 'Evita sobrecarregar o sub-transformador T901 (0,5 W standby) durante picos Wi-Fi/BT.',
  },
  {
    id: 'esp_i2s_dac',
    label: 'I2S Digital (ESP32 → PCM5102A)',
    from: 'esp32',
    to: 'dac',
    pins: '4P (BCK/LCK/DIN/G)',
    domain: 'digital',
    signals: 'GPIO 26 (BCK), GPIO 25 (LCK/WS), GPIO 22 (DIN), GND — áudio PCM 24-bit',
    voltage: '3,3 V Lógica',
    activePaths: ['level1', 'level2', 'level3'],
    notes: 'Manter fios curtos (<10 cm) para minimizar EMI digital.',
  },
  {
    id: 'dac_to_main',
    label: 'Áudio Blindado (DAC → GAME IN)',
    from: 'dac',
    to: 'main',
    pins: '3P (L/R/AGND)',
    domain: 'audio',
    signals: 'Saída 2,1 Vrms do PCM5102A atenuada via divisor resistivo para ~450 mVrms → entrada BD3873FS',
    voltage: '~450 mVrms',
    activePaths: ['level1', 'level2'],
    notes: 'Usar cabo blindado com malha aterrada em apenas uma ponta (A GND) para zero hum.',
  },
  {
    id: 'esp_bd_scsi',
    label: 'Serial 2 Fios (ESP32 → BD3873FS P13/14)',
    from: 'esp32',
    to: 'main',
    pins: '2P (SC/SI)',
    domain: 'digital',
    signals: 'GPIO 18 → Pino 13 (SC) e GPIO 19 → Pino 14 (SI) do BD3873FS via 470 Ω–1 kΩ',
    voltage: '3,3 V Nativo (VIH ≥ 2,2 V)',
    activePaths: ['level2'],
    notes: 'Conexão direta sem conversor de nível: controla volume (1 dB), entrada, graves e agudos.',
  },
  {
    id: 'esp_relays',
    label: 'Segurança (ESP32 → MUTE / RY2 / PROTECT)',
    from: 'esp32',
    to: 'main',
    pins: '4P (G17/G21/G34/G)',
    domain: 'protection',
    signals: 'GPIO 17 → Q504 (STK MUTE), GPIO 21 → Q807 (RY2), GPIO 34 ← PROTECT (ativo LOW)',
    voltage: '3,3 V Condicionado',
    activePaths: ['level2'],
    notes: 'Mantém 100% da proteção DC/sobrecarga original da MAIN Board com corte instantâneo.',
  },
  {
    id: 'esp_ps_relay',
    label: 'P.S. RELAY (ESP32 GPIO 16 → Q901)',
    from: 'esp32',
    to: 'subtrans',
    pins: '2P (G16/GND)',
    domain: 'protection',
    signals: 'GPIO 16 via resistor 1 kΩ → base de Q901 para atracar RY901 (energiza T911)',
    voltage: '3,3 V → 0,7 V Vbe',
    activePaths: ['level2', 'level3'],
    notes: 'Liga/desliga o transformador principal por Bluetooth/Wi-Fi e corta AC em falha.',
  },
  {
    id: 'esp_ir_rem',
    label: 'IR Sony SIRCS 40 kHz (ESP32 → RM601)',
    from: 'esp32',
    to: 'rem',
    pins: 'LED IR 940 nm',
    domain: 'digital',
    signals: 'Protocolo Sony SIRCS 12/15-bit em 40 kHz emulando o controle RM-SR200',
    voltage: '3,3 V PWM 40 kHz',
    activePaths: ['level1'],
    notes: 'Zero corte de trilhas na Arquitetura A.',
  },
  {
    id: 'dac_to_power',
    label: 'Áudio Direto + STK MUTE (Nível 3)',
    from: 'dac',
    to: 'power',
    pins: '4P (L/R/AGND/MUTE)',
    domain: 'audio',
    signals: 'Sinal atenuado direto nas entradas Ch.1/Ch.2 do STK402-070S (CN502) + Q504',
    voltage: 'Linha (< 500 mVrms)',
    activePaths: ['level3'],
    notes: 'Exige controle de volume confiável antes do STK (ganho fixo de 30 dB).',
  },
  {
    id: 'power_to_upc',
    label: 'Saída Potência → Proteção DC UPC1237',
    from: 'power',
    to: 'upc1237',
    pins: '3P (L+/R+/PGND)',
    domain: 'protection',
    signals: 'Saídas após R511/R561 (CN501) → relé anti-pop e detector DC externo UPC1237',
    voltage: '±30 V pico / até 6 A',
    activePaths: ['level3'],
    notes: 'Obrigatório no Nível 3 para proteger os falantes contra curto interno do híbrido.',
  },
];

export const STK402_PINOUT = [
  { pin: 1, name: 'Ch.1 IN', desc: 'Entrada de sinal Canal 1 (acoplamento típico 2,2 µF; C501 = 10 µF/50 V na Sony)', alert: false },
  { pin: 2, name: 'Ch.1 NF', desc: 'Realimentação negativa Canal 1 (ganho típico 30 dB com rede 56 kΩ / 1,8 kΩ)', alert: false },
  { pin: 3, name: 'Pre -VCC', desc: 'Alimentação negativa do estágio pré-amplificador (desacoplada via RC)', alert: false },
  { pin: 4, name: 'Pre +VCC', desc: 'Alimentação positiva do estágio pré-amplificador', alert: false },
  { pin: 5, name: 'BIAS', desc: 'Conexão da malha de polarização (bias)', alert: false },
  { pin: 6, name: '+VCC', desc: 'Barramento positivo de potência (máx. ±44 V em 6 Ω / ±50 V sem sinal)', alert: false },
  { pin: 7, name: '-VCC', desc: 'Barramento negativo de potência', alert: false },
  { pin: 8, name: 'Ch.2 +VE', desc: 'Saída lado positivo (emissor NPN) do Canal 2 → resistor de emissor externo', alert: false },
  { pin: 9, name: 'Ch.2 NF', desc: 'Realimentação negativa Canal 2', alert: false },
  { pin: 10, name: 'SUB GND', desc: 'Terra do substrato metálico (referência de potência)', alert: false },
  { pin: 11, name: 'Ch.2 IN', desc: 'Entrada de sinal Canal 2', alert: false },
  {
    pin: 12,
    name: 'Ch.2 -VE / MUTE (Sufixo S!)',
    desc: 'ALERTA CRÍTICO: No STK402-070S do HCD-RG22, Q581 fornece ~–36 V ao pino 12 para desabilitar o mute! Confirmar fisicamente na p. 33 antes de substituir ou injetar tensão.',
    alert: true,
  },
  { pin: 13, name: 'Ch.1 +VE', desc: 'Saída lado positivo (emissor NPN) do Canal 1', alert: false },
  { pin: 14, name: 'Ch.1 -VE', desc: 'Saída lado negativo (emissor PNP) do Canal 1', alert: false },
  { pin: 15, name: 'SUB / NC', desc: 'Conexão interna / substrato', alert: false },
];

export const BD3873_PINOUT = [
  { pL: 1, nL: 'VIN1', fL: 'Entrada volume Ch 1', pR: 13, nR: 'SC', fR: 'Serial Clock Input (lógica 2,2–5,5 V — 3,3 V direto!)', hiR: true },
  { pL: 2, nL: 'VIN2', fL: 'Entrada volume Ch 2', pR: 14, nR: 'SI', fR: 'Serial Data Input (lógica 2,2–5,5 V — 3,3 V direto!)', hiR: true },
  { pL: 3, nL: 'SEL2', fL: 'Saída seletor entrada Ch 2', pR: 15, nR: 'VCC', fR: 'Alimentação positiva (4,5 a 9,5 V; ~9 V de IC801)', hiR: false },
  { pL: 4, nL: 'SEL1', fL: 'Saída seletor entrada Ch 1', pR: 16, nR: 'OUT2', fR: 'Saída de áudio processado Ch 2', hiR: false },
  { pL: 5, nL: 'A1', fL: 'Entrada áudio A — Ch 1', pR: 17, nR: 'OUT1', fR: 'Saída de áudio processado Ch 1', hiR: false },
  { pL: 6, nL: 'A2', fL: 'Entrada áudio A — Ch 2', pR: 18, nR: 'BOUT1', fR: 'Filtro externo de graves Ch 1 (saída — mod f0)', hiR: false },
  { pL: 7, nL: 'B1', fL: 'Entrada áudio B — Ch 1', pR: 19, nR: 'BNF1', fR: 'Filtro externo de graves Ch 1 (realim. — mod f0)', hiR: false },
  { pL: 8, nL: 'B2', fL: 'Entrada áudio B — Ch 2', pR: 20, nR: 'BOUT2', fR: 'Filtro externo de graves Ch 2 (saída — mod f0)', hiR: false },
  { pL: 9, nL: 'C1', fL: 'Entrada áudio C — Ch 1', pR: 21, nR: 'BNF2', fR: 'Filtro externo de graves Ch 2 (realim. — mod f0)', hiR: false },
  { pL: 10, nL: 'C2', fL: 'Entrada áudio C — Ch 2', pR: 22, nR: 'TNF2', fR: 'Filtro externo de agudos Ch 2', hiR: false },
  { pL: 11, nL: 'FILTER', fL: 'Desacoplamento ref. 1/2 VCC', pR: 23, nR: 'TNF1', fR: 'Filtro externo de agudos Ch 1', hiR: false },
  { pL: 12, nL: 'GND', fL: 'Terra analógico/digital (ligar ao ESP32)', pR: 24, nR: 'CAP', fR: 'Constante de tempo anti-ruído Surround', hiR: false },
];

export const THD_MODS: ThdMod[] = [
  {
    id: 'star_ground',
    title: 'Aterramento Estrela Estrito (P GND × A GND)',
    boardId: 'power',
    boardName: 'POWER + MAIN + TRANS',
    category: 'Aterramento',
    components: 'Fio cobre 14–16 AWG do center tap T911 aos capacitores de filtro',
    whatItDoes:
      'Separa totalmente o retorno de alta corrente dos falantes e do STK402-070S (P GND) do terra de sinal do BD3873FS e DAC (A GND), unindo-os apenas em um único ponto estrela nos capacitores de filtro.',
    whyItLowersThd:
      'Elimina modulação do terra de entrada por correntes de saída (causa clássica de distorção por intermodulação IMD e zumbido de 60/120 Hz).',
    thd5wDelta: -0.0018,
    thd40wDelta: -0.035,
    noiseFloorGainDb: 8,
    difficulty: 'Média',
    costTier: 'Baixo',
    precautions: 'Nunca criar dois caminhos de retorno entre DAC/ESP32 e MAIN Board; blindagem de cabos de áudio ligada em apenas uma ponta.',
    compatiblePaths: ['original', 'level1', 'level2', 'level3'],
  },
  {
    id: 'recap_psu',
    title: 'Recap de Fonte Principal + Bypass MKP 100 nF',
    boardId: 'power',
    boardName: 'POWER & TRANS Board',
    category: 'Fonte',
    components: 'C546 (3.300 µF/35 V → 4.700–6.800 µF/50 V Low-ESR) + 2× WIMA MKP 100 nF/100 V + C911–C913',
    whatItDoes:
      'Substitui eletrolíticos com >20 anos de envelhecimento por capacitores de baixa ESR com maior reserva de carga e adiciona bypass de filme rente aos pinos +VCC/–VCC do STK.',
    whyItLowersThd:
      'Reduz o ripple da fonte sob graves pesados (evita sag assimétrico e IMD) e abaixa a impedância da fonte em altas frequências.',
    thd5wDelta: -0.0012,
    thd40wDelta: -0.045,
    noiseFloorGainDb: 4,
    difficulty: 'Baixa',
    costTier: 'Médio',
    precautions: 'Não exceder 6.800–10.000 µF para não estressar os diodos retificadores D541–D543 na corrente de partida (inrush).',
    compatiblePaths: ['original', 'level1', 'level2', 'level3'],
  },
  {
    id: 'nfb_bipolar',
    title: 'Capacitores de Entrada Filme & NFB Bipolar no STK',
    boardId: 'power',
    boardName: 'POWER Board',
    category: 'Sinal',
    components: 'C501 (entrada Ch1/Ch2: filme polipropileno 2,2–4,7 µF) + capacitor da malha NF (pinos 2 e 9) bipolar Nichicon Muse ES',
    whatItDoes:
      'Troca os eletrolíticos polarizados no caminho direto do sinal e na malha de realimentação negativa (NFB) por filme/bipolar de áudio.',
    whyItLowersThd:
      'Eletrolíticos polarizados na malha de realimentação introduzem distorção harmônica não-linear em baixas frequências (<200 Hz) devido à absorção dielétrica.',
    thd5wDelta: -0.0015,
    thd40wDelta: -0.025,
    noiseFloorGainDb: 2,
    difficulty: 'Média',
    costTier: 'Baixo',
    precautions: 'Manter a frequência de corte original da rede 56 kΩ / 1,8 kΩ para preservar margem de fase e estabilidade DC.',
    compatiblePaths: ['original', 'level1', 'level2', 'level3'],
  },
  {
    id: 'opamp_swap',
    title: 'Upgrade do Buffer IC303 (NJM4565D → OPA2134 / LM4562)',
    boardId: 'main',
    boardName: 'MAIN Board',
    category: 'Pré-Amp',
    components: 'Soquete DIP-8 torneado + OPA2134PA (ou LM4562NA / NJM2068) + 2× cerâmico NP0/X7R 100 nF nos pinos de alimentação',
    whatItDoes:
      'Substitui o antigo op-amp NJM4565D (slew-rate limitado e maior ruído) por um amplificador operacional moderno de baixíssima distorção (<0,00008% THD).',
    whyItLowersThd:
      'Reduz distorção de cruzamento e ruído térmico no estágio buffer logo antes do ganho de 30 dB do STK402-070S.',
    thd5wDelta: -0.0014,
    thd40wDelta: -0.015,
    noiseFloorGainDb: 5,
    difficulty: 'Média',
    costTier: 'Baixo',
    precautions: 'Soldar capacitores de desacoplamento de 100 nF direto nos pinos 4 e 8 do soquete para impedir oscilação ultrassônica em op-amps rápidos.',
    compatiblePaths: ['original', 'level1', 'level2'],
  },
  {
    id: 'dac_attenuator',
    title: 'Casamento de Ganho + LDO Limpo no DAC I2S',
    boardId: 'dac',
    boardName: 'DAC PCM5102A + Entrada',
    category: 'Pré-Amp',
    components: 'Divisor resistivo metal-film 1% (10 kΩ / 3,3 kΩ) + LDO dedicado (ex. LP5907 / AMS1117 + filtro LC)',
    whatItDoes:
      'Atenua os 2,1 Vrms do PCM5102A para ~450 mVrms (casando com a janela ótima do BD3873FS) e isola a alimentação analógica do DAC do ruído Wi-Fi/BT do ESP32.',
    whyItLowersThd:
      'Evita clipping precoce no estágio de entrada do BD3873FS (que parte de +18 dB mínimos) e remove zumbido digital de pacotes RF.',
    thd5wDelta: -0.002,
    thd40wDelta: -0.03,
    noiseFloorGainDb: 7,
    difficulty: 'Baixa',
    costTier: 'Baixo',
    precautions: 'Usar resistores metal-film 1% pareados nos canais L e R para manter balanço estéreo < 0,1 dB.',
    compatiblePaths: ['level1', 'level2', 'level3'],
  },
  {
    id: 'pre_vcc_decouple',
    title: 'Desacoplamento RC Reforçado de Pre +VCC / –VCC (Pinos 3 e 4)',
    boardId: 'power',
    boardName: 'POWER Board',
    category: 'Fonte',
    components: 'Capacitores Low-ESR (220–470 µF/50 V) + filme 100 nF nos pinos 3 e 4 do STK402-070S',
    whatItDoes:
      'Estabiliza a alimentação do estágio diferencial/pré-driver interno do híbrido STK402-070S separadamente das quedas de tensão dos transistores de saída.',
    whyItLowersThd:
      'Melhora o PSRR (Rejeição da Fonte de Alimentação) do estágio de entrada do STK, reduzindo distorção harmônica de 2ª e 3ª ordem sob picos dinâmicos.',
    thd5wDelta: -0.0008,
    thd40wDelta: -0.02,
    noiseFloorGainDb: 3,
    difficulty: 'Média',
    costTier: 'Baixo',
    precautions: 'Respeitar temperatura máxima do ferro (270 °C) e no máximo 3 ressoldagens por ilha conforme manual Sony.',
    compatiblePaths: ['original', 'level1', 'level2', 'level3'],
  },
  {
    id: 'bass_filter_recalc',
    title: 'Recálculo do Filtro de Graves BD3873FS (f0 < 80 Hz)',
    boardId: 'main',
    boardName: 'MAIN Board',
    category: 'Sinal',
    components: 'Resistores/Capacitores de filme nos pinos BOUT1/BNF1 (18/19) e BOUT2/BNF2 (20/21)',
    whatItDoes:
      'Desloca a frequência central do reforço de graves (originalmente ~80 Hz calibrado para as caixas SS-RG22B) para ~45–55 Hz para monitores modernos.',
    whyItLowersThd:
      'Elimina o pico artificial de médio-grave que leva o amplificador ao ceifamento prematuro em músicas modernas.',
    thd5wDelta: -0.0003,
    thd40wDelta: -0.015,
    noiseFloorGainDb: 1,
    difficulty: 'Alta',
    costTier: 'Baixo',
    precautions: 'Calcular R e C com a fórmula exata do filtro passa-faixa no datasheet ROHM BD3870FS–BD3873FS.',
    compatiblePaths: ['original', 'level1', 'level2'],
  },
  {
    id: 'pwm_thermal',
    title: 'Controle Térmico Ativo (NTC/DS18B20 + Ventoinha 12 V PWM)',
    boardId: 'power',
    boardName: 'POWER Board / Dissipador',
    category: 'Térmica',
    components: 'Sensor DS18B20/NTC colado ao dissipador + Ventoinha 12 V (alimentada por IC802) + MOSFET controlado por ESP32 (25 kHz PWM)',
    whatItDoes:
      'Mantém o substrato metálico (Tc) do STK402-070S bem abaixo de 125 °C mesmo em gabinetes compactados de Nível 2/3.',
    whyItLowersThd:
      'Mantém o ponto de polarização (bias) do classe AB estável, evitando deriva térmica de corrente quiescente e aumento de THD a quente.',
    thd5wDelta: -0.0004,
    thd40wDelta: -0.01,
    noiseFloorGainDb: 0,
    difficulty: 'Baixa',
    costTier: 'Baixo',
    precautions: 'Usar PWM acima de 25 kHz (ultrassônico) para a ventoinha não gerar ruído audível nem interferir no áudio.',
    compatiblePaths: ['level1', 'level2', 'level3'],
  },
];

export const CHRONIC_DEFECTS: ChronicDefect[] = [
  {
    symptom: 'Liga normalmente, mas sem som nos dois canais',
    cause: 'Resistores de proteção R511 e R561 (1 Ω / 1 W) abertos',
    procedure: 'Medir R511 e R561; se abertos, testar STK402-070S contra curto antes de substituir por resistores equivalentes.',
    boardId: 'power',
  },
  {
    symptom: 'Aparelho mudo (sem áudio nas saídas)',
    cause: 'Transistor de mute Q313 (2SC3052) em curto ou com fuga',
    procedure: 'Testar Q313 e Q314 na malha SYS MUTE e confirmar presença de áudio nos pinos 16 e 17 do BD3873FS.',
    boardId: 'main',
  },
  {
    symptom: 'Relé de saída RY2 não atraca (aparelho mudo)',
    cause: 'Resistor R920 (0,33 Ω) na saída do transformador alterado',
    procedure: 'Substituir R920 diretamente — pode medir normal a frio no multímetro e falhar sob carga.',
    boardId: 'trans',
  },
  {
    symptom: 'Desliga imediatamente ao conectar as caixas',
    cause: 'Solda fria ou trilha partida no conector CN501',
    procedure: 'Inspecionar com lupa, ressoldar e reforçar as trilhas no conector CN501 e terminais do relé RY2.',
    boardId: 'power',
  },
  {
    symptom: 'Volume dispara ao máximo e não abaixa',
    cause: 'Capacitores C610 e C611 no painel (formato axial semelhante a resistores)',
    procedure: 'Substituir C610 e C611 na PANEL Board (confirmar valor na p. 31 do manual) e limpar o encoder.',
    boardId: 'panel',
  },
  {
    symptom: 'Exibe "PUSH POWER PROTECT" ao ligar',
    cause: 'Curto nas caixas, STK402-070S em curto (DC na saída) ou falha em Q501/Q551/Q809/Q810',
    procedure: 'Medir tensão DC antes do relé RY2; se houver tensão próxima a +B ou –B, isolar IC501 para confirmar avaria.',
    boardId: 'power',
  },
  {
    symptom: 'Não lê CD e motor spindle não gira',
    cause: 'Trilha rompida entre R737 e o pino 20 do IC781 (MM1469XH)',
    procedure: 'Reconstruir a trilha com fio esmaltado fino entre R737 e o pino 20 do driver na CD Board.',
    boardId: 'cd',
  },
];

export const SERVICE_COMMANDS = [
  {
    name: 'Cold Reset (Limpeza de memória / sair do Aging Mode)',
    keys: 'GROOVE + POWER (ou STOP + GROOVE + POWER em algumas revisões)',
    result: 'Display exibe "COLD RESET" e restaura configurações de fábrica.',
  },
  {
    name: 'Travar / Destravar Bandeja de CD',
    keys: 'STOP + OPEN/CLOSE',
    result: 'Display exibe "LOCKED" ou "UNLOCKED".',
  },
  {
    name: 'Regra de Soldagem Sony (Manual de Serviço)',
    keys: 'Ferro de solda a ~270 °C · Máximo 3 ressoldagens por terminal',
    result: 'Evita descolamento das trilhas de fenolite/cobre envelhecidas.',
  },
];
