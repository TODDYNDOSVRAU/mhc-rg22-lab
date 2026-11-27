/*
 * Authentic millimetre-scale 3D models of all 14 Sony HCD-RG22 PCBs
 * plus the 4 ESP32 modernization modules, built by real designators.
 */
import * as THREE from 'three';
import type { BoardSpec, PathId } from '../data/rg22Data';
import {
  BoardBuilder,
  LOOK_PHENOLIC,
  LOOK_POWER,
  makeLabelSprite,
  textCanvas,
  type PcbLook,
} from './parts';

export interface BoardPose {
  pos: [number, number, number];
  rot: [number, number, number];
}

export interface BuiltBoardInstance {
  id: string;
  group: THREE.Group;
  label: THREE.Sprite;
  anchors: Map<string, THREE.Object3D>;
  plugs: Map<string, THREE.Object3D>;
  poses: {
    chassis: BoardPose;
    exploded: BoardPose;
    compact: BoardPose;
  };
}

const LOOK_ESP32: PcbLook = {
  top: '#141920',
  bottom: '#141920',
  trace: '#283342',
  silk: '#e8e8e4',
  pad: '#d4ad4a',
  edge: 0x20262e,
  traceW: 0.7,
  thickness: 1.6,
  modern: true,
};

const LOOK_DAC: PcbLook = {
  top: '#482268',
  bottom: '#482268',
  trace: '#673691',
  silk: '#f2f2f0',
  pad: '#d4ad4a',
  edge: 0x3b1b56,
  traceW: 0.6,
  thickness: 1.6,
  modern: true,
};

const LOOK_PSU: PcbLook = {
  top: '#19242c',
  bottom: '#19242c',
  trace: '#2b3e4c',
  silk: '#e8e8e4',
  pad: '#d4ad4a',
  edge: 0x1e2b34,
  traceW: 0.9,
  thickness: 1.6,
  modern: true,
};

const LOOK_UPC: PcbLook = {
  top: '#7a1c22',
  bottom: '#7a1c22',
  trace: '#9c2c33',
  silk: '#f2f2f0',
  pad: '#d4ad4a',
  edge: 0x5c1418,
  traceW: 1.2,
  thickness: 1.6,
  modern: true,
};

function buildSubTrans(): THREE.Group {
  const b = new BoardBuilder(74, 62, LOOK_POWER);
  b.transformer(-14, 4, 'T901', { w: 28, h: 24, d: 24, text: ['T901 STBY', '0.5W 5.6V'], leads: 4 });
  b.relay(18, -8, 'RY901', { w: 20, d: 14, h: 16, text: ['RY901', 'AC 10A'] });
  for (let i = 0; i < 4; i++) {
    b.diode(-14 + i * 7, -20, i === 0 ? 'D902-D905' : '', Math.PI / 2);
  }
  b.to92(20, 12, 'Q901', 0, 'Q901');
  b.resistor(12, 12, { label: 'R901', bands: [1, 0, 2, 10] });
  b.ecap(-26, -20, { d: 8, h: 12, label: 'C901', text: ['470uF', '16V'] });
  b.header('ac_in', -22, 24, 2, { style: 'vh', label: 'CN901 AC' });
  b.header('ac_out', 6, 24, 2, { style: 'vh', label: 'CN902 SW' });
  b.header('q901_ctrl', 26, 22, 2, { style: 'xh', label: 'P.S.RLY' });
  return b.finalize('SUB TRANS', '1-684-302-21', { boardId: 'subtrans' });
}

