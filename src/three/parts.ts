/*
 * T.A.L. — Realistic 3D part library (all units in millimetres).
 * Board-local frame: origin at PCB centre, component side = +Y, board top surface at y = T.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function createMats() {
  const S = (color: number, roughness: number, metalness: number) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  return {
    tin: S(0xd5d9de, 0.3, 0.95),
    gold: S(0xd4ad4a, 0.28, 1.0),
    copper: S(0xb5653a, 0.34, 0.9),
    magnet: S(0xa4532a, 0.3, 0.85),
    steel: S(0x8e949c, 0.42, 0.85),
    zinc: S(0xb9bfc6, 0.35, 0.9),
    alu: S(0xc8ced5, 0.32, 0.88),
    aluBlack: S(0x26292e, 0.55, 0.6),
    lam: S(0x4d525a, 0.55, 0.7),
    epoxy: S(0x1a1b1f, 0.45, 0.06),
    black: S(0x101114, 0.6, 0.04),
    nylon: S(0xeae5d6, 0.62, 0),
    nylonBlack: S(0x1c1d21, 0.6, 0),
    kapton: S(0xd4a02a, 0.45, 0.05),
    capBlack: S(0x17191d, 0.4, 0.12),
    capBlue: S(0x1f3a63, 0.4, 0.12),
    capGreen: S(0x1d4a37, 0.42, 0.1),
    capBrown: S(0x5a3a22, 0.45, 0.08),
    stripe: S(0xc4c8ce, 0.5, 0.1),
    resBeige: S(0xd6c194, 0.62, 0),
    resBlue: S(0x6c9ad0, 0.55, 0),
    ceramic: S(0xe7e3d8, 0.78, 0),
    mylar: S(0x3d6b45, 0.5, 0.05),
    filmRed: S(0x9e2a2a, 0.5, 0.04),
    disc: S(0xc7802f, 0.6, 0),
    relayBlue: S(0x2050a8, 0.4, 0.05),
    relayBlack: S(0x1b1d22, 0.45, 0.05),
    rubber: S(0x0c0c0d, 0.85, 0),
    terminalGreen: S(0x1f7a4a, 0.5, 0.02),
    led: new THREE.MeshStandardMaterial({ color: 0x7ee3ea, emissive: 0x7ee3ea, emissiveIntensity: 1.4 }),
    ledRed: new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff3b30, emissiveIntensity: 1.2 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.35 }),
  };
}
export type Mats = ReturnType<typeof createMats>;

const BAND_HEX = [0x111111, 0x7a4a22, 0xd22b2b, 0xf08a24, 0xf2d024, 0x2e9e4a, 0x2f62c9, 0x7d3fbf, 0x8a8a8a, 0xf2f2f0];
const GOLD_BAND = 10;

export interface SilkItem { x: number; z: number; w: number; d: number; ry: number; label?: string; round?: boolean }
export interface Pad { x: number; z: number; r: number }
export type HeaderStyle = 'xh' | 'vh' | 'b2b' | 'b2bmale' | 'ffc' | 'dupont' | 'terminal' | 'solder' | 'rca';

export interface PcbLook {
  top: string;
  bottom: string;
  trace: string;
  silk: string;
  pad: string;
  edge: number;
  traceW: number;
  thickness?: number;
  modern?: boolean;
}

export const LOOK_PHENOLIC: PcbLook = {
  top: '#cdb07a', bottom: '#2f6a46', trace: '#4a8f62', silk: '#f4f1e8', pad: '#cfd3d6', edge: 0x8a6a3e, traceW: 1.1,
};
export const LOOK_POWER: PcbLook = { ...LOOK_PHENOLIC, traceW: 2.6 };

export function textCanvas(lines: string[], wPx: number, hPx: number, bg: string | null, fg: string, weight = 700): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = wPx;
  c.height = hPx;
  const ctx = c.getContext('2d')!;
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, wPx, hPx);
  }
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const n = lines.length;
  lines.forEach((ln, i) => {
    const size = Math.floor((hPx / (n + 0.6)) * (i === 0 ? 0.62 : 0.5));
    ctx.font = `${i === 0 ? weight : 500} ${size}px "JetBrains Mono", monospace`;
    ctx.fillText(ln, wPx / 2, (hPx * (i + 0.8)) / (n + 0.6), wPx * 0.94);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Part context: a rotated sub-frame on the board (rotation about Y). */
export class Part {
  readonly g = new THREE.Group();
  private b: BoardBuilder;
  readonly x: number;
  readonly z: number;
  readonly ry: number;
  constructor(b: BoardBuilder, x: number, z: number, ry: number, y: number) {
    this.b = b;
    this.x = x;
    this.z = z;
    this.ry = ry;
    this.g.position.set(x, y, z);
    this.g.rotation.y = ry;
    b.raw.add(this.g);
  }
  add(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rot?: [number, number, number]) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = true;
    m.receiveShadow = true;
    this.g.add(m);
    return m;
  }
  box(w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, rot?: [number, number, number]) {
    return this.add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, rot);
  }
  cyl(r: number, h: number, mat: THREE.Material, x: number, y: number, z: number, rot?: [number, number, number], seg = 18) {
    return this.add(new THREE.CylinderGeometry(r, r, h, seg), mat, x, y, z, rot);
  }
  pad(px: number, pz: number, r = 0.9) {
    const c = Math.cos(this.ry);
    const s = Math.sin(this.ry);
    this.b.pads.push({ x: this.x + px * c + pz * s, z: this.z - px * s + pz * c, r });
  }
  silk(w: number, d: number, label?: string, round = false) {
    this.b.silk.push({ x: this.x, z: this.z, w, d, ry: this.ry, label, round });
  }
  decal(lines: string[], w: number, d: number, x: number, y: number, z: number, opts: { bg?: string | null; fg?: string; face?: 'top' | 'front' } = {}) {
    const tex = textCanvas(lines, Math.max(64, Math.round(w * 24)), Math.max(32, Math.round(d * 24)), opts.bg ?? null, opts.fg ?? '#e8e8e4');
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5, metalness: 0.1, depthWrite: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    if (opts.face === 'front') m.position.set(x, y, z);
    else {
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y, z);
    }
    m.userData.noMerge = true;
    m.renderOrder = 2;
    this.g.add(m);
    return m;
  }
  marker(name: string, y: number, flip = false) {
    const mk = new THREE.Object3D();
    mk.position.set(0, y, 0);
    if (flip) mk.rotation.x = Math.PI;
    mk.userData.noMerge = true;
    mk.userData.anchor = name;
    mk.name = `anchor:${name}`;
    this.g.add(mk);
    return mk;
  }
}

