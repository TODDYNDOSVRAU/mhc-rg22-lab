/*
 * Authentic millimetre-scale 3D models of all 14 Sony HCD-RG22 PCBs
 * plus the 4 ESP32 modernization modules.
 * Focused strictly on real, recognizable major components (heatsink, STK402-070S,
 * bridge rectifier D5SBA20, C546 filter cans, Zobel coils, T911/T901, RY901/RY2,
 * Tuner RF box, TO-220 regulators, BD3873FS, VFD, ESP32, PCM5102A, HLK-5M05, UPC1237)
 * and exact pin-count connectors, plus live reactive 3D hardware upgrades!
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

export interface Upgrade3DRefs {
  fanGroup?: THREE.Group;
  fanRotor?: THREE.Group;
  recapGroup?: THREE.Group;
  stockCapsGroup?: THREE.Group;
  opampUpgradeGroup?: THREE.Group;
  starGroundGroup?: THREE.Group;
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
  b.transformer(-14, 2, 'T901', { w: 28, h: 24, d: 24, text: ['T901 STBY', '0.5W 5.6V'], leads: 4 });
  b.relay(18, -8, 'RY901', { w: 22, d: 15, h: 17, text: ['RY901', 'AC 10A'] });
  b.ecap(-24, -18, { d: 9, h: 13, label: 'C901', text: ['470uF', '16V'] });
  b.header('ac_in', -22, 24, 2, { style: 'vh', label: 'AC IN' });
  b.header('ac_out', 6, 24, 2, { style: 'vh', label: 'AC SW' });
  b.header('q901_ctrl', 26, 22, 2, { style: 'xh', label: 'Q901 RLY' });
  return b.finalize('SUB TRANS', '1-684-302-21', { boardId: 'subtrans' });
}

function buildTrans(): THREE.Group {
  const b = new BoardBuilder(108, 104, LOOK_POWER);
  b.transformer(-14, 2, 'T911', { w: 68, h: 66, d: 58, text: ['SONY T911', '1-437-679-11'], leads: 6 });
  b.fuse(34, -28, 'F919');
  b.fuse(34, -14, 'F920');

  // Rotary AC Voltage Selector S901
  const s901 = b.part(36, 16, 0);
  s901.cyl(9.5, 10, b.m.black, 0, 5, 0);
  s901.box(7, 2, 2.2, b.m.nylon, 0, 10.6, 0);
  s901.decal(['S901', '127/220V'], 16, 8, 0, 0.2, 12);
  s901.silk(19, 19, 'S901');

  b.to220(-38, -36, 'IC901', ['TA78057S', 'REG'], 0);
  b.ecap(-36, 36, { d: 10, h: 16, label: 'C911', text: ['220uF', '63V'] });

  b.header('ac_in', -34, -44, 2, { style: 'vh', label: 'AC PRI' });
  b.header('cn915', 22, -44, 3, { style: 'vh', label: 'CN915 3P' });
  b.solderPoint('star_ct', 14, -36, 1);
  return b.finalize('TRANS BOARD', '1-684-301-21', { boardId: 'trans' });
}

function buildPower(upgrades: Upgrade3DRefs): THREE.Group {
  const b = new BoardBuilder(178, 86, LOOK_POWER);

  // Heavy Extruded Aluminum Heatsink (bolted along rear thermal edge)
  b.heatsink(0, -14, { len: 160, h: 54, base: 7, fins: 18, finDepth: 24, y: 0.5 });

  // Sanyo STK402-070S (4189-SIP15: 46.6 x 25.5 x 8.5 mm, 15 pins @ 2mm pitch)
  const stk = b.part(4, -7.5, 0);
  stk.box(46.6, 25.5, 8.5, b.m.epoxy, 0, 14.5, 0);
  stk.decal(['SANYO STK402-070S', 'IMST 40+40W · P12=-36V'], 43, 16, 0, 16, 4.35, { face: 'front', fg: '#f2f2f0' });
  for (const sx of [-20, 20]) {
    stk.cyl(2.2, 2.2, b.m.zinc, sx, 22, 4.6, [Math.PI / 2, 0, 0], 14);
  }
  const pin12Mat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.75 });
  for (let i = 0; i < 15; i++) {
    const px = -14 + i * 2.0;
    stk.box(0.55, 6.2, 0.45, i === 11 ? pin12Mat : b.m.tin, px, 1.5, 2.5);
    stk.pad(px, 2.5, 0.85);
  }
  stk.silk(48, 11, 'IC501 STK402-070S');

  // Authentic Flat 4-Pin Bridge Rectifier D5SBA20 (upright black SIP package)
  const bridge = b.part(-70, -14, 0);
  bridge.box(22, 16, 4.6, b.m.epoxy, 0, 11, 0);
  bridge.decal(['D5SBA20', '+  ~  ~  -'], 20, 12, 0, 11, 2.38, { face: 'front', fg: '#e8e8e4' });
  for (let i = 0; i < 4; i++) {
    bridge.box(0.9, 4, 0.6, b.m.tin, -7.5 + i * 5, 1.5, 0);
    bridge.pad(-7.5 + i * 5, 0, 1.1);
  }
  bridge.silk(23, 6, 'D541 BRIDGE');

  // Large White Rectangular Cement Emitter Resistors R511 & R561 (1 Ohm / 1 W)
  const cem = b.part(60, 14, 0);
  for (const [rz, lbl] of [[-5, 'R511 1R'], [6, 'R561 1R']] as [number, string][]) {
    cem.box(18, 7.5, 6.5, b.m.ceramic, 0, 5, rz);
    cem.decal([lbl], 16, 5, 0, 8.8, rz, { fg: '#1a1a1a' });
  }
  cem.silk(20, 18, 'R511 / R561');

  // Twin Copper Air-Core Zobel Inductors (3 uH) + Mylar Caps C507/C508
  for (const [lx, lbl] of [[42, 'L501'], [52, 'L551']] as [number, string][]) {
    const coil = b.part(lx, -4, 0);
    for (let t = 0; t < 5; t++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.55, 8, 18), b.m.copper);
      ring.position.set(0, 4 + t * 1.4, 0);
      ring.rotation.x = Math.PI / 2;
      coil.g.add(ring);
    }
    coil.silk(8, 8, lbl, true);
  }
  b.film(36, 14, 'C507', { text: '68nF' });
  b.film(46, 14, 'C508', { text: '68nF' });

  // Exact Connectors on POWER Board
  b.header('cn915', -76, -32, 3, { style: 'vh', label: 'CN915 3P' });
  b.header('cn502', -28, 36, 13, { style: 'b2bmale', label: 'CN502 13P' });
  b.header('cn503', 24, 36, 13, { style: 'b2bmale', label: 'CN503 13P' });
  b.header('spk_out', 74, 34, 3, { style: 'vh', label: 'CN501 SPK' });
  b.solderPoint('star_gnd', -48, 22, 1);

  const root = b.finalize('POWER BOARD', 'A-4729-719-A', { boardId: 'power' });

  // --- Dynamic Upgrade Group 1: Stock C546 (3300uF/35V) vs Upgraded Recap (6800uF/50V Nichicon + WIMA MKP) ---
  const stockCaps = new THREE.Group();
  stockCaps.userData = { boardId: 'power' };
  const recapCaps = new THREE.Group();
  recapCaps.userData = { boardId: 'power' };

  const makeCan = (x: number, z: number, r: number, h: number, col: number, lines: string[]) => {
    const g = new THREE.Group();
    g.position.set(x, 0.8, z);
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, h, 28),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.2 })
    );
    body.position.y = h / 2;
    body.castShadow = true;
    g.add(body);
    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.88, r * 0.88, 0.4, 28),
      new THREE.MeshStandardMaterial({ color: 0xd8dde3, roughness: 0.22, metalness: 0.88 })
    );
    top.position.y = h + 0.1;
    g.add(top);
    const decal = new THREE.Mesh(
      new THREE.PlaneGeometry(r * 1.4, Math.min(h * 0.55, 18)),
      new THREE.MeshStandardMaterial({ map: textCanvas(lines, 160, 90, null, '#f2f2f0'), transparent: true })
    );
    decal.position.set(0, h * 0.55, r + 0.15);
    g.add(decal);
    return g;
  };

  stockCaps.add(makeCan(-60, 8, 10, 30, 0x1a3052, ['3300uF', '35V']));
  stockCaps.add(makeCan(-36, 8, 10, 30, 0x1a3052, ['3300uF', '35V']));

  recapCaps.add(makeCan(-60, 8, 12, 36, 0x143d66, ['NICHICON', '6800uF 50V']));
  recapCaps.add(makeCan(-34, 8, 12, 36, 0x143d66, ['NICHICON', '6800uF 50V']));
  // Twin Red WIMA MKP 100nF bypass film blocks
  const wimaMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35 });
  for (const wx of [-60, -34]) {
    const wima = new THREE.Mesh(new THREE.BoxGeometry(10, 9, 4.5), wimaMat);
    wima.position.set(wx, 5.5, 22);
    wima.castShadow = true;
    recapCaps.add(wima);
  }
  recapCaps.visible = false;
  root.add(stockCaps, recapCaps);
  upgrades.stockCapsGroup = stockCaps;
  upgrades.recapGroup = recapCaps;

  // --- Dynamic Upgrade Group 2: 12V 60mm PWM Axial Cooling Fan behind Heatsink ---
  const fanGroup = new THREE.Group();
  fanGroup.position.set(4, 29, -46);
  fanGroup.userData = { boardId: 'power' };
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.5 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(60, 60, 14), frameMat);
  // Hollow circular shroud look using torus + corner pillars
  frame.visible = false;
  const shroud = new THREE.Mesh(new THREE.TorusGeometry(27, 4.5, 10, 32), frameMat);
  fanGroup.add(shroud);
  for (const [fx, fy] of [[-24, -24], [24, -24], [-24, 24], [24, 24]]) {
    const corner = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 12), frameMat);
    corner.position.set(fx, fy, 0);
    fanGroup.add(corner);
  }
  const rotor = new THREE.Group();
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 10, 20), new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.4 }));
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x7ee3ea, roughness: 0.35, metalness: 0.25 });
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI * 2) / 7;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(16, 6.5, 1.5), bladeMat);
    blade.position.set(Math.cos(a) * 15, Math.sin(a) * 15, 0);
    blade.rotation.z = a;
    blade.rotation.x = 0.45;
    rotor.add(blade);
  }
  fanGroup.add(rotor);
  fanGroup.visible = false;
  root.add(fanGroup);
  upgrades.fanGroup = fanGroup;
  upgrades.fanRotor = rotor;

  return root;
}

function buildMain(upgrades: Upgrade3DRefs): THREE.Group {
  const b = new BoardBuilder(196, 156, LOOK_PHENOLIC);

  // IC301 ROHM BD3873FS (24-SSOP-A with Pins 13 SC & 14 SI highlighted in Ice)
  b.smd(16, 16, 24, 'IC301 BD3873FS', ['BD3873FS', 'P13 SC / P14 SI'], {
    bodyL: 11,
    bodyW: 6,
    pitch: 0.78,
    highlightPins: [13, 14],
  });
  b.solderPoint('bd_sc_si', 16, 23, 2, 2.54);

  // IC303 NJM4565D DIP-8 buffer + IC202 PT8300 + IC201 HA12237F
  b.dip(48, 16, 8, 'IC303', ['NJM4565D'], 0);
  b.smd(-26, 28, 24, 'IC202 PT8300', ['PT8300', '16-BIT I/O'], { bodyL: 15, bodyW: 6.4, pitch: 0.98 });
  b.smd(-26, 2, 24, 'IC201 HA12237F', ['HA12237F', 'TAPE PRE'], { bodyL: 15, bodyW: 6.4, pitch: 0.98 });

  // AM/FM Tuner Brushed Steel RF Shield Box + IC102 PLL
  const tuner = b.part(-66, -42, 0);
  tuner.box(44, 17, 38, b.m.zinc, 0, 8.5, 0);
  tuner.decal(['AM/FM TUNER', 'IC101 LA1845'], 38, 18, 0, 17.2, 0, { fg: '#18181b' });
  tuner.silk(45, 39, 'TUNER');
  b.dip(-30, -46, 18, 'IC102', ['LC72131D', 'PLL'], 0);

  // 4 Linear Regulators IC801–IC804 (+9V, +12V, +5.6V, +5V)
  const regs: [string, string][] = [
    ['IC801', '+9V'],
    ['IC802', '+12V'],
    ['IC803', '+5.6V'],
    ['IC804', '+5V'],
  ];
  regs.forEach(([nm, v], idx) => {
    b.to220(-6 + idx * 16, -44, nm, [nm, v], 0, { h: 17, w: 12 });
  });

  // Speaker Protection Relay RY2 + Rear Speaker Terminal Block
  b.relay(68, -46, 'RY2 SPK', { w: 25, d: 18, h: 19, text: ['RY2', 'SPK RELAY'] });
  b.header('spk_term', 86, -64, 4, { style: 'terminal', label: 'SPK OUT' });

  // Major Regulator Filter Caps only (no small resistor clutter)
  b.ecap(68, 12, { d: 8, h: 13, mat: b.m.capBlack, label: 'C801' });
  b.ecap(80, 12, { d: 8, h: 13, mat: b.m.capBlack, label: 'C802' });

  // Exact Inter-Board Connectors
  b.header('cn502', -28, -68, 13, { style: 'b2b', label: 'CN502 13P' });
  b.header('cn503', 24, -68, 13, { style: 'b2b', label: 'CN503 13P' });
  b.header('cn601', -12, 68, 30, { style: 'b2b', label: 'CN601 30P' });
  b.header('cn731', -82, 12, 16, { style: 'ffc', ry: Math.PI / 2, label: 'CN731 16P' });
  b.header('cn735', -82, 42, 10, { style: 'xh', ry: Math.PI / 2, label: 'CN735 10P' });
  b.header('game_in', 76, 68, 2, { style: 'rca', label: 'GAME IN' });
  b.header('ctrl_tap', 44, -22, 4, { style: 'dupont', label: 'MUTE/RY2/PROT' });
  b.solderPoint('star_agnd', 2, -26, 1);

  const root = b.finalize('MAIN BOARD', 'HCD-RG22 MAIN', { boardId: 'main' });

  // --- Dynamic Upgrade Group 3: OPA2134PA in Gold Machined DIP-8 Socket ---
  const opampUp = new THREE.Group();
  opampUp.position.set(48, 0.9, 16);
  opampUp.userData = { boardId: 'main' };
  const sock = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 4.5, 8),
    new THREE.MeshStandardMaterial({ color: 0xd4ad4a, roughness: 0.25, metalness: 0.92 })
  );
  sock.position.y = 2.25;
  opampUp.add(sock);
  const chip = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 3.6, 6.6),
    new THREE.MeshStandardMaterial({ color: 0x16171a, roughness: 0.35 })
  );
  chip.position.y = 6.2;
  opampUp.add(chip);
  const lbl = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 5.4),
    new THREE.MeshStandardMaterial({ map: textCanvas(['OPA2134PA', 'TI Hi-Fi'], 160, 80, null, '#7ee3ea'), transparent: true })
  );
  lbl.rotation.x = -Math.PI / 2;
  lbl.position.y = 8.1;
  opampUp.add(lbl);
  opampUp.visible = false;
  root.add(opampUp);
  upgrades.opampUpgradeGroup = opampUp;

  return root;
}

function buildPanel(): THREE.Group {
  const b = new BoardBuilder(230, 86, LOOK_PHENOLIC);
  const vfd = b.part(-18, 4, 0);
  vfd.box(112, 8, 30, b.m.black, 0, 14, 0);
  const vfdTex = textCanvas(['GAME IN  ·  VOL 18', 'SONY MHC-RG22 VFD'], 440, 120, '#061a1d', '#7ee3ea');
  const vfdPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(106, 24),
    new THREE.MeshStandardMaterial({ map: vfdTex, emissiveMap: vfdTex, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.15 })
  );
  vfdPlane.rotation.x = -Math.PI / 2;
  vfdPlane.position.set(0, 18.2, 0);
  vfdPlane.userData.noMerge = true;
  vfd.g.add(vfdPlane);
  vfd.silk(114, 32, 'VFD DISPLAY');

  b.qfp(52, -12, 25, 'IC601', ['LC876662W', '5Z15 MCU'], { body: 18, pitch: 0.65 });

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
  return b.finalize('REM', 'RM601 IR', { boardId: 'rem' });
}

function buildKey(): THREE.Group {
  const b = new BoardBuilder(118, 34, LOOK_PHENOLIC);
  for (let i = 0; i < 7; i++) {
    const sw = b.part(-45 + i * 15, 2, 0);
    sw.box(6, 3.5, 6, b.m.zinc, 0, 1.75, 0);
    sw.cyl(1.8, 3, b.m.black, 0, 4.5, 0);
  }
  b.header('cn662', 42, -11, 13, { style: 'xh', label: 'CN662 13P' });
  return b.finalize('KEY BOARD', 'TACT MATRIX', { boardId: 'key' });
}

function buildVideo(): THREE.Group {
  const b = new BoardBuilder(46, 34, LOOK_PHENOLIC);
  b.header('vid_rca', -4, 4, 2, { style: 'rca', label: 'GAME VIDEO' });
  return b.finalize('VIDEO OUT', '1-684-298-21', { boardId: 'video' });
}

function buildSensor(): THREE.Group {
  const b = new BoardBuilder(36, 28, LOOK_PHENOLIC);
  const sw = b.part(0, 2, 0);
  sw.box(10, 6, 6, b.m.black, 0, 3, 0);
  return b.finalize('SENSOR', 'CHASSIS SW', { boardId: 'sensor' });
}

function buildCd(): THREE.Group {
  const b = new BoardBuilder(140, 108, LOOK_PHENOLIC);
  b.smd(-26, -12, 32, 'IC731', ['LA9242M', 'RF SERVO'], { bodyL: 16, bodyW: 7, pitch: 0.9 });
  b.qfp(18, -12, 20, 'IC751', ['LC78622NE', 'CD DSP'], { body: 14, pitch: 0.65 });
  b.smd(20, 24, 28, 'IC781', ['MM1469XH', 'DRIVER'], { bodyL: 15, bodyW: 7, pitch: 0.9 });
  b.header('cn731', -56, -24, 16, { style: 'ffc', ry: Math.PI / 2, label: 'CN731 16P' });
  return b.finalize('CD BOARD', 'KSM-213D DSP', { boardId: 'cd' });
}

function buildDriver(): THREE.Group {
  const b = new BoardBuilder(56, 42, LOOK_PHENOLIC);
  b.sip(-6, 0, 10, 'IC701', ['BA6956AN', 'MOTOR DRV']);
  b.header('cn735', -18, -14, 10, { style: 'xh', label: 'CN735 10P' });
  return b.finalize('DRIVER', 'IC701 BA6956', { boardId: 'driver' });
}

function buildSpdl(): THREE.Group {
  const b = new BoardBuilder(30, 30, LOOK_PHENOLIC);
  const m = b.part(0, 0, 0);
  m.cyl(12, 12, b.m.zinc, 0, 6, 0);
  m.cyl(2, 6, b.m.steel, 0, 14, 0);
  return b.finalize('SPDL', '1-684-307-11', { boardId: 'spdl' });
}

function buildMotor(): THREE.Group {
  const b = new BoardBuilder(34, 28, LOOK_PHENOLIC);
  const m = b.part(-4, 0, 0);
  m.cyl(9, 18, b.m.zinc, 0, 6, 0, [0, 0, Math.PI / 2]);
  return b.finalize('MOTOR', 'TRAY LOAD', { boardId: 'motor' });
}

function buildAddress(): THREE.Group {
  const b = new BoardBuilder(36, 28, LOOK_PHENOLIC);
  b.part(0, 0, 0).box(8, 6, 5, b.m.black, 0, 3, 0);
  return b.finalize('ADDRESS', 'IC711 POS', { boardId: 'address' });
}

// ---------- MODERNIZATION MODULES ----------
function buildEsp32(): THREE.Group {
  const b = new BoardBuilder(52, 28, LOOK_ESP32);
  const sh = b.part(-8, 0, 0);
  sh.box(18, 3.2, 16, b.m.alu, 0, 1.6, 0);
  sh.decal(['ESP32-WROOM-32', '240MHz Wi-Fi/BT'], 16, 12, 0, 3.3, 0, { fg: '#18181b' });
  for (let i = 0; i < 4; i++) sh.box(1.1, 0.15, 11, b.m.gold, -12 - i * 2.2, 0.1, 0);

  const usb = b.part(22, 0, 0);
  usb.box(6, 3, 7.6, b.m.zinc, 0, 1.5, 0);
  b.part(18, 6, 0).add(new THREE.BoxGeometry(1.6, 1.1, 1.6), b.m.led, 0, 0.55, 0);

  // Exact GPIO Pin Headers
  b.header('i2s_out', 4, -11.5, 4, { style: 'dupont', label: 'I2S 26/25/22' });
  b.header('ps_relay', -14, -11.5, 2, { style: 'dupont', label: 'G16' });
  b.header('bd_scsi', -2, 11.5, 2, { style: 'dupont', label: 'G18/19' });
  b.header('relays_out', 12, 11.5, 4, { style: 'dupont', label: 'G17/21/34' });
  b.header('pwr_5v', -16, 11.5, 2, { style: 'dupont', label: '5V/G' });
  b.solderPoint('ir_tx', 20, 11.5, 1);

  return b.finalize('ESP32 DEVKIT V1', '3.3V · BT A2DP', { boardId: 'esp32' });
}

function buildDac(): THREE.Group {
  const b = new BoardBuilder(32, 17, LOOK_DAC);
  b.smd(-1, 0, 20, 'PCM5102A', ['PCM5102A'], { bodyL: 6.5, bodyW: 4.4, pitch: 0.65, h: 1.2 });
  const jk = b.part(11, 0, 0);
  jk.box(10, 5, 8, b.m.black, 0, 2.5, 0);
  jk.cyl(3, 2, b.m.gold, 5, 2.5, 0, [0, 0, Math.PI / 2], 14);
  jk.marker('audio_out', 3);
  b.header('i2s_in', -12, 0, 4, { style: 'dupont', ry: Math.PI / 2, label: 'I2S 4P' });
  return b.finalize('DAC PCM5102A', '32b/384kHz 112dB', { boardId: 'dac' });
}

function buildPsu5v(): THREE.Group {
  const b = new BoardBuilder(54, 34, LOOK_PSU);
  const brick = b.part(-7, 0, 0);
  brick.box(38, 18, 23, b.m.black, 0, 9, 0);
  brick.decal(['HLK-5M05', '5V / 1A ISO'], 32, 16, 0, 18.1, 0, { fg: '#e8e8e4' });
  brick.silk(39, 24, 'HLK-5M05');
  b.ecap(18, 6, { d: 8, h: 11, mat: b.m.capGreen, label: 'C_LC' });
  b.header('dc_5v_out', 18, -9, 2, { style: 'terminal', label: '5V OUT' });
  b.solderPoint('star_5v', 18, 12, 1);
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

export function createAllBoards(
  specs: BoardSpec[],
  dark: boolean
): { boards: Map<string, BuiltBoardInstance>; upgrades: Upgrade3DRefs } {
  const boards = new Map<string, BuiltBoardInstance>();
  const upgrades: Upgrade3DRefs = {};

  const builders: Record<string, () => THREE.Group> = {
    subtrans: buildSubTrans,
    trans: buildTrans,
    power: () => buildPower(upgrades),
    main: () => buildMain(upgrades),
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

  for (const spec of specs) {
    const fn = builders[spec.id];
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

    boards.set(spec.id, { id: spec.id, group, label, anchors, plugs, poses });
  }
  return { boards, upgrades };
}

export function isBoardVisibleInPath(spec: BoardSpec, path: PathId): boolean {
  const role = spec.roles[path];
  return role === 'keep' || role === 'add';
}
