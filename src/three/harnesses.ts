/*
 * Realistic millimetre-scale connector-to-connector 3D harnesses:
 * - Multi-strand discrete wire bundles (XH/VH/DuPont/Terminal)
 * - FFC flat ribbon cables (CN601 30P, CN731 16P) with pin-1 red stripe
 * - Animated signal pulses along exact world-space connector anchors
 */
import * as THREE from 'three';
import type { HarnessSpec, SignalDomain } from '../data/rg22Data';
import type { BuiltBoardInstance } from './buildBoards';

export const DOMAIN_HEX: Record<SignalDomain, number> = {
  power_ac: 0xf59e0b,
  power_dc: 0x34d399,
  audio: 0xa78bfa,
  digital: 0x7ee3ea,
  protection: 0xef4444,
};

const STRAND_PALETTES: Record<SignalDomain, number[]> = {
  power_ac: [0xdc2626, 0x18181b, 0xf59e0b],
  power_dc: [0xef4444, 0x18181b],
  audio: [0xf2f2f0, 0xdc2626, 0x52525b],
  digital: [0x7ee3ea, 0xf59e0b, 0x34d399, 0xa78bfa, 0x60a5fa, 0xe5e7eb],
  protection: [0xef4444, 0x18181b, 0xf97316],
};

export interface HarnessAnchorSpec {
  fromAnchor: string;
  toAnchor: string;
  strands: number;
  ribbon?: boolean;
  ribbonWidth?: number;
  arcLift?: number;
}

export const HARNESS_ANCHORS: Record<string, HarnessAnchorSpec> = {
  ac_sub_trans: { fromAnchor: 'ac_out', toAnchor: 'ac_in', strands: 2, arcLift: 24 },
  cn915: { fromAnchor: 'cn915', toAnchor: 'cn915', strands: 3, arcLift: 26 },
  cn502_503: { fromAnchor: 'cn502', toAnchor: 'cn502', strands: 8, ribbon: true, ribbonWidth: 26, arcLift: 16 },
  cn601: { fromAnchor: 'cn601', toAnchor: 'cn601', strands: 10, ribbon: true, ribbonWidth: 32, arcLift: 22 },
  cn731_735: { fromAnchor: 'cn731', toAnchor: 'cn731', strands: 6, ribbon: true, ribbonWidth: 20, arcLift: 36 },
  psu_to_esp: { fromAnchor: 'dc_5v_out', toAnchor: 'pwr_5v', strands: 2, arcLift: 22 },
  esp_i2s_dac: { fromAnchor: 'i2s_out', toAnchor: 'i2s_in', strands: 4, arcLift: 18 },
  dac_to_main: { fromAnchor: 'audio_out', toAnchor: 'game_in', strands: 3, arcLift: 28 },
  esp_bd3873: { fromAnchor: 'bd_ctrl', toAnchor: 'bd_sc_si', strands: 6, arcLift: 26 },
  esp_ps_relay: { fromAnchor: 'ps_relay', toAnchor: 'q901_ctrl', strands: 2, arcLift: 32 },
  esp_ir_rem: { fromAnchor: 'ir_tx', toAnchor: 'ir_rx', strands: 1, arcLift: 20 },
  dac_to_power: { fromAnchor: 'audio_out', toAnchor: 'cn503', strands: 3, arcLift: 34 },
  power_to_upc: { fromAnchor: 'spk_out', toAnchor: 'spk_in', strands: 3, arcLift: 26 },
};

export interface BuiltPulses {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  t: number;
  speed: number;
}

function getWorldAnchor(board: BuiltBoardInstance, anchorName: string): THREE.Vector3 {
  board.group.updateMatrixWorld(true);
  const obj = board.anchors.get(anchorName);
  const v = new THREE.Vector3();
  if (obj) {
    obj.getWorldPosition(v);
    return v;
  }
  board.group.getWorldPosition(v);
  v.y += 10;
  return v;
}