export class BoardBuilder {
  readonly root = new THREE.Group();
  readonly raw = new THREE.Group();
  readonly silk: SilkItem[] = [];
  readonly pads: Pad[] = [];
  readonly m: Mats = createMats();
  readonly T: number;
  readonly w: number;
  readonly d: number;
  readonly look: PcbLook;
  private bands = new Map<number, THREE.MeshStandardMaterial>();

  constructor(w: number, d: number, look: PcbLook) {
    this.w = w;
    this.d = d;
    this.look = look;
    this.T = (look.thickness ?? 1.6) / 2;
    this.root.add(this.raw);
  }

  part(x: number, z: number, ry = 0, bottom = false) {
    const p = new Part(this, x, z, ry, bottom ? -this.T : this.T);
    if (bottom) p.g.rotation.x = Math.PI;
    return p;
  }

  band(code: number) {
    let m = this.bands.get(code);
    if (!m) {
      m = new THREE.MeshStandardMaterial({
        color: code === GOLD_BAND ? 0xc9a43c : BAND_HEX[code],
        roughness: code === GOLD_BAND ? 0.3 : 0.55,
        metalness: code === GOLD_BAND ? 0.9 : 0,
      });
      this.bands.set(code, m);
    }
    return m;
  }

  // ---------- Through-hole passives ----------
  resistor(x: number, z: number, o: { ry?: number; len?: number; dia?: number; bands?: number[]; mat?: THREE.Material; pitch?: number; label?: string; stand?: number } = {}) {
    const len = o.len ?? 6.3;
    const dia = o.dia ?? 2.4;
    const pitch = o.pitch ?? Math.max(10, len + 4);
    const stand = o.stand ?? 0.6;
    const p = this.part(x, z, o.ry ?? 0);
    const cy = stand + dia / 2;
    const R = [0, 0, Math.PI / 2] as [number, number, number];
    p.cyl(dia / 2, len * 0.72, o.mat ?? this.m.resBeige, 0, cy, 0, R, 14);
    p.cyl(dia * 0.56, len * 0.16, o.mat ?? this.m.resBeige, -len * 0.42, cy, 0, R, 14);
    p.cyl(dia * 0.56, len * 0.16, o.mat ?? this.m.resBeige, len * 0.42, cy, 0, R, 14);
    const bands = o.bands ?? [1, 0, 2, GOLD_BAND];
    const bx = [-len * 0.3, -len * 0.16, -len * 0.02, len * 0.3];
    bands.forEach((code, i) => p.cyl(dia * 0.515, len * 0.07, this.band(code), bx[i] ?? 0, cy, 0, R, 14));
    const leadLen = (pitch - len) / 2;
    for (const sgn of [-1, 1]) {
      p.cyl(0.3, leadLen + 0.6, this.m.tin, sgn * (len / 2 + leadLen / 2 - 0.3), cy, 0, R, 6);
      p.cyl(0.3, cy, this.m.tin, sgn * (pitch / 2), cy / 2, 0, undefined, 6);
      p.pad(sgn * (pitch / 2), 0, 0.95);
    }
    p.silk(len + 1.5, dia + 1.4, o.label);
    return p;
  }

  powerResistor(x: number, z: number, label: string, ry = 0) {
    return this.resistor(x, z, { ry, len: 11, dia: 4.4, mat: this.m.resBlue, bands: [1, 0, 0, GOLD_BAND], pitch: 16, label, stand: 2.5 });
  }

  diode(x: number, z: number, label: string, ry = 0, big = false) {
    const len = big ? 5.2 : 4.2;
    const dia = big ? 2.7 : 2.0;
    const p = this.part(x, z, ry);
    const R = [0, 0, Math.PI / 2] as [number, number, number];
    const cy = 0.6 + dia / 2;
    p.cyl(dia / 2, len, this.m.epoxy, 0, cy, 0, R, 12);
    p.cyl(dia * 0.51, len * 0.16, this.m.stripe, len * 0.36, cy, 0, R, 12);
    const pitch = 10;
    for (const sgn of [-1, 1]) {
      p.cyl(0.28, pitch / 2 - len / 2 + 0.4, this.m.tin, sgn * (pitch / 4 + len / 4), cy, 0, R, 6);
      p.cyl(0.28, cy, this.m.tin, sgn * pitch / 2, cy / 2, 0, undefined, 6);
      p.pad(sgn * pitch / 2, 0);
    }
    p.silk(len + 1.2, dia + 1.2, label);
    return p;
  }

