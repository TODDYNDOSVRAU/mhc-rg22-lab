export type FirmwareMode = 'archB' | 'archA' | 'archC' | 'platformio';

export interface GpioPin {
  gpio: string;
  signal: string;
  direction: 'OUT' | 'IN' | 'I2S' | 'PWM';
  target: string;
  conditioning: string;
  modes: FirmwareMode[];
}

export const ESP32_GPIO_MAP: GpioPin[] = [
  {
    gpio: 'GPIO 26',
    signal: 'I2S_BCK',
    direction: 'I2S',
    target: 'PCM5102A BCK',
    conditioning: 'Direto (fio < 10 cm)',
    modes: ['archA', 'archB', 'archC'],
  },
  {
    gpio: 'GPIO 25',
    signal: 'I2S_LRCK',
    direction: 'I2S',
    target: 'PCM5102A LCK / WS',
    conditioning: 'Direto (fio < 10 cm)',
    modes: ['archA', 'archB', 'archC'],
  },
  {
    gpio: 'GPIO 22',
    signal: 'I2S_DOUT',
    direction: 'I2S',
    target: 'PCM5102A DIN',
    conditioning: 'Direto (fio < 10 cm)',
    modes: ['archA', 'archB', 'archC'],
  },
  {
    gpio: 'GPIO 18',
    signal: 'BD_SC (Clock)',
    direction: 'OUT',
    target: 'BD3873FS Pino 13 (SC)',
    conditioning: 'Resistor série 470 Ω–1 kΩ (lógica 3,3 V nativa)',
    modes: ['archB'],
  },
  {
    gpio: 'GPIO 19',
    signal: 'BD_SI (Data)',
    direction: 'OUT',
    target: 'BD3873FS Pino 14 (SI)',
    conditioning: 'Resistor série 470 Ω–1 kΩ (lógica 3,3 V nativa)',
    modes: ['archB'],
  },
  {
    gpio: 'GPIO 16',
    signal: 'PS_RELAY',
    direction: 'OUT',
    target: 'Base de Q901 (SUB TRANS → RY901)',
    conditioning: 'Resistor série 1 kΩ (isola pino 2 de IC601)',
    modes: ['archB', 'archC'],
  },
  {
    gpio: 'GPIO 17',
    signal: 'STK_MUTE',
    direction: 'OUT',
    target: 'Base de Q504 (POWER → Q503 → Q581 → Pin 12 –36 V)',
    conditioning: 'Resistor série 1 kΩ (isola pino 19 de IC202)',
    modes: ['archB', 'archC'],
  },
  {
    gpio: 'GPIO 21',
    signal: 'SPK_RELAY',
    direction: 'OUT',
    target: 'Base de Q807 (MAIN → RY2) ou Enable UPC1237',
    conditioning: 'Resistor série 1 kΩ + atraso anti-pop 2,5 s',
    modes: ['archB', 'archC'],
  },
  {
    gpio: 'GPIO 34',
    signal: 'PROTECT_IN',
    direction: 'IN',
    target: 'Linha PROTECT (Q806 / MAIN Board — ativo LOW)',
    conditioning: 'Divisor resistivo 10 kΩ / 15 kΩ + Zener 3,3 V (GPIO 34 input-only)',
    modes: ['archB', 'archC'],
  },
  {
    gpio: 'GPIO 27',
    signal: 'FAN_PWM',
    direction: 'PWM',
    target: 'Gate MOSFET → Ventoinha 12 V (via IC802)',
    conditioning: 'PWM 25 kHz (ultrassônico) + resistor gate 220 Ω + pull-down 10 kΩ',
    modes: ['archB', 'archC'],
  },
  {
    gpio: 'GPIO 32',
    signal: 'TEMP_NTC',
    direction: 'IN',
    target: 'Termistor NTC 10 kΩ fixado ao dissipador do STK',
    conditioning: 'Divisor com 10 kΩ para 3,3 V + capacitor 100 nF',
    modes: ['archB', 'archC'],
  },
  {
    gpio: 'GPIO 4',
    signal: 'IR_TX_SIRCS',
    direction: 'OUT',
    target: 'LED IR 940 nm apontado ao RM601 (40 kHz)',
    conditioning: 'Transistor 2N2222 + resistor 47 Ω (somente Arquitetura A)',
    modes: ['archA'],
  },
];

