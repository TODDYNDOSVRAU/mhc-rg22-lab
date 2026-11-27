/*
 * Exact pin-count connector-to-connector 3D harnesses + Star Ground 3D bus:
 * Every connector (CN502 13P, CN503 13P, CN601 30P, CN662 13P, CN731 16P FFC,
 * CN735 10P, CN915 3P, I2S 4P, BD3873FS SC/SI 2P, Relays 4P, Q901 2P, UPC1237 3P)
 * routes exact strands directly between matching physical pin headers.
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
  protection: [0xef4444, 0xf59e0b, 0x7ee3ea, 0x18181b],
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
  ac_sub_trans: { fromAnchor: 'ac_out', toAnchor: 'ac_in', strands: 2, arcLift: 20 },
  cn915: { fromAnchor: 'cn915', toAnchor: 'cn915', strands: 3, arcLift: 24 },
  cn502: { fromAnchor: 'cn502', toAnchor: 'cn502', strands: 13, ribbon: true, ribbonWidth: 30, arcLift: 14 },
  cn503: { fromAnchor: 'cn503', toAnchor: 'cn503', strands: 13, ribbon: true, ribbonWidth: 30, arcLift: 14 },
  cn601: { fromAnchor: 'cn601', toAnchor: 'cn601', strands: 15, ribbon: true, ribbonWidth: 42, arcLift: 20 },
  cn662: { fromAnchor: 'cn662', toAnchor: 'cn662', strands: 13, ribbon: true, ribbonWidth: 26, arcLift: 14 },
  cn731: { fromAnchor: 'cn731', toAnchor: 'cn731', strands: 16, ribbon: true, ribbonWidth: 20, arcLift: 32 },
  cn735: { fromAnchor: 'cn735', toAnchor: 'cn735', strands: 10, ribbon: true, ribbonWidth: 22, arcLift: 28 },
  psu_to_esp: { fromAnchor: 'dc_5v_out', toAnchor: 'pwr_5v', strands: 2, arcLift: 20 },
  esp_i2s_dac: { fromAnchor: 'i2s_out', toAnchor: 'i2s_in', strands: 4, arcLift: 16 },
  dac_to_main: { fromAnchor: 'audio_out', toAnchor: 'game_in', strands: 3, arcLift: 24 },
  esp_bd_scsi: { fromAnchor: 'bd_scsi', toAnchor: 'bd_sc_si', strands: 2, arcLift: 24 },
  esp_relays: { fromAnchor: 'relays_out', toAnchor: 'ctrl_tap', strands: 4, arcLift: 28 },
  esp_ps_relay: { fromAnchor: 'ps_relay', toAnchor: 'q901_ctrl', strands: 2, arcLift: 32 },
  esp_ir_rem: { fromAnchor: 'ir_tx', toAnchor: 'ir_rx', strands: 1, arcLift: 18 },
  dac_to_power: { fromAnchor: 'audio_out', toAnchor: 'cn502', strands: 4, arcLift: 34 },
  power_to_upc: { fromAnchor: 'spk_out', toAnchor: 'spk_in', strands: 3, arcLift: 24 },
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
  selectedHarnessId: string | null,
  starGroundEnabled: boolean
): BuiltPulses[] {
  while (harnessGroup.children.length > 0) {
    const child = harnessGroup.children[0] as THREE.Mesh;
    if (child.geometry) child.geometry.dispose();
    harnessGroup.remove(child);
  }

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
    const lift = (cfg.arcLift ?? 20) + Math.min(36, dist * 0.12);

    const ctrl1 = pA.clone().lerp(pB, 0.28);
    ctrl1.y = Math.max(pA.y, pB.y) + lift;
    const ctrl2 = pA.clone().lerp(pB, 0.72);
    ctrl2.y = Math.max(pA.y, pB.y) + lift;

    const centerCurve = new THREE.CatmullRomCurve3([pA, ctrl1, ctrl2, pB]);
    const isSel = selectedHarnessId === h.id;
    const domainHex = DOMAIN_HEX[h.domain];

    const dir = new THREE.Vector3().subVectors(pB, pA).normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x).normalize();

    if (cfg.ribbon) {
      const strands = cfg.strands;
      const spread = (cfg.ribbonWidth ?? 26) / Math.max(strands - 1, 1);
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
          new THREE.TubeGeometry(sCurve, 24, isSel ? 0.95 : 0.65, 5, false),
          new THREE.MeshStandardMaterial({
            color: wireCol,
            emissive: isSel ? domainHex : 0x000000,
            emissiveIntensity: isSel ? 0.45 : 0,
            roughness: 0.45,
          })
        );
        harnessGroup.add(tube);
      }
    } else {
      const strands = cfg.strands;
      const palette = STRAND_PALETTES[h.domain];
      const spread = 2.0;
      for (let st = 0; st < strands; st++) {
        const offset = (st - (strands - 1) / 2) * spread;
        const shift = side.clone().multiplyScalar(offset);
        const sCurve = new THREE.CatmullRomCurve3([
          pA.clone().add(shift),
          ctrl1.clone().add(shift),
          ctrl2.clone().add(shift),
          pB.clone().add(shift),
        ]);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(sCurve, 26, isSel ? 1.45 : 0.95, 7, false),
          new THREE.MeshStandardMaterial({
            color: palette[st % palette.length],
            emissive: isSel ? domainHex : 0x000000,
            emissiveIntensity: isSel ? 0.5 : 0,
            roughness: 0.38,
            metalness: 0.12,
          })
        );
        tube.castShadow = true;
        harnessGroup.add(tube);
      }
    }

    const pulse = new THREE.Mesh(
      new THREE.SphereGeometry(isSel ? 4.2 : 2.6, 10, 10),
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

  // --- Dynamic 3D Star Ground Bus (14 AWG Gold/Black) when star_ground upgrade is active ---
  if (starGroundEnabled) {
    const powerB = boards.get('power');
    const transB = boards.get('trans');
    const mainB = boards.get('main');
    const psuB = boards.get('psu5v');

    if (powerB && powerB.group.visible) {
      const hubPt = getWorldAnchor(powerB, 'star_gnd');
      const hubNode = new THREE.Mesh(
        new THREE.CylinderGeometry(4.5, 4.5, 4, 16),
        new THREE.MeshStandardMaterial({ color: 0xd4ad4a, roughness: 0.22, metalness: 0.95 })
      );
      hubNode.position.copy(hubPt);
      harnessGroup.add(hubNode);

      const starTargets: [BuiltBoardInstance | undefined, string][] = [
        [transB, 'star_ct'],
        [mainB, 'star_agnd'],
        [psuB, 'star_5v'],
      ];

      const gndMat = new THREE.MeshStandardMaterial({
        color: 0xd4ad4a,
        emissive: 0xd4ad4a,
        emissiveIntensity: 0.2,
        roughness: 0.3,
        metalness: 0.85,
      });

      starTargets.forEach(([b, anch]) => {
        if (!b || !b.group.visible) return;
        const tgt = getWorldAnchor(b, anch);
        const mid = hubPt.clone().lerp(tgt, 0.5);
        mid.y = Math.min(hubPt.y, tgt.y) + 8;
        const curve = new THREE.CatmullRomCurve3([hubPt, mid, tgt]);
        const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 1.75, 8, false), gndMat);
        harnessGroup.add(wire);
      });
    }
  }

  return pulses;
}