  ecap(x: number, z: number, o: { d: number; h: number; mat?: THREE.Material; label?: string; text?: string[]; pitch?: number; snapIn?: boolean }) {
    const r = o.d / 2;
    const p = this.part(x, z, 0);
    const mat = o.mat ?? this.m.capBlack;
    p.cyl(r * 0.96, 0.5, this.m.rubber, 0, 0.35, 0, undefined, 24);
    p.cyl(r, o.h - 0.9, mat, 0, 0.5 + (o.h - 0.9) / 2, 0, undefined, 28);
    p.cyl(r * 0.94, 0.4, mat, 0, o.h - 0.2, 0, undefined, 28);
    p.cyl(r * 0.86, 0.12, this.m.alu, 0, o.h + 0.02, 0, undefined, 28);
    if (o.d >= 6.3) {
      p.box(r * 1.5, 0.08, 0.35, this.m.black, 0, o.h + 0.1, 0);
      p.box(0.35, 0.08, r * 1.5, this.m.black, 0, o.h + 0.1, 0);
    }
    const stripe = new THREE.CylinderGeometry(r * 1.004, r * 1.004, (o.h - 1.2) * 0.96, 10, 1, true, -0.4, 0.8);
    p.add(stripe, this.m.stripe, 0, 0.5 + (o.h - 0.9) / 2, 0);
    if (o.text && o.d >= 8) {
      p.decal(o.text, r * 1.3, Math.min(o.h * 0.6, r * 2.2), r * 1.012, 0.5 + o.h / 2, 0, { face: 'front', fg: '#dfe2e6' }).rotation.set(0, Math.PI / 2, 0);
    }
    const pitch = o.pitch ?? (o.d >= 16 ? 7.5 : o.d >= 8 ? 5 : 2.5);
    p.pad(-pitch / 2, 0, o.snapIn ? 1.6 : 0.95);
    p.pad(pitch / 2, 0, o.snapIn ? 1.6 : 0.95);
    p.silk(o.d + 1, o.d + 1, o.label, true);
    return p;
  }

  film(x: number, z: number, label: string, o: { w?: number; h?: number; d?: number; mat?: THREE.Material; ry?: number; text?: string } = {}) {
    const w = o.w ?? 7.2;
    const h = o.h ?? 8;
    const d = o.d ?? 3.6;
    const p = this.part(x, z, o.ry ?? 0);
    p.box(w, h, d, o.mat ?? this.m.mylar, 0, 0.8 + h / 2, 0);
    if (o.text) p.decal([o.text], w * 0.9, h * 0.5, 0, 0.8 + h / 2, d / 2 + 0.02, { face: 'front', fg: '#f0efe9' });
    for (const sgn of [-1, 1]) {
      p.cyl(0.28, 1, this.m.tin, sgn * 2.5, 0.4, 0, undefined, 6);
      p.pad(sgn * 2.5, 0);
    }
    p.silk(w + 1, d + 1, label);
    return p;
  }

  discCap(x: number, z: number, label: string, ry = 0) {
    const p = this.part(x, z, ry);
    p.cyl(2.6, 1.6, this.m.disc, 0, 4.4, 0, [Math.PI / 2, 0, 0], 16);
    for (const sgn of [-1, 1]) {
      p.cyl(0.25, 2.6, this.m.tin, sgn * 1.25, 1.6, 0, undefined, 6);
      p.pad(sgn * 2.5, 0);
    }
    p.silk(6, 2.4, label);
    return p;
  }

  // ---------- Semiconductors ----------
  to92(x: number, z: number, label: string, ry = 0, text = '') {
    const p = this.part(x, z, ry);
    const half = new THREE.CylinderGeometry(2.3, 2.3, 4.6, 16, 1, false, Math.PI / 2, Math.PI);
    p.add(half, this.m.epoxy, 0, 5.3, 0);
    p.box(4.6, 4.6, 0.05, this.m.epoxy, 0, 5.3, 0);
    if (text) p.decal([text], 4.2, 2.4, 0, 5.3, 0.04, { face: 'front' });
    for (const i of [-1, 0, 1]) {
      p.box(0.45, 3.1, 0.4, this.m.tin, i * 1.27, 1.55, 0);
      p.pad(i * 2.54, 0, 0.8);
    }
    p.silk(5.2, 3.6, label);
    return p;
  }

  to220(x: number, z: number, label: string, text: string[], ry = 0, tabFin?: { h: number; w: number }) {
    const p = this.part(x, z, ry);
    p.box(10, 9.2, 4.4, this.m.epoxy, 0, 3 + 4.6, 0);
    p.box(10, 6.6, 1.3, this.m.zinc, 0, 3 + 9.2 + 3.3, -1.55);
    p.cyl(1.8, 1.36, this.m.black, 0, 3 + 9.2 + 3, -1.55, [Math.PI / 2, 0, 0], 14);
    p.decal(text, 9, 5.6, 0, 7.6, 2.22, { face: 'front' });
    for (const i of [-1, 0, 1]) {
      p.box(0.8, 3.2, 0.5, this.m.tin, i * 2.54, 1.6, 0);
      p.pad(i * 2.54, 0, 1);
    }
    if (tabFin) {
      p.box(tabFin.w, tabFin.h, 1.5, this.m.aluBlack, 0, 3 + tabFin.h / 2, -3);
      for (let k = -2; k <= 2; k++) p.box(1, tabFin.h * 0.9, 6, this.m.aluBlack, k * (tabFin.w / 5), 3 + tabFin.h / 2, -6.5);
    }
    p.silk(10.6, 4.8, label);
    return p;
  }