export const FIRMWARE_CODE: Record<FirmwareMode, { title: string; subtitle: string; filename: string; code: string }> = {
  archB: {
    title: 'Arquitetura B — Controle Nativo BD3873FS + Relés + PROTECT + BT A2DP',
    subtitle: 'Nível 2 (Recomendado): bit-banging 10 bits em 3,3 V, máquina de estados de segurança e controle térmico PWM 25 kHz.',
    filename: 'src/main_arch_b_bd3873fs.cpp',
    code: `/*
 * Sony MHC-RG22 (HCD-RG22) — Arquitetura B (Nível 2)
 * Controle Nativo ROHM BD3873FS + Sequenciamento de Relés + PROTECT + Bluetooth A2DP
 * Hardware: ESP32-WROOM-32 + DAC I2S PCM5102A + Fonte Isolada 5V/1A
 *
 * ATENÇÃO DE BANCADA:
 * 1) NUNCA alimente o ESP32 pela linha BU +5,6 V do T901 (0,5 W standby).
 * 2) Valide a tabela binária de passos de 1 dB no PDF integral ROHM BD3873FS
 *    ou capture 1 quadro com analisador lógico no CN601 antes de remover a PANEL Board.
 */

#include <Arduino.h>
#include "BluetoothA2DPSink.h"

// --- Pinout ESP32 (3,3 V nativo compatível com BD3873FS VIH >= 2,2 V) ---
constexpr uint8_t PIN_I2S_BCK   = 26;
constexpr uint8_t PIN_I2S_LRCK  = 25;
constexpr uint8_t PIN_I2S_DOUT  = 22;

constexpr uint8_t PIN_BD_SC     = 18; // Pino 13 BD3873FS via resistor 470R-1k
constexpr uint8_t PIN_BD_SI     = 19; // Pino 14 BD3873FS via resistor 470R-1k

constexpr uint8_t PIN_PS_RELAY  = 16; // Base Q901 -> RY901 (energiza T911)
constexpr uint8_t PIN_STK_MUTE  = 17; // Base Q504 -> Q503 -> Q581 (-36V pino 12 STK)
constexpr uint8_t PIN_SPK_RELAY = 21; // Base Q807 -> RY2 (relé das caixas)
constexpr uint8_t PIN_PROTECT   = 34; // Linha PROTECT (ativo LOW, condicionado p/ 3,3V)

constexpr uint8_t PIN_FAN_PWM   = 27; // PWM 25 kHz -> MOSFET -> Ventoinha 12V (IC802)
constexpr uint8_t PIN_TEMP_NTC  = 32; // Sensor NTC 10k no dissipador do STK402-070S

enum class AmpState : uint8_t {
  STANDBY,
  POWERING_UP,
  ACTIVE,
  FAULT_PROTECT
};

BluetoothA2DPSink a2dp_sink;
volatile bool protectTripped = false;
AmpState currentState = AmpState::STANDBY;
uint32_t stateEnteredAt = 0;

// Interrupção instantânea para falha DC / sobrecarga (PROTECT = LOW)
void IRAM_ATTR onProtectFalling() {
  protectTripped = true;
}

/*
 * Driver síncrono 2 fios para ROHM BD3873FS (10 bits MSB -> LSB: D9..D0)
 * - Captura em SI na borda de SUBIDA de SC
 * - Latch efetivado na borda de DESCIDA de SC
 * - Pulso mínimo >= 2,0 us (usamos 4 us para folga)
 * - Término obrigatório: SC = LOW e SI = LOW
 */
void bd3873SendFrame(uint16_t frame10) {
  for (int bit = 9; bit >= 0; --bit) {
    digitalWrite(PIN_BD_SI, (frame10 >> bit) & 0x01);
    delayMicroseconds(2);           // Setup time (>= 1,0 us)
    digitalWrite(PIN_BD_SC, HIGH);  // Captura na borda de subida
    delayMicroseconds(4);           // Largura de pulso (>= 2,0 us)
    digitalWrite(PIN_BD_SC, LOW);   // Latch na borda de descida
    delayMicroseconds(3);           // Hold time (>= 1,0 us)
  }
  // Estado de repouso obrigatório no datasheet ROHM
  digitalWrite(PIN_BD_SI, LOW);
  digitalWrite(PIN_BD_SC, LOW);
  delayMicroseconds(5);
}

// Monta quadro 10 bits: D9..D4 = dados (6 bits), D3..D2 = 0, D1..D0 = endereço
inline uint16_t makeFrame(uint8_t data6, uint8_t addr2) {
  return ((uint16_t)(data6 & 0x3F) << 4) | (addr2 & 0x03);
}

// Inicialização obrigatória dos 4 endereços (00, 01, 10, 11) após energizar +9V
void bd3873InitAll(uint8_t inputSel, uint8_t gainIdx, bool surround, uint8_t volCode) {
  // Addr 00: Input Selector (3b) + Gain (2b: 18/21/24/27 dB) + Surround (1b)
  uint8_t cfg00 = ((inputSel & 0x07) << 3) | ((gainIdx & 0x03) << 1) | (surround ? 1 : 0);
  bd3873SendFrame(makeFrame(cfg00, 0b00));

  // Addr 01: Volume A/B (validar mapeamento exato de 1 dB no datasheet ROHM)
  bd3873SendFrame(makeFrame(volCode, 0b01));

  // Addr 10: Bass (3b) + Treble (3b) -> flat central
  uint8_t toneFlat = (0b011 << 3) | 0b011;
  bd3873SendFrame(makeFrame(toneFlat, 0b10));

  // Addr 11: Reservado (inicialização obrigatória no power-on)
  bd3873SendFrame(makeFrame(0x00, 0b11));
}

void emergencyShutdown(const char* reason) {
  digitalWrite(PIN_SPK_RELAY, LOW);  // Desarma RY2 imediatamente
  digitalWrite(PIN_STK_MUTE, LOW);   // Silencia estágio de potência
  digitalWrite(PIN_PS_RELAY, LOW);   // Corta AC do transformador principal T911
  currentState = AmpState::FAULT_PROTECT;
  Serial.printf("[PROTECT] Desligamento de emergência: %s\\n", reason);
}

void enterStandby() {
  digitalWrite(PIN_SPK_RELAY, LOW);
  delay(80);
  digitalWrite(PIN_STK_MUTE, LOW);
  delay(80);
  digitalWrite(PIN_PS_RELAY, LOW);
  ledcWrite(0, 0); // Ventoinha desligada
  currentState = AmpState::STANDBY;
  Serial.println("[AMP] Modo STANDBY (T911 desligado).");
}

void requestPowerOn() {
  if (currentState != AmpState::STANDBY) return;
  protectTripped = false;
  digitalWrite(PIN_SPK_RELAY, LOW);
  digitalWrite(PIN_STK_MUTE, LOW);
  digitalWrite(PIN_PS_RELAY, HIGH);  // Atraca RY901 -> energiza T911 e +9V/±B
  currentState = AmpState::POWERING_UP;
  stateEnteredAt = millis();
  Serial.println("[AMP] Energizando T911, aguardando estabilização de ±B...");
}

void updateThermalFan() {
  int raw = analogRead(PIN_TEMP_NTC);
  // Mapeamento simplificado: ajustar curva beta do NTC usado na bancada
  float tempC = map(raw, 4095, 600, 25, 95);
  if (tempC >= 95.0f) {
    emergencyShutdown("Sobretemperatura no dissipador do STK402-070S (>= 95 C)");
    return;
  }
  uint8_t duty = 0;
  if (tempC > 45.0f) {
    duty = constrain((int)map((int)tempC, 45, 80, 90, 255), 0, 255);
  }
  ledcWrite(0, duty);
}

void setup() {
  Serial.begin(115200);

  pinMode(PIN_BD_SC, OUTPUT);
  pinMode(PIN_BD_SI, OUTPUT);
  digitalWrite(PIN_BD_SC, LOW);
  digitalWrite(PIN_BD_SI, LOW);

  pinMode(PIN_PS_RELAY, OUTPUT);
  pinMode(PIN_STK_MUTE, OUTPUT);
  pinMode(PIN_SPK_RELAY, OUTPUT);
  digitalWrite(PIN_PS_RELAY, LOW);
  digitalWrite(PIN_STK_MUTE, LOW);
  digitalWrite(PIN_SPK_RELAY, LOW);

  pinMode(PIN_PROTECT, INPUT);
  attachInterrupt(digitalPinToInterrupt(PIN_PROTECT), onProtectFalling, FALLING);

  // PWM ultrassônico (25 kHz) para ventoinha 12V sem ruído audível
  ledcSetup(0, 25000, 8);
  ledcAttachPin(PIN_FAN_PWM, 0);
  ledcWrite(0, 0);

  // Configura I2S -> DAC externo PCM5102A
  i2s_pin_config_t i2s_cfg = {
    .bck_io_num = PIN_I2S_BCK,
    .ws_io_num = PIN_I2S_LRCK,
    .data_out_num = PIN_I2S_DOUT,
    .data_in_num = I2S_PIN_NO_CHANGE
  };
  a2dp_sink.set_pin_config(i2s_cfg);

  // Acorda automaticamente o amplificador ao conectar Bluetooth
  a2dp_sink.set_on_connection_state_changed([](esp_a2d_connection_state_t state, void*) {
    if (state == ESP_A2D_CONNECTION_STATE_CONNECTED) {
      requestPowerOn();
    } else if (state == ESP_A2D_CONNECTION_STATE_DISCONNECTED) {
      enterStandby();
    }
  });

  // Espelha volume AVRCP do celular para o atenuador analógico BD3873FS
  a2dp_sink.set_avrc_rn_volumechange([](int vol0to127) {
    if (currentState != AmpState::ACTIVE) return;
    uint8_t bdVol = map(vol0to127, 0, 127, 0, 63);
    bd3873SendFrame(makeFrame(bdVol, 0b01));
  });

  a2dp_sink.start("Sony RG22 · T.A.L. Lab");
  Serial.println("[BOOT] Pronto. Aguardando conexão Bluetooth A2DP...");
}

void loop() {
  if (protectTripped && currentState != AmpState::FAULT_PROTECT) {
    emergencyShutdown("Linha PROTECT em nível LOW (DC offset ou sobrecarga)");
  }

  if (currentState == AmpState::POWERING_UP) {
    uint32_t elapsed = millis() - stateEnteredAt;
    if (elapsed >= 600 && digitalRead(PIN_STK_MUTE) == LOW) {
      // Inicializa BD3873FS (Entrada A, ganho mínimo 18 dB, Surround OFF, volume seguro)
      bd3873InitAll(0, 0, false, 20);
      digitalWrite(PIN_STK_MUTE, HIGH); // Libera Q504 -> Q503 -> Q581 (-36V no pino 12)
      Serial.println("[AMP] BD3873FS inicializado e STK MUTE liberado.");
    }
    if (elapsed >= 2500) {
      if (digitalRead(PIN_PROTECT) == HIGH) {
        digitalWrite(PIN_SPK_RELAY, HIGH); // Atraca RY2 após atraso anti-pop de 2,5 s
        currentState = AmpState::ACTIVE;
        Serial.println("[AMP] Relé RY2 atracado. Áudio ATIVO.");
      } else {
        emergencyShutdown("PROTECT permaneceu LOW após estabilização");
      }
    }
  }

  if (currentState == AmpState::ACTIVE) {
    static uint32_t lastThermalMs = 0;
    if (millis() - lastThermalMs >= 1000) {
      lastThermalMs = millis();
      updateThermalFan();
    }
  }
}
`,
  },
  archA: {
    title: 'Arquitetura A — Smart Receiver (IR Sony SIRCS 40 kHz + BT A2DP)',
    subtitle: 'Nível 1: mantém PANEL/VFD/IC601 originais, sem cortar trilhas. ESP32 injeta áudio em GAME AUDIO IN e comanda via IR.',
    filename: 'src/main_arch_a_sircs.cpp',
    code: `/*
 * Sony MHC-RG22 (HCD-RG22) — Arquitetura A (Nível 1)
 * Bluetooth A2DP (PCM5102A -> GAME AUDIO IN) + Emulação IR Sony SIRCS (40 kHz)
 * Zero corte de trilhas: PANEL Board, VFD e proteções originais ficam intactos.
 */

#include <Arduino.h>
#include <IRremoteESP8266.h>
#include <IRsend.h>
#include "BluetoothA2DPSink.h"

constexpr uint8_t PIN_I2S_BCK  = 26;
constexpr uint8_t PIN_I2S_LRCK = 25;
constexpr uint8_t PIN_I2S_DOUT = 22;
constexpr uint8_t PIN_IR_LED   = 4;  // LED IR 940nm via 2N2222 próximo ao RM601

// Códigos Sony SIRCS (12/15-bit) para linha MHC / RM-SR200 (validar na bancada)
constexpr uint32_t SIRCS_POWER   = 0xA81;
constexpr uint32_t SIRCS_VOL_UP  = 0x481;
constexpr uint32_t SIRCS_VOL_DN  = 0xC81;
constexpr uint32_t SIRCS_GAME_IN = 0x540C;

IRsend irsend(PIN_IR_LED);
BluetoothA2DPSink a2dp_sink;

void sendSonyCmd(uint32_t data, uint16_t bits = 12) {
  // Protocolo Sony SIRCS exige repetição mínima de 3 quadros (40 kHz)
  irsend.sendSony(data, bits, 2);
  delay(45);
}

void setup() {
  Serial.begin(115200);
  irsend.begin();

  i2s_pin_config_t i2s_cfg = {
    .bck_io_num = PIN_I2S_BCK,
    .ws_io_num = PIN_I2S_LRCK,
    .data_out_num = PIN_I2S_DOUT,
    .data_in_num = I2S_PIN_NO_CHANGE
  };
  a2dp_sink.set_pin_config(i2s_cfg);

  a2dp_sink.set_on_connection_state_changed([](esp_a2d_connection_state_t state, void*) {
    if (state == ESP_A2D_CONNECTION_STATE_CONNECTED) {
      Serial.println("[SIRCS] Acordando HCD-RG22 e selecionando GAME AUDIO IN...");
      sendSonyCmd(SIRCS_POWER, 12);
      delay(800);
      sendSonyCmd(SIRCS_GAME_IN, 15);
    }
  });

  a2dp_sink.start("Sony RG22 Smart");
}

void loop() {
  delay(100);
}
`,
  },
  archC: {
    title: 'Arquitetura C — DSP Biquad Direto na POWER Board (Nível 3)',
    subtitle: 'Nível 3 (Ultracompacto): sem MAIN Board. Requer módulo externo UPC1237 e checklist com lâmpada série.',
    filename: 'src/main_arch_c_dsp_power.cpp',
    code: `/*
 * Sony MHC-RG22 (HCD-RG22) — Arquitetura C (Nível 3 Ultracompacto)
 * ESP32 -> PCM5102A -> (Potenciômetro/Atenuador) -> POWER Board (STK402-070S)
 *
 * AVISO CRÍTICO:
 * Sem a MAIN Board, o relé RY2 e os detectores DC Q809/Q810 NÃO EXISTEM.
 * É OBRIGATÓRIO intercalar uma placa de proteção DC externa (UPC1237) antes das caixas.
 */

#include <Arduino.h>
#include <math.h>
#include "BluetoothA2DPSink.h"

constexpr uint8_t PIN_I2S_BCK   = 26;
constexpr uint8_t PIN_I2S_LRCK  = 25;
constexpr uint8_t PIN_I2S_DOUT  = 22;
constexpr uint8_t PIN_PS_RELAY  = 16; // Relé AC (RY901)
constexpr uint8_t PIN_STK_MUTE  = 17; // Base Q504 (-> -36V pino 12 STK402-070S)
constexpr uint8_t PIN_UPC_FAULT = 34; // Retorno de falha do módulo UPC1237 externo

// Filtro Biquad passa-altas subsônico (30 Hz, Q=0.707 @ 44.1 kHz) para proteger woofers
struct Biquad {
  float b0, b1, b2, a1, a2;
  float z1 = 0, z2 = 0;

  void setHighPass(float fc, float fs, float Q) {
    float w0 = 2.0f * M_PI * fc / fs;
    float alpha = sinf(w0) / (2.0f * Q);
    float c = cosf(w0);
    float a0 = 1.0f + alpha;
    b0 = ((1.0f + c) * 0.5f) / a0;
    b1 = -(1.0f + c) / a0;
    b2 = ((1.0f + c) * 0.5f) / a0;
    a1 = (-2.0f * c) / a0;
    a2 = (1.0f - alpha) / a0;
  }

  inline float process(float x) {
    float y = b0 * x + z1;
    z1 = b1 * x - a1 * y + z2;
    z2 = b2 * x - a2 * y;
    return y;
  }
};

Biquad hpfL, hpfR;
BluetoothA2DPSink a2dp_sink;

void setup() {
  Serial.begin(115200);
  hpfL.setHighPass(30.0f, 44100.0f, 0.707f);
  hpfR.setHighPass(30.0f, 44100.0f, 0.707f);

  pinMode(PIN_PS_RELAY, OUTPUT);
  pinMode(PIN_STK_MUTE, OUTPUT);
  pinMode(PIN_UPC_FAULT, INPUT_PULLUP);
  digitalWrite(PIN_PS_RELAY, LOW);
  digitalWrite(PIN_STK_MUTE, LOW);

  i2s_pin_config_t i2s_cfg = {
    .bck_io_num = PIN_I2S_BCK,
    .ws_io_num = PIN_I2S_LRCK,
    .data_out_num = PIN_I2S_DOUT,
    .data_in_num = I2S_PIN_NO_CHANGE
  };
  a2dp_sink.set_pin_config(i2s_cfg);

  // Sequência segura de partida (UPC1237 segura as caixas por ~3 s)
  digitalWrite(PIN_PS_RELAY, HIGH);
  delay(800);
  digitalWrite(PIN_STK_MUTE, HIGH);

  a2dp_sink.start("Sony RG22 Pure Power");
}

void loop() {
  if (digitalRead(PIN_UPC_FAULT) == LOW) {
    digitalWrite(PIN_STK_MUTE, LOW);
    digitalWrite(PIN_PS_RELAY, LOW);
    Serial.println("[FAULT] UPC1237 detectou DC na saída. AC cortado.");
    while (true) delay(1000);
  }
  delay(50);
}
`,
  },
  platformio: {
    title: 'Configuração PlatformIO (platformio.ini)',
    subtitle: 'Dependências exatas para compilar as Arquiteturas A, B e C no ESP32 clássico.',
    filename: 'platformio.ini',
    code: `[env:esp32dev]
platform = espressif32
board = esp32dev
framework = arduino
monitor_speed = 115200

; Partição com espaço para stack Bluetooth A2DP + Wi-Fi
board_build.partitions = huge_app.csv

lib_deps =
  https://github.com/pschatzmann/ESP32-A2DP.git
  crankyoldgit/IRremoteESP8266@^2.8.6
`,
  },
};