function buildTrans(): THREE.Group {
  const b = new BoardBuilder(108, 104, LOOK_POWER);
  b.transformer(-14, 2, 'T911', { w: 66, h: 64, d: 58, text: ['SONY T911', '1-437-679-11'], leads: 6 });
  b.fuse(34, -28, 'F919');
  b.fuse(34, -14, 'F920');
  // S901 Voltage selector rotary switch
  const s901 = b.part(36, 16, 0);
  s901.cyl(9, 10, b.m.black, 0, 5, 0);
  s901.box(6, 2, 2, b.m.nylon, 0, 10.5, 0);
  s901.decal(['S901', '127/220V'], 16, 8, 0, 0.2, 12);
  s901.silk(19, 19, 'S901');

  b.powerResistor(34, 34, 'R920 0.33R');
  b.to220(-38, -36, 'IC901', ['TA78057S', 'REG'], 0);
  b.ecap(-36, 36, { d: 10, h: 16, label: 'C911', text: ['220uF', '63V'] });
  b.ecap(-20, 38, { d: 6.3, h: 11, label: 'C912' });
  b.ecap(-8, 38, { d: 8, h: 12, label: 'C913' });

  b.header('ac_in', -34, -44, 2, { style: 'vh', label: 'AC PRI' });
  b.header('cn915', 22, -44, 3, { style: 'vh', label: 'CN915' });
  b.header('aux_out', 38, 44, 4, { style: 'xh', label: 'AUX SEC' });
  return b.finalize('TRANS BOARD', '1-684-301-21', { boardId: 'trans' });
}

function buildPower(): THREE.Group {
  const b = new BoardBuilder(178, 86, LOOK_POWER);
  // Extruded aluminum heatsink on back/top side
  b.heatsink(0, -14, { len: 158, h: 52, base: 7, fins: 18, finDepth: 22, y: 0.5 });

  // Sanyo STK402-070S (4189-SIP15: 46.6 x 25.5 x 8.5 mm, 15 pins @ 2mm pitch)
  const stk = b.part(0, -8, 0);
  stk.box(46.6, 25.5, 8.5, b.m.epoxy, 0, 14, 0);
  stk.decal(['SANYO STK402-070S', 'IMST 40+40W · P12=-36V'], 42, 16, 0, 16, 4.35, { face: 'front', fg: '#f2f2f0' });
  for (const sx of [-20, 20]) {
    stk.cyl(2.2, 2, b.m.zinc, sx, 22, 4.5, [Math.PI / 2, 0, 0], 12);
  }
  const pin12Mat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.7 });
  for (let i = 0; i < 15; i++) {
    const px = -14 + i * 2.0;
    const isP12 = i === 11;
    stk.box(0.55, 6, 0.45, isP12 ? pin12Mat : b.m.tin, px, 1.5, 2.5);
    stk.pad(px, 2.5, 0.85);
  }
  stk.silk(48, 11, 'IC501 STK402-070S');

  // Main symmetrical filter caps C546 (3300uF/35V pair)
  b.ecap(-62, 6, { d: 20, h: 32, mat: b.m.capBlue, label: 'C546A', text: ['3300uF', '35V'], snapIn: true });
  b.ecap(-38, 6, { d: 20, h: 32, mat: b.m.capBlue, label: 'C546B', text: ['3300uF', '35V'], snapIn: true });

  // Coupling & decoupling caps C501, C504, C509
  b.ecap(36, -6, { d: 8, h: 12, mat: b.m.capGreen, label: 'C501' });
  b.ecap(48, -6, { d: 8, h: 12, mat: b.m.capGreen, label: 'C504' });
  b.ecap(60, -6, { d: 8, h: 12, mat: b.m.capGreen, label: 'C509' });

  // Zobel Mylar caps C507/C508 (0.068uF/50V)
  b.film(36, 12, 'C507', { text: '68nF' });
  b.film(48, 12, 'C508', { text: '68nF' });

  // Emitter protection resistors R511 & R561 (1 Ohm / 1 W)
  b.powerResistor(64, 12, 'R511 1R');
  b.powerResistor(64, 24, 'R561 1R');

  // Bridge rectifier & mute/overload transistors (Q501/Q551, Q503/Q504/Q581, D541-543)
  for (let i = 0; i < 4; i++) b.diode(-72 + i * 6, -24, i === 0 ? 'D541-543' : '', Math.PI / 2, true);
  b.to92(-18, 14, 'Q501', 0, 'Q501');
  b.to92(-8, 14, 'Q551', 0, 'Q551');
  b.to92(6, 14, 'Q503', 0, 'Q503');
  b.to92(16, 14, 'Q504', 0, 'Q504');
  b.to92(26, 14, 'Q581', 0, 'Q581');

  // Connectors matching Sony POWER Board
  b.header('cn915', -76, -32, 3, { style: 'vh', label: 'CN915' });
  b.header('cn502', -28, 36, 13, { style: 'b2bmale', label: 'CN502 13P' });
  b.header('cn503', 22, 36, 13, { style: 'b2bmale', label: 'CN503 13P' });
  b.header('spk_out', 74, 34, 3, { style: 'vh', label: 'CN501 SPK' });

  return b.finalize('POWER BOARD', 'A-4729-719-A', { boardId: 'power' });
}