  dip(x: number, z: number, pins: number, label: string, text: string[], ry = 0, wide = false) {
    const n = pins / 2;
    const L = n * 2.54 + 0.4;
    const w = wide ? 13.6 : 6.4;
    const p = this.part(x, z, ry);
    p.box(L, 3.3, w, this.m.epoxy, 0, 0.9 + 1.65, 0);
    p.cyl(0.6, 0.1, this.m.black, -L / 2 + 1.4, 4.24, -w / 2 + 1.4, undefined, 10);
    p.decal(text, L * 0.86, w * 0.62, 0, 4.22, 0.2);
    for (let i = 0; i < n; i++) {
      const px = -L / 2 + 1.47 + i * 2.54;
      for (const sgn of [-1, 1]) {
        p.box(0.5, 0.25, 1.0, this.m.tin, px, 2.6, sgn * (w / 2 + 0.45));
        p.box(0.5, 2.6, 0.25, this.m.tin, px, 1.3, sgn * (w / 2 + 0.9));
        p.pad(px, sgn * (wide ? 7.62 : 3.81), 0.85);
      }
    }
    p.silk(L + 1, w + 2.6, label);
    return p;
  }

  sip(x: number, z: number, pins: number, label: string, text: string[], ry = 0) {
    const L = pins * 2.54;
    const p = this.part(x, z, ry);
    p.box(L, 8, 3.2, this.m.epoxy, 0, 2.6 + 4, 0);
    p.decal(text, L * 0.9, 5, 0, 6.6, 1.62, { face: 'front' });
    for (let i = 0; i < pins; i++) {
      const px = -L / 2 + 1.27 + i * 2.54;
      p.box(0.5, 2.6, 0.3, this.m.tin, px, 1.3, 0);
      p.pad(px, 0, 0.8);
    }
    p.silk(L + 1, 4, label);
    return p;
  }

  smd(x: number, z: number, pins: number, label: string, text: string[], o: { ry?: number; bodyL: number; bodyW: number; pitch: number; h?: number; highlightPins?: number[] }) {
    const n = pins / 2;
    const h = o.h ?? 1.8;
    const p = this.part(x, z, o.ry ?? 0);
    p.box(o.bodyL, h, o.bodyW, this.m.epoxy, 0, 0.15 + h / 2, 0);
    p.cyl(0.45, 0.05, this.m.black, -o.bodyL / 2 + 1, h + 0.17, -o.bodyW / 2 + 1, undefined, 10);
    p.decal(text, o.bodyL * 0.9, o.bodyW * 0.7, 0, h + 0.18, 0.15);
    const span = (n - 1) * o.pitch;
    const hl = new THREE.MeshStandardMaterial({ color: 0x7ee3ea, emissive: 0x7ee3ea, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.3 });
    for (let i = 0; i < n; i++) {
      const px = -span / 2 + i * o.pitch;
      // pin numbering: bottom row 1..n left->right (z+), top row n+1..2n right->left (z-)
      const pinBottom = i + 1;
      const pinTop = pins - i;
      const lw = Math.min(0.42, o.pitch * 0.55);
      p.box(lw, 0.22, 1.1, o.highlightPins?.includes(pinBottom) ? hl : this.m.tin, px, 0.25, o.bodyW / 2 + 0.5);
      p.box(lw, 0.22, 1.1, o.highlightPins?.includes(pinTop) ? hl : this.m.tin, px, 0.25, -o.bodyW / 2 - 0.5);
    }
    p.silk(o.bodyL + 1, o.bodyW + 3, label);
    return p;
  }

  qfp(x: number, z: number, perSide: number, label: string, text: string[], o: { body: number; bodyW?: number; pitch?: number; ry?: number } ) {
    const L = o.body;
    const W = o.bodyW ?? o.body;
    const pitch = o.pitch ?? 0.65;
    const p = this.part(x, z, o.ry ?? 0);
    p.box(L, 1.6, W, this.m.epoxy, 0, 0.95, 0);
    p.cyl(0.6, 0.05, this.m.black, -L / 2 + 1.5, 1.77, -W / 2 + 1.5, undefined, 10);
    p.decal(text, L * 0.8, W * 0.5, 0, 1.78, 0);
    const span = (perSide - 1) * pitch;
    for (let i = 0; i < perSide; i++) {
      const o2 = -span / 2 + i * pitch;
      p.box(0.25, 0.18, 1.2, this.m.tin, o2 * (L / Math.max(L, span + 1)), 0.2, W / 2 + 0.6);
      p.box(0.25, 0.18, 1.2, this.m.tin, o2 * (L / Math.max(L, span + 1)), 0.2, -W / 2 - 0.6);
      p.box(1.2, 0.18, 0.25, this.m.tin, L / 2 + 0.6, 0.2, o2 * (W / Math.max(W, span + 1)));
      p.box(1.2, 0.18, 0.25, this.m.tin, -L / 2 - 0.6, 0.2, o2 * (W / Math.max(W, span + 1)));
    }
    p.silk(L + 3, W + 3, label);
    return p;
  }

  relay(x: number, z: number, label: string, o: { w: number; d: number; h: number; mat?: THREE.Material; text: string[]; ry?: number }) {
    const p = this.part(x, z, o.ry ?? 0);
    p.box(o.w, o.h, o.d, o.mat ?? this.m.relayBlack, 0, 0.6 + o.h / 2, 0);
    p.decal(o.text, o.w * 0.86, o.d * 0.7, 0, o.h + 0.62, 0, { fg: '#e8e8e4' });
    for (const [px, pz] of [[-o.w / 2 + 2, -o.d / 3], [-o.w / 2 + 2, o.d / 3], [o.w / 2 - 2, -o.d / 3], [o.w / 2 - 2, 0], [o.w / 2 - 2, o.d / 3]]) p.pad(px, pz, 1.1);
    p.silk(o.w + 1, o.d + 1, label);
    return p;
  }