export function rebuildHarnesses(
  harnessGroup: THREE.Group,
  boards: Map<string, BuiltBoardInstance>,
  activeHarnesses: HarnessSpec[],
  selectedHarnessId: string | null
): BuiltPulses[] {
  // Dispose previous geometries & clear group
  while (harnessGroup.children.length > 0) {
    const child = harnessGroup.children[0] as THREE.Mesh;
    if (child.geometry) child.geometry.dispose();
    harnessGroup.remove(child);
  }

  // Hide all plugs first, then enable only plugs used by active harnesses
  boards.forEach((b) => b.plugs.forEach((p) => (p.visible = false)));

  const pulses: BuiltPulses[] = [];

  activeHarnesses.forEach((h, idx) => {
    const fromB = boards.get(h.from);
    const toB = boards.get(h.to);
    if (!fromB || !toB || !fromB.group.visible || !toB.group.visible) return;

    const cfg = HARNESS_ANCHORS[h.id] || { fromAnchor: 'default', toAnchor: 'default', strands: 2 };
    const plugA = fromB.plugs.get(cfg.fromAnchor);
    const plugB = toB.plugs.get(cfg.toAnchor);
    if (plugA) plugA.visible = true;
    if (plugB) plugB.visible = true;

    const pA = getWorldAnchor(fromB, cfg.fromAnchor);
    const pB = getWorldAnchor(toB, cfg.toAnchor);

    const dist = pA.distanceTo(pB);
    const lift = (cfg.arcLift ?? 22) + Math.min(40, dist * 0.14);

    const ctrl1 = pA.clone().lerp(pB, 0.28);
    ctrl1.y = Math.max(pA.y, pB.y) + lift;
    const ctrl2 = pA.clone().lerp(pB, 0.72);
    ctrl2.y = Math.max(pA.y, pB.y) + lift;

    const centerCurve = new THREE.CatmullRomCurve3([pA, ctrl1, ctrl2, pB]);
    const isSel = selectedHarnessId === h.id;
    const domainHex = DOMAIN_HEX[h.domain];

    if (cfg.ribbon) {
      // Flat FFC / Ribbon cable with individual conductor ridges & pin-1 red stripe
      const strands = cfg.strands;
      const spread = (cfg.ribbonWidth ?? 24) / Math.max(strands - 1, 1);
      const dir = new THREE.Vector3().subVectors(pB, pA).normalize();
      const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize();

      for (let st = 0; st < strands; st++) {
        const offset = (st - (strands - 1) / 2) * spread;
        const shift = side.clone().multiplyScalar(offset);
        const sCurve = new THREE.CatmullRomCurve3([
          pA.clone().add(shift),
          ctrl1.clone().add(shift),
          ctrl2.clone().add(shift),
          pB.clone().add(shift),
        ]);
        const wireCol = st === 0 ? 0xef4444 : 0xe4e3dc;
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(sCurve, 28, isSel ? 1.2 : 0.85, 6, false),
          new THREE.MeshStandardMaterial({
            color: wireCol,
            emissive: isSel ? domainHex : 0x000000,
            emissiveIntensity: isSel ? 0.45 : 0,
            roughness: 0.45,
          })
        );
        tube.castShadow = true;
        harnessGroup.add(tube);
      }
    } else {
      const strands = cfg.strands;
      const palette = STRAND_PALETTES[h.domain];
      const spread = 2.2;
      const dir = new THREE.Vector3().subVectors(pB, pA).normalize();
      const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize();

      for (let st = 0; st < strands; st++) {
        const offset = (st - (strands - 1) / 2) * spread;
        const shift = side.clone().multiplyScalar(offset);
        const sCurve = new THREE.CatmullRomCurve3([
          pA.clone().add(shift),
          ctrl1.clone().add(shift),
          ctrl2.clone().add(shift),
          pB.clone().add(shift),
        ]);
        const wireCol = palette[st % palette.length];
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(sCurve, 28, isSel ? 1.45 : 0.95, 7, false),
          new THREE.MeshStandardMaterial({
            color: wireCol,
            emissive: isSel ? domainHex : 0x000000,
            emissiveIntensity: isSel ? 0.5 : 0,
            roughness: 0.4,
            metalness: 0.1,
          })
        );
        tube.castShadow = true;
        harnessGroup.add(tube);
      }
    }

    // Signal flow pulse sphere
    const pulse = new THREE.Mesh(
      new THREE.SphereGeometry(isSel ? 4.2 : 2.8, 10, 10),
      new THREE.MeshBasicMaterial({ color: domainHex })
    );
    harnessGroup.add(pulse);
    pulses.push({
      mesh: pulse,
      curve: centerCurve,
      t: (idx * 0.17) % 1,
      speed: 0.0042 + (idx % 3) * 0.001,
    });
  });

  return pulses;
}