function buildMain(): THREE.Group {
  const b = new BoardBuilder(196, 156, LOOK_PHENOLIC);

  // IC301 ROHM BD3873FS (SMD 24-SSOP-A, pins 13 SC & 14 SI highlighted in Ice)
  b.smd(18, 16, 24, 'IC301 BD3873FS', ['BD3873FS', '3.3V SC/SI'], {
    bodyL: 10,
    bodyW: 5.6,
    pitch: 0.72,
    highlightPins: [13, 14],
  });
  b.solderPoint('bd_sc_si', 18, 22, 2, 2.54);

  // IC303 NJM4565D DIP-8 buffer + IC202 PT8300 + IC201 HA12237F
  b.dip(48, 16, 8, 'IC303', ['NJM4565D'], 0);
  b.smd(-26, 28, 24, 'IC202 PT8300', ['PT8300', 'I/O 16b'], { bodyL: 14, bodyW: 6, pitch: 0.95 });
  b.smd(-26, 4, 24, 'IC201 HA12237F', ['HA12237F', 'TAPE'], { bodyL: 14, bodyW: 6, pitch: 0.95 });

  // AM/FM Tuner RF Shield Box + IC101 LA1845 + IC102 LC72131D + X101
  const tuner = b.part(-66, -42, 0);
  tuner.box(42, 16, 36, b.m.zinc, 0, 8, 0);
  tuner.decal(['AM/FM TUNER', 'IC101 LA1845'], 36, 18, 0, 16.1, 0, { fg: '#18181b' });
  tuner.silk(43, 37, 'TUNER');
  b.dip(-32, -46, 18, 'IC102', ['LC72131D', 'PLL'], 0);
  b.xtal(-32, -32, 'X101 4.5M');

  // 4 Linear Regulators IC801-IC804 (+9V, +12V, +5.6V, +5V)
  const regs: [string, string][] = [
    ['IC801', '+9V'],
    ['IC802', '+12V'],
    ['IC803', '+5.6V'],
    ['IC804', '+5V'],
  ];
  regs.forEach(([nm, v], idx) => {
    b.to220(-8 + idx * 16, -44, nm, [nm, v], 0, { h: 16, w: 12 });
  });

  // Speaker protection relay RY2 + DC detect transistors Q805-Q810 + SYS MUTE Q313/Q314
  b.relay(66, -46, 'RY2 SPK', { w: 24, d: 18, h: 18, text: ['RY2', 'SPK RELAY'] });
  b.to92(42, -30, 'Q809', 0, 'Q809');
  b.to92(52, -30, 'Q810', 0, 'Q810');
  b.to92(62, -30, 'Q805', 0, 'Q805');
  b.to92(72, -30, 'Q807', 0, 'Q807');
  b.to92(32, 34, 'Q313', 0, 'Q313');
  b.to92(42, 34, 'Q314', 0, 'Q314');

  // Audio coupling & regulator electrolytics
  for (const [cx, cz, lbl] of [
    [-6, 14, 'C301'],
    [4, 14, 'C302'],
    [34, -8, 'C311'],
    [68, 12, 'C801'],
    [78, 12, 'C802'],
    [-14, -22, 'C805'],
  ] as [number, number, string][]) {
    b.ecap(cx, cz, { d: 6.3, h: 11, mat: b.m.capBlack, label: lbl });
  }
  b.resistor(66, -20, { label: 'R808', bands: [1, 0, 3, 10] });
  b.jumper(-54, 10, -40, 10);
  b.jumper(-54, 16, -40, 16);

  // Authentic Inter-Board Connectors
  b.header('cn502', -28, -68, 13, { style: 'b2b', label: 'CN502 13P' });
  b.header('cn503', 22, -68, 13, { style: 'b2b', label: 'CN503 13P' });
  b.header('cn601', -12, 68, 30, { style: 'b2b', label: 'CN601 30P' });
  b.header('cn731', -82, 12, 16, { style: 'ffc', ry: Math.PI / 2, label: 'CN731 16P' });
  b.header('cn735', -82, 42, 10, { style: 'xh', ry: Math.PI / 2, label: 'CN735 10P' });
  b.header('game_in', 76, 68, 2, { style: 'rca', label: 'GAME IN' });
  b.header('spk_term', 86, -64, 4, { style: 'terminal', label: 'SPK OUT' });

  return b.finalize('MAIN BOARD', 'HCD-RG22 MAIN', { boardId: 'main' });
}