  xtal(x: number, z: number, label: string, ry = 0) {
    const p = this.part(x, z, ry);
    p.box(10.2, 3.6, 4.4, this.m.zinc, 0, 0.6 + 1.8, 0);
    p.cyl(1.8, 4.4, this.m.zinc, -5.1, 0.6 + 1.8, 0, [Math.PI / 2, 0, 0], 12);
    p.cyl(1.8, 4.4, this.m.zinc, 5.1, 0.6 + 1.8, 0, [Math.PI / 2, 0, 0], 12);
    p.pad(-2.44, 0, 0.8);
    p.pad(2.44, 0, 0.8);
    p.silk(14, 5, label);
    return p;
  }

  fuse(x: number, z: number, label: string, ry = 0) {
    const p = this.part(x, z, ry);
    const R = [0, 0, Math.PI / 2] as [number, number, number];
    const cy = 7;
    p.add(new THREE.CylinderGeometry(2.5, 2.5, 14, 16), this.m.glass, 0, cy, 0, R).userData.noMerge = true;
    p.cyl(0.25, 14, this.m.tin, 0, cy, 0, R, 6);
    for (const sgn of [-1, 1]) {
      p.cyl(2.6, 5, this.m.zinc, sgn * 9.5, cy, 0, R, 16);
      p.box(1.2, cy, 6, this.m.tin, sgn * 10.5, cy / 2, 0);
      p.pad(sgn * 10.5, -2, 1.1);
      p.pad(sgn * 10.5, 2, 1.1);
    }
    p.silk(24, 7, label);
    return p;
  }

