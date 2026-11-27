/*
 * Sony HCD-RG22 (280 x 325 x 412 mm) physical chassis shell, rear panel,
 * CDM58F-K6 3-disc CD carousel & CWL43FF48 dual tape deck assembly.
 * All dimensions in millimetres.
 */
import * as THREE from 'three';
import { textCanvas } from './parts';

export interface ChassisAssembly {
  root: THREE.Group;
  shell: THREE.Group;
  mechanics: THREE.Group;
  compactOutline: THREE.LineSegments;
}

export function buildSonyChassis(): ChassisAssembly {
  const root = new THREE.Group();
  const shell = new THREE.Group();
  const mechanics = new THREE.Group();
  root.add(shell, mechanics);

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x383c44, roughness: 0.55, metalness: 0.78 });
  const darkAbs = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    roughness: 0.55,
    metalness: 0.1,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const glassTint = new THREE.MeshPhysicalMaterial({
    color: 0x101820,
    roughness: 0.12,
    metalness: 0.05,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const silverTrim = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.35, metalness: 0.85 });

  // Bottom steel chassis pan (280 x 325 mm, y = 0)
  const pan = new THREE.Mesh(new THREE.BoxGeometry(280, 3, 325), steelMat);
  pan.position.set(0, 1.5, 16);
  pan.receiveShadow = true;
  shell.add(pan);

  // 4 rubber isolation feet under chassis
  const footMat = new THREE.MeshStandardMaterial({ color: 0x121214, roughness: 0.85 });
  for (const [fx, fz] of [
    [-122, -128],
    [122, -128],
    [-122, 160],
    [122, 160],
  ]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(16, 18, 12, 20), footMat);
    foot.position.set(fx, -6, fz);
    shell.add(foot);
  }

  // Rear metal panel (with speaker spring clips, ventilation slots & AC cord grommet)
  const rear = new THREE.Mesh(
    new THREE.BoxGeometry(278, 310, 2.5),
    new THREE.MeshStandardMaterial({ color: 0x25282e, roughness: 0.6, metalness: 0.65, transparent: true, opacity: 0.45, depthWrite: false })
  );
  rear.position.set(0, 158, -146);
  shell.add(rear);

  // Speaker spring-clip terminal block on rear panel
  const spkBlock = new THREE.Mesh(new THREE.BoxGeometry(54, 24, 10), new THREE.MeshStandardMaterial({ color: 0x17181c, roughness: 0.5 }));
  spkBlock.position.set(84, 52, -148);
  shell.add(spkBlock);
  for (let i = 0; i < 4; i++) {
    const clip = new THREE.Mesh(
      new THREE.BoxGeometry(8, 10, 4),
      new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xdc2626 : 0x111113, roughness: 0.5 })
    );
    clip.position.set(66 + i * 12, 52, -153);
    shell.add(clip);
  }

  // Translucent chassis wireframe & side walls (280 x 325 x 340 mm body)
  const cage = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(280, 325, 340)),
    new THREE.LineBasicMaterial({ color: 0x7ee3ea, transparent: true, opacity: 0.16 })
  );
  cage.position.set(0, 162.5, 22);
  shell.add(cage);

  // Front fascia outline (silver/black Sony MHC-RG22 styling)
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(280, 325, 4), glassTint);
  frontGlass.position.set(0, 162.5, 190);
  shell.add(frontGlass);

  const cdBezel = new THREE.Mesh(new THREE.BoxGeometry(264, 34, 6), silverTrim);
  cdBezel.position.set(0, 286, 191);
  shell.add(cdBezel);
  const cdBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 20),
    new THREE.MeshBasicMaterial({
      map: textCanvas(['SONY MHC-RG22 · 3-CD', 'MP3 / GAME SYNC'], 420, 60, null, '#f2f2f0'),
      transparent: true,
    })
  );
  cdBadge.position.set(-40, 286, 195);
  shell.add(cdBadge);

  // --- Mechanical Decks (Removed in all Debloat levels 1, 2, 3) ---
  // CDM58F-K6 3-Disc Carousel Platform (top bay)
  const cdFrame = new THREE.Mesh(new THREE.BoxGeometry(246, 12, 210), darkAbs);
  cdFrame.position.set(0, 240, 46);
  mechanics.add(cdFrame);

  const platter = new THREE.Mesh(
    new THREE.CylinderGeometry(102, 102, 4, 48),
    new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.5, metalness: 0.25, transparent: true, opacity: 0.72 })
  );
  platter.position.set(0, 250, 46);
  mechanics.add(platter);

  // 3 iridescent CDs inside the 3-disc carousel
  const discMat = new THREE.MeshStandardMaterial({ color: 0xb0c4de, roughness: 0.14, metalness: 0.9 });
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.4;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(58, 58, 1.4, 32), discMat);
    disc.position.set(Math.cos(a) * 44, 253, 46 + Math.sin(a) * 44);
    mechanics.add(disc);
  }

  // KSM-213D Optical Pickup Assembly
  const ksm = new THREE.Mesh(new THREE.BoxGeometry(36, 14, 44), new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.4 }));
  ksm.position.set(12, 234, 18);
  mechanics.add(ksm);
  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.2, 2, 16),
    new THREE.MeshPhysicalMaterial({ color: 0x60a5fa, roughness: 0.08, transmission: 0.6 })
  );
  lens.position.set(12, 242, 18);
  mechanics.add(lens);

  // CWL43FF48 Dual Cassette Deck (lower-mid front bay)
  const tapeFrame = new THREE.Mesh(new THREE.BoxGeometry(226, 82, 76), darkAbs);
  tapeFrame.position.set(-4, 134, 126);
  mechanics.add(tapeFrame);
  for (const sx of [-58, 50]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(92, 58, 4), glassTint);
    door.position.set(sx, 134, 168);
    mechanics.add(door);
    for (const rx of [-18, 18]) {
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 6, 16), new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.5 }));
      reel.rotation.x = Math.PI / 2;
      reel.position.set(sx + rx, 134, 152);
      mechanics.add(reel);
    }
  }

  // Compact Downsizing Target Envelope (for Level 2 / 3)
  const compactOutline = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(236, 118, 236)),
    new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.45 })
  );
  compactOutline.position.set(0, 62, 12);
  compactOutline.visible = false;
  root.add(compactOutline);

  return { root, shell, mechanics, compactOutline };
}