function buildPanel(): THREE.Group {
  const b = new BoardBuilder(230, 86, LOOK_PHENOLIC);
  // VFD Glass Display Tube
  const vfd = b.part(-18, 4, 0);
  vfd.box(110, 8, 30, b.m.black, 0, 14, 0);
  const vfdTex = textCanvas(['GAME IN  ·  VOL 18', 'T.A.L. HCD-RG22 VFD'], 440, 120, '#061a1d', '#7ee3ea');
  const vfdPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(104, 24),
    new THREE.MeshStandardMaterial({ map: vfdTex, emissiveMap: vfdTex, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.15 })
  );
  vfdPlane.rotation.x = -Math.PI / 2;
  vfdPlane.position.set(0, 18.2, 0);
  vfdPlane.userData.noMerge = true;
  vfd.g.add(vfdPlane);
  // VFD lead pins
  for (let i = 0; i < 24; i++) {
    vfd.box(0.5, 10, 0.4, b.m.tin, -50 + i * 4.3, 5, 15);
  }
  vfd.silk(112, 32, 'VFD DISPLAY');

  // IC601 100-pin QFP Master MCU + IC602 Reset Supervisor + X601
  b.qfp(52, -12, 25, 'IC601', ['LC876662W', '5Z15 MCU'], { body: 18, pitch: 0.65 });
  b.to92(32, -24, 'IC602', 0, 'M51943');
  b.xtal(52, 16, 'X601');
  b.ecap(36, 22, { d: 5, h: 11, label: 'C610' });
  b.ecap(44, 22, { d: 5, h: 11, label: 'C611' });

  // Rotary Volume Encoder + Aluminum Knob
  const enc = b.part(86, 4, 0);
  enc.box(14, 8, 14, b.m.zinc, 0, 4, 0);
  enc.cyl(16, 18, b.m.alu, 0, 17, 0, undefined, 28);
  enc.silk(16, 16, 'VOL ENC');

  b.header('cn601', -12, -36, 30, { style: 'b2bmale', label: 'CN601 30P' });
  b.header('cn662', 64, -36, 13, { style: 'xh', label: 'CN662 13P' });
  return b.finalize('PANEL BOARD', 'A-4729-718-A', { boardId: 'panel' });
}

function buildRem(): THREE.Group {
  const b = new BoardBuilder(36, 28, LOOK_PHENOLIC);
  const ir = b.part(0, 0, 0);
  ir.box(8, 10, 6, b.m.black, 0, 5, 0);
  ir.add(new THREE.SphereGeometry(3.2, 12, 10), b.m.black, 0, 6, 3);
  ir.marker('ir_rx', 8);
  ir.silk(10, 8, 'RM601 40kHz');
  b.ecap(-10, -4, { d: 5, h: 9, label: 'C621' });
  b.header('rem_cn', 10, -8, 3, { style: 'xh', label: 'CN621' });
  return b.finalize('REM', 'RM601 IR', { boardId: 'rem' });
}

function buildKey(): THREE.Group {
  const b = new BoardBuilder(118, 34, LOOK_PHENOLIC);
  for (let i = 0; i < 7; i++) {
    const sw = b.part(-45 + i * 15, 2, 0);
    sw.box(6, 3.5, 6, b.m.zinc, 0, 1.75, 0);
    sw.cyl(1.8, 3, b.m.black, 0, 4.5, 0);
    sw.silk(7, 7, `S62${i + 1}`);
  }
  b.header('cn662', 42, -11, 13, { style: 'xh', label: 'CN662 13P' });
  return b.finalize('KEY BOARD', 'TACT MATRIX', { boardId: 'key' });
}