  jumper(x1: number, z1: number, x2: number, z2: number) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const L = Math.hypot(dx, dz);
    const ry = -Math.atan2(dz, dx);
    const p = this.part((x1 + x2) / 2, (z1 + z2) / 2, ry);
    p.cyl(0.32, L, this.m.tin, 0, 1.0, 0, [0, 0, Math.PI / 2], 6);
    p.cyl(0.32, 1.0, this.m.tin, -L / 2, 0.5, 0, undefined, 6);
    p.cyl(0.32, 1.0, this.m.tin, L / 2, 0.5, 0, undefined, 6);
    p.pad(-L / 2, 0, 0.8);
    p.pad(L / 2, 0, 0.8);
  }

  screw(x: number, z: number, head = 3.2) {
    const p = this.part(x, z, 0);
    p.cyl(head, 1.4, this.m.zinc, 0, 0.7, 0, undefined, 18);
    p.box(head * 1.3, 0.3, 0.5, this.m.steel, 0, 1.45, 0);
    p.box(0.5, 0.3, head * 1.3, this.m.steel, 0, 1.45, 0);
  }

  transformer(x: number, z: number, label: string, o: { w: number; h: number; d: number; text: string[]; ry?: number; leads?: number }) {
    const p = this.part(x, z, o.ry ?? 0);
    const { w, h, d } = o;
    // EI laminated core (outer legs) + copper/Mylar-taped bobbin through window
    p.box(w, h, d * 0.62, this.m.lam, 0, h / 2 + 4, 0);
    for (let i = 0; i < 18; i++) p.box(w + 0.2, h + 0.2, 0.15, this.m.steel, 0, h / 2 + 4, -d * 0.31 + (i * d * 0.62) / 17);
    p.box(w * 0.56, h * 0.62, d, this.m.kapton, 0, h / 2 + 4, 0);
    p.box(w * 0.5, h * 0.08, d * 1.01, this.m.magnet, 0, h / 2 + 4 + h * 0.2, 0);
    p.box(w * 0.5, h * 0.08, d * 1.01, this.m.magnet, 0, h / 2 + 4 - h * 0.2, 0);
    p.decal(o.text, w * 0.5, h * 0.35, 0, h / 2 + 4, d / 2 + 0.06, { face: 'front', fg: '#1a1a1a' });
    // Stamped steel mounting frame + feet
    p.box(w + 2, 1.2, d * 0.62 + 4, this.m.zinc, 0, h + 4.6, 0);
    for (const sgn of [-1, 1]) {
      p.box(w * 0.2, 1.4, d * 0.62 + 18, this.m.zinc, sgn * (w / 2 - w * 0.1), 1.2, 0);
      p.box(w * 0.2, h + 3.6, 1.2, this.m.zinc, sgn * (w / 2 - w * 0.1), (h + 3.6) / 2 + 1, d * 0.31 + 0.6);
    }
    const leads = o.leads ?? 6;
    for (let i = 0; i < leads; i++) {
      const lx = -w * 0.4 + (i * w * 0.8) / Math.max(1, leads - 1);
      p.cyl(0.5, 4, this.m.tin, lx, 2, d / 2 - 1.5, undefined, 6);
      p.pad(lx, d / 2 - 1.5, 1.4);
    }
    p.silk(w + 3, d + 3, label);
    return p;
  }

  heatsink(x: number, z: number, o: { len: number; h: number; base: number; fins: number; finDepth: number; ry?: number; y?: number }) {
    const p = this.part(x, z, o.ry ?? 0);
    const y0 = o.y ?? 0.4;
    p.box(o.len, o.h, o.base, this.m.alu, 0, y0 + o.h / 2, 0);
    // Extruded vertical fins (natural convection)
    for (let i = 0; i < o.fins; i++) {
      const fx = -o.len / 2 + 0.7 + (i * (o.len - 1.4)) / (o.fins - 1);
      p.box(1.4, o.h, o.finDepth, this.m.alu, fx, y0 + o.h / 2, -o.base / 2 - o.finDepth / 2);
    }
    // Mounting feet clipped into PCB
    for (const sgn of [-1, 1]) p.box(4, 3, o.base + 2, this.m.alu, sgn * (o.len / 2 - 3), y0 + 1.5, 0);
    p.silk(o.len, o.base + 1, undefined);
    return p;
  }

  // ---------- Connectors ----------
  header(name: string, x: number, z: number, pins: number, o: { style: HeaderStyle; ry?: number; color?: THREE.Material; label?: string; bottom?: boolean } ) {
    const style = o.style;
    const pitch = style === 'vh' ? 3.96 : style === 'ffc' ? 1.25 : style === 'dupont' ? 2.54 : style === 'terminal' ? 5.08 : 2.5;
    const span = (pins - 1) * pitch;
    const L = span + (style === 'ffc' ? 5 : style === 'terminal' ? 5 : 2.4 + pitch * 0.4);
    const p = this.part(x, z, o.ry ?? 0, o.bottom);
    const housing = o.color ?? (style === 'b2b' || style === 'dupont' ? this.m.nylonBlack : style === 'terminal' ? this.m.terminalGreen : this.m.nylon);
    let topY = 0;
    if (style === 'xh' || style === 'vh') {
      const D = style === 'vh' ? 7.6 : 5.75;
      const H = style === 'vh' ? 12 : 7;
      p.box(L, 1.4, D, housing, 0, 0.7, 0);
      p.box(L, H, 0.8, housing, 0, H / 2, -D / 2 + 0.4);
      p.box(0.8, H, D, housing, -L / 2 + 0.4, H / 2, 0);
      p.box(0.8, H, D, housing, L / 2 - 0.4, H / 2, 0);
      p.box(L, 2.4, 0.6, housing, 0, 1.2, D / 2 - 0.3);
      for (let i = 0; i < pins; i++) {
        p.box(0.64, H + 1.8, 0.64, this.m.tin, -span / 2 + i * pitch, (H + 1.8) / 2, 0);
        p.pad(-span / 2 + i * pitch, 0, style === 'vh' ? 1.3 : 0.9);
      }
      topY = H;
    } else if (style === 'b2b') {
      p.box(L, 8.5, 5.2, housing, 0, 4.25, 0);
      p.box(L - 1.6, 0.2, 2.4, this.m.black, 0, 8.55, 0);
      for (let i = 0; i < pins; i++) p.pad(-span / 2 + i * pitch, 0, 0.9);
      topY = 8.5;
    } else if (style === 'b2bmale') {
      p.box(L, 2.5, 2.5, housing, 0, 1.25, 0);
      for (let i = 0; i < pins; i++) {
        p.box(0.64, 11, 0.64, this.m.gold, -span / 2 + i * pitch, 5.5, 0);
        p.pad(-span / 2 + i * pitch, 0, 0.9);
      }
      topY = 11;
    } else if (style === 'ffc') {
      p.box(L, 5.6, 4.6, housing, 0, 2.8, 0);
      p.box(L - 3, 0.2, 1, this.m.black, 0, 5.62, 0);
      p.box(L - 1.2, 1.2, 1.6, this.m.capBrown, 0, 5.2, 1.6);
      for (let i = 0; i < pins; i++) p.pad(-span / 2 + i * pitch, 2.4, 0.5);
      topY = 5.6;
    } else if (style === 'dupont') {
      p.box(L, 2.5, 2.5, housing, 0, 1.25, 0);
      for (let i = 0; i < pins; i++) {
        p.box(0.64, 8.5, 0.64, this.m.gold, -span / 2 + i * pitch, 4.0, 0);
        p.pad(-span / 2 + i * pitch, 0, 0.85);
      }
      topY = 8.5;
    } else if (style === 'terminal') {
      p.box(L, 10, 7.6, housing, 0, 5, 0);
      for (let i = 0; i < pins; i++) {
        const px = -span / 2 + i * pitch;
        p.cyl(1.4, 0.6, this.m.zinc, px, 10.2, -1.2, undefined, 12);
        p.box(0.4, 0.2, 2.2, this.m.black, px, 10.55, -1.2);
        p.box(3, 3, 0.4, this.m.black, px, 4, 3.82);
        p.pad(px, 0, 1.2);
      }
      topY = 10;
    } else if (style === 'rca') {
      // Front-facing RCA jacks (axis = +Y of the board): yellow video, white L, red R
      const rings = [this.m.kapton, this.m.nylon, this.m.filmRed];
      const rcaSpan = (pins - 1) * 12;
      for (let i = 0; i < pins; i++) {
        const px = -rcaSpan / 2 + i * 12;
        p.box(10, 10, 11, this.m.black, px, 5, 0);
        p.cyl(4.2, 9, rings[(i + (pins === 2 ? 1 : 0)) % 3], px, 14, 0, undefined, 20);
        p.cyl(3.2, 9.2, this.m.gold, px, 14.1, 0, undefined, 18);
        p.cyl(1.6, 9.4, this.m.black, px, 14.2, 0, undefined, 12);
        p.pad(px - 3, 3, 1.1);
        p.pad(px + 3, 3, 1.1);
      }
      topY = 18.5;
    } else if (style === 'solder') {
      for (let i = 0; i < pins; i++) p.add(new THREE.SphereGeometry(0.9, 8, 6), this.m.tin, -span / 2 + i * pitch, 0.5, 0);
      topY = 0.6;
    }
    if (o.label) p.silk(L + 1, style === 'vh' ? 8.6 : 6.6, o.label);
    const mk = p.marker(name, topY);
    mk.userData.pins = pins;
    mk.userData.pitch = pitch;
    mk.userData.style = style;
    mk.userData.span = span;
    // Mating plug (shown only when an active harness uses this header)
    if (style !== 'solder' && style !== 'b2b' && style !== 'rca') {
      const plug = new THREE.Group();
      plug.userData.noMerge = true;
      plug.userData.plugFor = name;
      const plugMat = style === 'ffc' ? this.m.stripe : style === 'dupont' ? this.m.black : style === 'terminal' ? this.m.copper : style === 'b2bmale' ? this.m.nylonBlack : this.m.nylon;
      const PH = style === 'ffc' ? 0.01 : style === 'terminal' ? 0.01 : 7.5;
      if (PH > 0.1) {
        const body = new THREE.Mesh(new THREE.BoxGeometry(L - (style === 'b2bmale' || style === 'dupont' ? 0 : 1.8), PH, style === 'dupont' || style === 'b2bmale' ? 2.6 : 4.4), plugMat);
        body.position.set(0, topY - 3.5 + PH / 2, 0);
        body.castShadow = true;
        plug.add(body);
        if (style === 'xh' || style === 'vh') {
          const latch = new THREE.Mesh(new THREE.BoxGeometry(L * 0.3, 2, 1.2), plugMat);
          latch.position.set(0, topY - 1, -2.4);
          plug.add(latch);
        }
      }
      plug.position.y = 0;
      plug.visible = false;
      p.g.add(plug);
      mk.userData.plugHeight = style === 'ffc' || style === 'terminal' ? 0 : 4;
    } else {
      mk.userData.plugHeight = 0;
    }
    return p;
  }

  /** Generic anchor without header geometry (e.g., solder points on transistor bases). */
  solderPoint(name: string, x: number, z: number, pins = 1, pitch = 2.54) {
    const p = this.part(x, z, 0);
    const span = (pins - 1) * pitch;
    for (let i = 0; i < pins; i++) p.add(new THREE.SphereGeometry(0.85, 8, 6), this.m.tin, -span / 2 + i * pitch, 0.45, 0);
    const mk = p.marker(name, 0.8);
    Object.assign(mk.userData, { pins, pitch, style: 'solder', span, plugHeight: 0 });
    return p;
  }

  // ---------- Finalisation ----------
  private drawTextures(title: string, code: string) {
    const { w, d, look } = this;
    const s = Math.min(9, 1400 / Math.max(w, d));
    const W = Math.max(64, Math.ceil(w * s));
    const H = Math.max(64, Math.ceil(d * s));
    const X = (x: number) => (x + w / 2) * s;

    // --- Component side ---
    const ct = document.createElement('canvas');
    ct.width = W;
    ct.height = H;
    const t = ct.getContext('2d')!;
    t.fillStyle = look.top;
    t.fillRect(0, 0, W, H);
    // fibre grain
    for (let i = 0; i < W * H * 0.0025; i++) {
      t.fillStyle = look.modern ? 'rgba(255,255,255,0.025)' : 'rgba(60,40,15,0.06)';
      t.fillRect(Math.random() * W, Math.random() * H, 2, 1);
    }
    if (look.modern) {
      // modern boards: top-side copper traces under mask
      t.strokeStyle = 'rgba(255,255,255,0.06)';
      t.lineWidth = 0.35 * s;
      this.traceNet(t, (z) => (z + d / 2) * s, X);
    }
    t.strokeStyle = look.silk;
    t.fillStyle = look.silk;
    t.lineWidth = Math.max(1, 0.22 * s);
    t.font = `600 ${Math.max(7, 1.9 * s)}px "JetBrains Mono", monospace`;
    for (const it of this.silk) {
      t.save();
      t.translate(X(it.x), (it.z + d / 2) * s);
      t.rotate(-it.ry);
      if (it.round) {
        t.beginPath();
        t.arc(0, 0, (it.w / 2) * s, 0, Math.PI * 2);
        t.stroke();
        t.beginPath();
        t.moveTo((-it.w / 2) * s * 0.7, (-it.w / 2) * s * 0.7);
        t.lineTo((-it.w / 2) * s * 0.7, (it.w / 2) * s * 0.7);
        t.stroke();
      } else {
        t.strokeRect((-it.w / 2) * s, (-it.d / 2) * s, it.w * s, it.d * s);
      }
      t.restore();
      if (it.label) t.fillText(it.label, X(it.x - it.w / 2), (it.z + d / 2 - it.d / 2 - 0.6) * s);
    }
    t.font = `700 ${Math.max(9, 3.2 * s)}px "JetBrains Mono", monospace`;
    t.fillText(title, 4 * s, H - 4.2 * s);
    t.font = `500 ${Math.max(7, 2.2 * s)}px "JetBrains Mono", monospace`;
    t.fillText(code, 4 * s, H - 1.4 * s);
    // mounting holes
    for (const [hx, hz] of [[4, 4], [w - 4, 4], [4, d - 4], [w - 4, d - 4]]) {
      t.fillStyle = look.pad;
      t.beginPath();
      t.arc(hx * s, hz * s, 2.6 * s, 0, Math.PI * 2);
      t.fill();
      t.fillStyle = '#0b0b0c';
      t.beginPath();
      t.arc(hx * s, hz * s, 1.6 * s, 0, Math.PI * 2);
      t.fill();
    }

    // --- Solder side (copper traces + tinned pads) ---
    const cb = document.createElement('canvas');
    cb.width = W;
    cb.height = H;
    const b = cb.getContext('2d')!;
    b.fillStyle = look.bottom;
    b.fillRect(0, 0, W, H);
    const Zb = (z: number) => (d / 2 - z) * s;
    b.strokeStyle = look.trace;
    b.lineCap = 'round';
    b.lineJoin = 'round';
    b.lineWidth = look.traceW * 2.4 * s;
    b.strokeRect(2.2 * s, 2.2 * s, W - 4.4 * s, H - 4.4 * s);
    b.lineWidth = look.traceW * s;
    this.traceNet(b, Zb, X);
    for (const pd of this.pads) {
      b.fillStyle = look.pad;
      b.beginPath();
      b.arc(X(pd.x), Zb(pd.z), pd.r * 1.25 * s, 0, Math.PI * 2);
      b.fill();
      b.fillStyle = 'rgba(40,40,40,0.55)';
      b.beginPath();
      b.arc(X(pd.x), Zb(pd.z), pd.r * 0.35 * s, 0, Math.PI * 2);
      b.fill();
    }
    const mk = (c: HTMLCanvasElement) => {
      const tx = new THREE.CanvasTexture(c);
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.anisotropy = 8;
      return tx;
    };
    return { top: mk(ct), bottom: mk(cb) };
  }

  private traceNet(ctx: CanvasRenderingContext2D, Z: (z: number) => number, X: (x: number) => number) {
    const pads = this.pads;
    const used = new Set<string>();
    for (let i = 0; i < pads.length; i++) {
      let best = -1;
      let bd = 1e9;
      for (let j = 0; j < pads.length; j++) {
        if (i === j) continue;
        const dd = Math.hypot(pads[i].x - pads[j].x, pads[i].z - pads[j].z);
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (dd > 2.6 && dd < bd && dd < 48 && !used.has(key)) {
          bd = dd;
          best = j;
        }
      }
      if (best < 0) continue;
      used.add(i < best ? `${i}-${best}` : `${best}-${i}`);
      const a = pads[i];
      const c = pads[best];
      const dx = c.x - a.x;
      const dz = c.z - a.z;
      const diag = Math.min(Math.abs(dx), Math.abs(dz));
      const midX = c.x - Math.sign(dx) * diag;
      ctx.beginPath();
      ctx.moveTo(X(a.x), Z(a.z));
      ctx.lineTo(X(midX), Z(a.z));
      ctx.lineTo(X(c.x), Z(c.z));
      ctx.stroke();
    }
  }

  finalize(title: string, code: string, userData: Record<string, unknown>) {
    const tex = this.drawTextures(title, code);
    const edge = new THREE.MeshStandardMaterial({ color: this.look.edge, roughness: 0.8, metalness: 0.02 });
    const top = new THREE.MeshStandardMaterial({ map: tex.top, roughness: this.look.modern ? 0.38 : 0.62, metalness: 0.05 });
    const bottom = new THREE.MeshStandardMaterial({ map: tex.bottom, roughness: 0.42, metalness: 0.2 });
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(this.w, this.T * 2, this.d), [edge, edge, top, bottom, edge, edge]);
    pcb.castShadow = true;
    pcb.receiveShadow = true;
    this.root.add(pcb);
    const merged = mergeByMaterial(this.raw, this.root);
    this.root.remove(this.raw);
    this.root.add(merged);
    this.root.traverse((o) => Object.assign(o.userData, userData));
    return this.root;
  }
}

/** Merge static meshes by material; keeps noMerge subtrees (decals, plugs, anchors, glass) intact. */
export function mergeByMaterial(src: THREE.Object3D, frame: THREE.Object3D): THREE.Group {
  frame.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(frame.matrixWorld).invert();
  const out = new THREE.Group();
  const buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const keep: { obj: THREE.Object3D; rel: THREE.Matrix4 }[] = [];

  const walk = (o: THREE.Object3D) => {
    if (o !== src && o.userData.noMerge) {
      keep.push({ obj: o, rel: new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld) });
      return;
    }
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) {
      const rel = new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld);
      if (Array.isArray(mesh.material)) {
        keep.push({ obj: mesh, rel });
      } else {
        const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
        for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        if (!g.attributes.normal) g.computeVertexNormals();
        g.clearGroups();
        g.applyMatrix4(rel);
        const list = buckets.get(mesh.material) ?? [];
        list.push(g);
        buckets.set(mesh.material, list);
      }
    }
    for (const c of [...o.children]) walk(c);
  };
  walk(src);

  buckets.forEach((list, mat) => {
    const merged = mergeGeometries(list, false);
    list.forEach((g) => g.dispose());
    if (!merged) return;
    const m = new THREE.Mesh(merged, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    out.add(m);
  });
  keep.forEach(({ obj, rel }) => {
    obj.removeFromParent();
    rel.decompose(obj.position, obj.quaternion, obj.scale);
    out.add(obj);
  });
  return out;
}

export function makeLabelSprite(text: string, sub: string, dark: boolean): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = dark ? 'rgba(10,10,12,0.88)' : 'rgba(255,255,255,0.94)';
  ctx.strokeStyle = dark ? 'rgba(126,227,234,0.5)' : 'rgba(13,108,116,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(6, 6, 500, 100, 20);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = dark ? '#F2F2F0' : '#080808';
  ctx.font = '600 34px "Space Grotesk", Inter, sans-serif';
  ctx.fillText(text, 256, 52);
  ctx.fillStyle = dark ? '#8C8C8C' : '#6B6B6B';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText(sub, 256, 86);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(64, 14, 1);
  sp.renderOrder = 10;
  return sp;
}