function buildVideo(): THREE.Group {
  const b = new BoardBuilder(46, 34, LOOK_PHENOLIC);
  b.header('vid_rca', -4, 4, 2, { style: 'rca', label: 'GAME VIDEO' });
  b.header('vid_cn', 14, -10, 3, { style: 'xh', label: 'CN301' });
  return b.finalize('VIDEO OUT', '1-684-298-21', { boardId: 'video' });
}

function buildSensor(): THREE.Group {
  const b = new BoardBuilder(36, 28, LOOK_PHENOLIC);
  const sw = b.part(0, 2, 0);
  sw.box(10, 6, 6, b.m.black, 0, 3, 0);
  sw.box(12, 1, 2, b.m.zinc, 2, 6.5, 0, [0, 0, 0.2]);
  sw.silk(12, 8, 'SW-MECH');
  b.header('sens_cn', 0, -9, 3, { style: 'xh', label: 'CN' });
  return b.finalize('SENSOR', 'CHASSIS SW', { boardId: 'sensor' });
}

function buildCd(): THREE.Group {
  const b = new BoardBuilder(140, 108, LOOK_PHENOLIC);
  b.smd(-26, -12, 32, 'IC731', ['LA9242M', 'RF SERVO'], { bodyL: 16, bodyW: 7, pitch: 0.9 });
  b.qfp(18, -12, 20, 'IC751', ['LC78622NE', 'CD DSP'], { body: 14, pitch: 0.65 });
  b.smd(20, 24, 28, 'IC781', ['MM1469XH', 'DRIVER'], { bodyL: 15, bodyW: 7, pitch: 0.9 });
  b.xtal(-2, -32, '16.93MHz');
  for (let i = 0; i < 4; i++) b.ecap(-52 + i * 10, 24, { d: 6.3, h: 10, label: i === 0 ? 'C731' : '' });
  b.header('cn731', -56, -24, 16, { style: 'ffc', ry: Math.PI / 2, label: 'CN731 16P' });
  b.header('cn735', 56, -24, 10, { style: 'xh', ry: Math.PI / 2, label: 'CN735 10P' });
  b.header('drv_cn', 56, 24, 6, { style: 'xh', ry: Math.PI / 2, label: 'CN702' });
  return b.finalize('CD BOARD', 'KSM-213D DSP', { boardId: 'cd' });
}

function buildDriver(): THREE.Group {
  const b = new BoardBuilder(56, 42, LOOK_PHENOLIC);
  b.sip(-6, 0, 10, 'IC701', ['BA6956AN', 'MOTOR DRV']);
  b.ecap(16, 4, { d: 8, h: 11, label: 'C701' });
  b.header('cn735', -18, -14, 10, { style: 'xh', label: 'CN735' });
  b.header('mtr_cn', 16, -14, 4, { style: 'xh', label: 'CN701' });
  return b.finalize('DRIVER', 'IC701 BA6956', { boardId: 'driver' });
}

function buildSpdl(): THREE.Group {
  const b = new BoardBuilder(30, 30, LOOK_PHENOLIC);
  const m = b.part(0, 0, 0);
  m.cyl(12, 12, b.m.zinc, 0, 6, 0);
  m.cyl(2, 6, b.m.steel, 0, 14, 0);
  b.header('spdl_cn', 0, -10, 4, { style: 'xh', label: 'SPDL' });
  return b.finalize('SPDL', '1-684-307-11', { boardId: 'spdl' });
}

function buildMotor(): THREE.Group {
  const b = new BoardBuilder(34, 28, LOOK_PHENOLIC);
  const m = b.part(-4, 0, 0);
  m.cyl(9, 18, b.m.zinc, 0, 6, 0, [0, 0, Math.PI / 2]);
  b.header('mtr_cn', 10, -8, 4, { style: 'xh', label: 'MTR' });
  return b.finalize('MOTOR', 'TRAY LOAD', { boardId: 'motor' });
}

function buildAddress(): THREE.Group {
  const b = new BoardBuilder(36, 28, LOOK_PHENOLIC);
  const s = b.part(0, 0, 0);
  s.box(8, 6, 5, b.m.black, 0, 3, 0);
  s.silk(9, 6, 'IC711');
  b.header('addr_cn', 0, -9, 4, { style: 'xh', label: 'ADDR' });
  return b.finalize('ADDRESS', 'IC711 POS', { boardId: 'address' });
}

// ---------- MODERNIZATION MODULES ----------
function buildEsp32(): THREE.Group {
  // Real ESP32 DevKit V1 dimensions: 52 x 28 mm
  const b = new BoardBuilder(52, 28, LOOK_ESP32);
  // ESP32-WROOM-32 RF shield (18 x 16 mm) + PCB meander antenna
  const sh = b.part(-8, 0, 0);
  sh.box(18, 3.2, 16, b.m.alu, 0, 1.6, 0);
  sh.decal(['ESP32-WROOM-32', '240MHz Wi-Fi/BT'], 16, 12, 0, 3.3, 0, { fg: '#18181b' });
  // Gold meander antenna on left end
  for (let i = 0; i < 4; i++) sh.box(1.1, 0.15, 11, b.m.gold, -12 - i * 2.2, 0.1, 0);

  // Micro-USB shell + CP2102 + AMS1117 + Tactile EN/BOOT + glowing Ice LED
  const usb = b.part(22, 0, 0);
  usb.box(6, 3, 7.6, b.m.zinc, 0, 1.5, 0);
  b.smd(12, 0, 16, 'CP2102', ['CP2102'], { bodyL: 5, bodyW: 5, pitch: 0.55, h: 0.9 });
  b.part(18, 6, 0).add(new THREE.BoxGeometry(1.5, 1, 1.5), b.m.led, 0, 0.5, 0);

  // Dual 15-pin 2.54mm GPIO headers + logical anchors
  b.header('i2s_out', 2, -11.5, 4, { style: 'dupont', label: 'I2S 26/25/22' });
  b.header('ps_relay', -14, -11.5, 2, { style: 'dupont', label: 'G16' });
  b.header('bd_ctrl', 2, 11.5, 6, { style: 'dupont', label: 'SC/SI/REL' });
  b.header('pwr_5v', -14, 11.5, 2, { style: 'dupont', label: '5V/G' });
  b.solderPoint('ir_tx', 14, 11.5, 1);

  return b.finalize('ESP32 DEVKIT V1', '3.3V · BT A2DP', { boardId: 'esp32' });
}

function buildDac(): THREE.Group {
  // GY-PCM5102: 32 x 17 mm signature purple PCB
  const b = new BoardBuilder(32, 17, LOOK_DAC);
  b.smd(-1, 0, 20, 'PCM5102A', ['PCM5102A'], { bodyL: 6.5, bodyW: 4.4, pitch: 0.65, h: 1.2 });
  // 3.5mm stereo audio jack
  const jk = b.part(11, 0, 0);
  jk.box(10, 5, 8, b.m.black, 0, 2.5, 0);
  jk.cyl(3, 2, b.m.gold, 5, 2.5, 0, [0, 0, Math.PI / 2], 14);
  jk.marker('audio_out', 3);

  b.header('i2s_in', -12, 0, 4, { style: 'dupont', ry: Math.PI / 2, label: 'I2S' });
  return b.finalize('DAC PCM5102A', '32b/384kHz 112dB', { boardId: 'dac' });
}

function buildPsu5v(): THREE.Group {
  // Hi-Link HLK-5M05 (38 x 23 x 18 mm) + LC filter carrier PCB (54 x 34 mm)
  const b = new BoardBuilder(54, 34, LOOK_PSU);
  const brick = b.part(-7, 0, 0);
  brick.box(38, 18, 23, b.m.black, 0, 9, 0);
  brick.decal(['HLK-5M05', '5V / 1A ISO'], 32, 16, 0, 18.1, 0, { fg: '#e8e8e4' });
  brick.silk(39, 24, 'HLK-5M05');
  b.ecap(18, 6, { d: 8, h: 11, mat: b.m.capGreen, label: 'C_LC' });
  b.fuse(-18, -12, 'F1');
  b.header('dc_5v_out', 18, -9, 2, { style: 'terminal', label: '5V OUT' });
  return b.finalize('FONTE 5V / 1A', 'ISOLADA + LC', { boardId: 'psu5v' });
}

function buildUpc1237(): THREE.Group {
  const b = new BoardBuilder(64, 42, LOOK_UPC);
  b.relay(12, 0, 'RLY 10A', { w: 20, d: 15, h: 16, mat: b.m.relayBlue, text: ['10A', 'ANTI-POP'] });
  b.sip(-16, 2, 8, 'IC1', ['uPC1237HA', 'DC PROT']);
  b.ecap(-16, -12, { d: 8, h: 11, label: 'C_DLY' });
  b.header('spk_in', -25, 0, 3, { style: 'terminal', ry: Math.PI / 2, label: 'AMP IN' });
  b.header('spk_out', 26, 0, 3, { style: 'terminal', ry: Math.PI / 2, label: 'SPK OUT' });
  return b.finalize('UPC1237 PROT', 'DC + ANTI-POP', { boardId: 'upc1237' });
}

// Physical layout inside HCD-RG22 (280 x 325 x 412 mm, Y=0 at bottom chassis pan)
const POSES: Record<string, { chassis: BoardPose; exploded: BoardPose; compact: BoardPose }> = {
  main: {
    chassis: { pos: [34, 18, 12], rot: [0, 0, 0] },
    exploded: { pos: [45, 0, 15], rot: [0, 0, 0] },
    compact: { pos: [28, 14, 10], rot: [0, 0, 0] },
  },
  power: {
    chassis: { pos: [34, 62, -108], rot: [Math.PI / 2, 0, 0] },
    exploded: { pos: [45, 70, -155], rot: [Math.PI / 2, 0, 0] },
    compact: { pos: [28, 56, -86], rot: [Math.PI / 2, 0, 0] },
  },
  trans: {
    chassis: { pos: [-78, 18, -32], rot: [0, 0, 0] },
    exploded: { pos: [-115, 10, -45], rot: [0, 0, 0] },
    compact: { pos: [-76, 14, -22], rot: [0, 0, 0] },
  },
  subtrans: {
    chassis: { pos: [-84, 18, -118], rot: [0, 0, 0] },
    exploded: { pos: [-120, 15, -165], rot: [0, 0, 0] },
    compact: { pos: [-80, 14, -92], rot: [0, 0, 0] },
  },
  panel: {
    chassis: { pos: [0, 62, 158], rot: [Math.PI / 2, 0, 0] },
    exploded: { pos: [0, 70, 215], rot: [Math.PI / 2, 0, 0] },
    compact: { pos: [0, 56, 126], rot: [Math.PI / 2, 0, 0] },
  },
  rem: {
    chassis: { pos: [-86, 94, 150], rot: [Math.PI / 2, 0, 0] },
    exploded: { pos: [-115, 115, 205], rot: [Math.PI / 2, 0, 0] },
    compact: { pos: [-82, 82, 122], rot: [Math.PI / 2, 0, 0] },
  },
  key: {
    chassis: { pos: [36, 38, 150], rot: [Math.PI / 2, 0, 0] },
    exploded: { pos: [50, 32, 205], rot: [Math.PI / 2, 0, 0] },
    compact: { pos: [34, 34, 122], rot: [Math.PI / 2, 0, 0] },
  },
  video: {
    chassis: { pos: [110, 28, -115], rot: [0, 0, 0] },
    exploded: { pos: [165, 35, -145], rot: [0, 0, 0] },
    compact: { pos: [110, 28, -115], rot: [0, 0, 0] },
  },
  sensor: {
    chassis: { pos: [-26, 48, 86], rot: [0, 0, 0] },
    exploded: { pos: [-35, 65, 110], rot: [0, 0, 0] },
    compact: { pos: [-26, 48, 86], rot: [0, 0, 0] },
  },
  cd: {
    chassis: { pos: [12, 198, 22], rot: [0, 0, 0] },
    exploded: { pos: [15, 260, 25], rot: [0, 0, 0] },
    compact: { pos: [12, 198, 22], rot: [0, 0, 0] },
  },
  driver: {
    chassis: { pos: [-82, 198, 66], rot: [0, 0, 0] },
    exploded: { pos: [-115, 260, 88], rot: [0, 0, 0] },
    compact: { pos: [-82, 198, 66], rot: [0, 0, 0] },
  },
  spdl: {
    chassis: { pos: [12, 226, 18], rot: [0, 0, 0] },
    exploded: { pos: [15, 305, 18], rot: [0, 0, 0] },
    compact: { pos: [12, 226, 18], rot: [0, 0, 0] },
  },
  motor: {
    chassis: { pos: [-64, 226, 102], rot: [0, 0, 0] },
    exploded: { pos: [-95, 305, 130], rot: [0, 0, 0] },
    compact: { pos: [-64, 226, 102], rot: [0, 0, 0] },
  },
  address: {
    chassis: { pos: [84, 226, 62], rot: [0, 0, 0] },
    exploded: { pos: [120, 305, 80], rot: [0, 0, 0] },
    compact: { pos: [84, 226, 62], rot: [0, 0, 0] },
  },
  esp32: {
    chassis: { pos: [18, 68, 92], rot: [0, 0, 0] },
    exploded: { pos: [24, 118, 122], rot: [0, 0, 0] },
    compact: { pos: [20, 52, 74], rot: [0, 0, 0] },
  },
  dac: {
    chassis: { pos: [74, 68, 72], rot: [0, 0, 0] },
    exploded: { pos: [98, 118, 96], rot: [0, 0, 0] },
    compact: { pos: [74, 52, 58], rot: [0, 0, 0] },
  },
  psu5v: {
    chassis: { pos: [-52, 68, 92], rot: [0, 0, 0] },
    exploded: { pos: [-78, 118, 122], rot: [0, 0, 0] },
    compact: { pos: [-46, 52, 74], rot: [0, 0, 0] },
  },
  upc1237: {
    chassis: { pos: [48, 22, 6], rot: [0, 0, 0] },
    exploded: { pos: [58, 35, 12], rot: [0, 0, 0] },
    compact: { pos: [36, 18, 4], rot: [0, 0, 0] },
  },
};

const BUILDERS: Record<string, () => THREE.Group> = {
  subtrans: buildSubTrans,
  trans: buildTrans,
  power: buildPower,
  main: buildMain,
  panel: buildPanel,
  rem: buildRem,
  key: buildKey,
  video: buildVideo,
  sensor: buildSensor,
  cd: buildCd,
  driver: buildDriver,
  spdl: buildSpdl,
  motor: buildMotor,
  address: buildAddress,
  esp32: buildEsp32,
  dac: buildDac,
  psu5v: buildPsu5v,
  upc1237: buildUpc1237,
};

export function createAllBoards(specs: BoardSpec[], dark: boolean): Map<string, BuiltBoardInstance> {
  const map = new Map<string, BuiltBoardInstance>();
  for (const spec of specs) {
    const fn = BUILDERS[spec.id];
    if (!fn) continue;
    const group = fn();
    const anchors = new Map<string, THREE.Object3D>();
    const plugs = new Map<string, THREE.Object3D>();

    group.traverse((o) => {
      if (o.userData?.anchor) anchors.set(o.userData.anchor as string, o);
      if (o.userData?.plugFor) plugs.set(o.userData.plugFor as string, o);
    });

    const label = makeLabelSprite(spec.name, spec.sonyCode, dark);
    label.position.set(0, spec.id === 'trans' ? 88 : spec.id === 'power' ? 68 : 44, 0);
    group.add(label);

    const poses = POSES[spec.id];
    group.position.set(...poses.chassis.pos);
    group.rotation.set(...poses.chassis.rot);

    map.set(spec.id, { id: spec.id, group, label, anchors, plugs, poses });
  }
  return map;
}

export function isBoardVisibleInPath(spec: BoardSpec, path: PathId): boolean {
  const role = spec.roles[path];
  return role === 'keep' || role === 'add';
}
