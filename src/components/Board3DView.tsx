import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Box,
  Cable,
  Eye,
  EyeOff,
  Layers,
  RotateCcw,
  Shield,
} from 'lucide-react';
import {
  BOARDS,
  HARNESSES,
  type BoardSpec,
  type HarnessSpec,
  type PathId,
  type SignalDomain,
} from '../data/rg22Data';
import {
  createAllBoards,
  isBoardVisibleInPath,
  type BuiltBoardInstance,
  type Upgrade3DRefs,
} from '../three/buildBoards';
import { buildSonyChassis, type ChassisAssembly } from '../three/chassis';
import {
  DOMAIN_HEX,
  rebuildHarnesses,
  type BuiltPulses,
} from '../three/harnesses';

interface Board3DViewProps {
  activePath: PathId;
  theme: 'dark' | 'light';
  enabledMods: string[];
  selectedBoardId: string | null;
  selectedHarnessId: string | null;
  onSelectBoard: (board: BoardSpec) => void;
  onSelectHarness: (harness: HarnessSpec) => void;
}

type LayoutMode = 'chassis' | 'exploded' | 'compact';

const DOMAIN_LABELS: Record<SignalDomain, string> = {
  power_ac: 'Energia AC / ±B',
  power_dc: 'DC 5 V Isolado',
  audio: 'Sinal Áudio',
  digital: 'Controle Serial / I2S',
  protection: 'Proteção / Relés',
};

export const Board3DView: React.FC<Board3DViewProps> = ({
  activePath,
  theme,
  enabledMods,
  selectedBoardId,
  selectedHarnessId,
  onSelectBoard,
  onSelectHarness,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('chassis');
  const [showGhostRemoved, setShowGhostRemoved] = useState(false);
  const [showChassis, setShowChassis] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<'overview' | 'power' | 'esp32' | 'top'>('overview');

  const sceneRef = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    boards: Map<string, BuiltBoardInstance>;
    upgrades: Upgrade3DRefs;
    chassis: ChassisAssembly;
    harnessGroup: THREE.Group;
    pulses: BuiltPulses[];
    targetPositions: Map<string, THREE.Vector3>;
    scene: THREE.Scene;
    benchMat: THREE.Mesh;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(theme === 'dark' ? 0x080808 : 0xeaeae6);

    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / Math.max(container.clientHeight, 1),
      2,
      3000
    );
    camera.position.set(350, 255, 370);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 80;
    controls.maxDistance = 1100;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 50, 10);

    const hemi = new THREE.HemisphereLight(0xf2f2f0, 0x18181b, 0.58);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.48);
    keyLight.position.set(350, 580, 380);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -280;
    keyLight.shadow.camera.right = 280;
    keyLight.shadow.camera.top = 280;
    keyLight.shadow.camera.bottom = -280;
    keyLight.shadow.camera.near = 50;
    keyLight.shadow.camera.far = 1400;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7ee3ea, 0.55);
    rimLight.position.set(-420, 240, -320);
    scene.add(rimLight);

    const benchMat = new THREE.Mesh(
      new THREE.PlaneGeometry(1400, 1400),
      new THREE.MeshStandardMaterial({
        color: theme === 'dark' ? 0x0d0e11 : 0xdcdcd6,
        roughness: 0.9,
        metalness: 0.04,
      })
    );
    benchMat.rotation.x = -Math.PI / 2;
    benchMat.position.y = -12;
    benchMat.receiveShadow = true;
    scene.add(benchMat);

    const grid = new THREE.GridHelper(900, 36, 0x35373d, 0x1d1f24);
    grid.position.y = -11.5;
    scene.add(grid);

    const chassis = buildSonyChassis();
    scene.add(chassis.root);

    const { boards, upgrades } = createAllBoards(BOARDS, theme === 'dark');
    const targetPositions = new Map<string, THREE.Vector3>();
    boards.forEach((b, id) => {
      scene.add(b.group);
      targetPositions.set(id, b.group.position.clone());
    });

    const harnessGroup = new THREE.Group();
    scene.add(harnessGroup);

    const stateObj = {
      camera,
      controls,
      boards,
      upgrades,
      chassis,
      harnessGroup,
      pulses: [] as BuiltPulses[],
      targetPositions,
      scene,
      benchMat,
    };
    sceneRef.current = stateObj;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const targets: THREE.Object3D[] = [];
      boards.forEach((b) => {
        if (b.group.visible) targets.push(b.group);
      });

      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData?.boardId) {
          obj = obj.parent;
        }
        const bid = obj?.userData?.boardId as string | undefined;
        if (bid) {
          const found = BOARDS.find((b) => b.id === bid);
          if (found) onSelectBoard(found);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();

      boards.forEach((b, id) => {
        const tgt = targetPositions.get(id);
        if (tgt) b.group.position.lerp(tgt, 0.14);
      });

      // Spin the 12V PWM cooling fan smoothly when active
      if (upgrades.fanGroup?.visible && upgrades.fanRotor) {
        upgrades.fanRotor.rotation.z -= 0.18;
      }

      stateObj.pulses.forEach((p) => {
        p.t = (p.t + p.speed) % 1;
        p.mesh.position.copy(p.curve.getPointAt(p.t));
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      pmrem.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const s = sceneRef.current;
    if (!s) return;
    s.scene.background = new THREE.Color(theme === 'dark' ? 0x080808 : 0xeaeae6);
    (s.benchMat.material as THREE.MeshStandardMaterial).color.setHex(theme === 'dark' ? 0x0d0e11 : 0xdcdcd6);
  }, [theme]);

  useEffect(() => {
    const s = sceneRef.current;
    if (!s) return;
    if (cameraPreset === 'overview') {
      s.camera.position.set(350, 255, 370);
      s.controls.target.set(0, 50, 10);
    } else if (cameraPreset === 'power') {
      s.camera.position.set(165, 135, 115);
      s.controls.target.set(10, 55, -80);
    } else if (cameraPreset === 'esp32') {
      s.camera.position.set(135, 145, 225);
      s.controls.target.set(25, 42, 62);
    } else if (cameraPreset === 'top') {
      s.camera.position.set(0, 560, 1);
      s.controls.target.set(0, 20, 10);
    }
    s.controls.update();
  }, [cameraPreset]);

  useEffect(() => {
    const s = sceneRef.current;
    if (!s) return;

    s.chassis.shell.visible = showChassis && layoutMode === 'chassis';
    s.chassis.mechanics.visible = showChassis && activePath === 'original' && layoutMode === 'chassis';
    s.chassis.compactOutline.visible = showChassis && layoutMode === 'compact' && activePath !== 'original';

    // Sync live 3D visual upgrades
    const hasFan = enabledMods.includes('pwm_thermal') && activePath !== 'original';
    const hasRecap = enabledMods.includes('recap_psu');
    const hasOpamp = enabledMods.includes('opamp_swap') && activePath !== 'level3';
    const hasStarGnd = enabledMods.includes('star_ground');

    if (s.upgrades.fanGroup) s.upgrades.fanGroup.visible = hasFan;
    if (s.upgrades.stockCapsGroup) s.upgrades.stockCapsGroup.visible = !hasRecap;
    if (s.upgrades.recapGroup) s.upgrades.recapGroup.visible = hasRecap;
    if (s.upgrades.opampUpgradeGroup) s.upgrades.opampUpgradeGroup.visible = hasOpamp;

    BOARDS.forEach((spec) => {
      const inst = s.boards.get(spec.id);
      if (!inst) return;

      const isActive = isBoardVisibleInPath(spec, activePath);
      const isRemoved = !isActive && spec.zone !== 'Modernização ESP32';

      inst.group.visible = isActive || (isRemoved && showGhostRemoved);
      inst.label.visible = showLabels && isActive;

      const pose =
        layoutMode === 'exploded'
          ? inst.poses.exploded
          : layoutMode === 'compact' && activePath !== 'original'
          ? inst.poses.compact
          : inst.poses.chassis;

      inst.group.position.set(...pose.pos);
      inst.group.rotation.set(...pose.rot);
      s.targetPositions.set(spec.id, new THREE.Vector3(...pose.pos));

      const isSelected = selectedBoardId === spec.id;
      inst.group.traverse((child) => {
        if (child === inst.label) return;
        if ((child as THREE.Mesh).isMesh) {
          const mats = Array.isArray((child as THREE.Mesh).material)
            ? ((child as THREE.Mesh).material as THREE.MeshStandardMaterial[])
            : [(child as THREE.Mesh).material as THREE.MeshStandardMaterial];
          mats.forEach((mat) => {
            if (!mat || !('opacity' in mat)) return;
            if ('transmission' in mat && (mat as THREE.MeshPhysicalMaterial).transmission > 0) return;
            mat.transparent = isRemoved || mat.map !== null;
            mat.opacity = isRemoved ? 0.14 : 1;
            if ('emissive' in mat && mat.emissive && !mat.emissiveMap) {
              mat.emissive.setHex(isSelected ? 0x7ee3ea : 0x000000);
              mat.emissiveIntensity = isSelected ? 0.22 : 0;
            }
          });
        }
      });
    });

    const activeHarnesses = HARNESSES.filter((h) => h.activePaths.includes(activePath));
    s.pulses = rebuildHarnesses(s.harnessGroup, s.boards, activeHarnesses, selectedHarnessId, hasStarGnd);
  }, [activePath, layoutMode, showGhostRemoved, showChassis, showLabels, selectedBoardId, selectedHarnessId, enabledMods]);

  const activeHarnesses = HARNESSES.filter((h) => h.activePaths.includes(activePath));

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

      {/* Top-Left Controls HUD */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 14,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          zIndex: 10,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            gap: 2,
            padding: 4,
            borderRadius: 'var(--radius-md)',
            background: 'var(--material-panel)',
            backdropFilter: 'blur(20px)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {(
            [
              ['chassis', 'Chassi'],
              ['exploded', 'Explodida'],
              ['compact', 'Compacto'],
            ] as [LayoutMode, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setLayoutMode(id)}
              style={{
                height: 28,
                padding: '0 10px',
                borderRadius: 8,
                fontSize: 11.5,
                fontWeight: layoutMode === id ? 600 : 500,
                background: layoutMode === id ? 'var(--accent-soft)' : 'transparent',
                color: layoutMode === id ? 'var(--accent)' : 'var(--text-secondary)',
                border: layoutMode === id ? '1px solid var(--accent-border)' : '1px solid transparent',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div
          style={{
            display: 'inline-flex',
            gap: 2,
            padding: 4,
            borderRadius: 'var(--radius-md)',
            background: 'var(--material-panel)',
            backdropFilter: 'blur(20px)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {(
            [
              ['overview', 'Geral'],
              ['power', 'STK + Fonte'],
              ['esp32', 'ESP32 + BD3873'],
              ['top', 'Topo'],
            ] as ['overview' | 'power' | 'esp32' | 'top', string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setCameraPreset(id)}
              style={{
                height: 28,
                padding: '0 10px',
                borderRadius: 8,
                fontSize: 11.5,
                fontWeight: cameraPreset === id ? 600 : 500,
                background: cameraPreset === id ? 'var(--material-pill-hover)' : 'transparent',
                color: cameraPreset === id ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          onClick={() => setShowChassis((v) => !v)}
          style={{
            height: 36,
            padding: '0 12px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--material-panel)',
            backdropFilter: 'blur(20px)',
            border: '1px solid var(--border-subtle)',
            fontSize: 11.5,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            color: showChassis ? 'var(--accent)' : 'var(--text-secondary)',
          }}
        >
          <Shield size={14} />
          Gabinete
        </button>

        <button
          onClick={() => setShowGhostRemoved((v) => !v)}
          style={{
            height: 36,
            padding: '0 12px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--material-panel)',
            backdropFilter: 'blur(20px)',
            border: '1px solid var(--border-subtle)',
            fontSize: 11.5,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            color: showGhostRemoved ? 'var(--text-primary)' : 'var(--text-secondary)',
          }}
        >
          {showGhostRemoved ? <Eye size={14} /> : <EyeOff size={14} />}
          Removidas
        </button>

        <button
          onClick={() => setShowLabels((v) => !v)}
          style={{
            height: 36,
            padding: '0 12px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--material-panel)',
            backdropFilter: 'blur(20px)',
            border: '1px solid var(--border-subtle)',
            fontSize: 11.5,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            color: showLabels ? 'var(--accent)' : 'var(--text-secondary)',
          }}
        >
          <Layers size={14} />
          Rótulos
        </button>

        <button
          onClick={() => setCameraPreset('overview')}
          className="icon-btn"
          title="Resetar câmera"
          aria-label="Resetar câmera"
        >
          <RotateCcw size={14} />
        </button>
      </div>

      {/* Bottom-Left Active Harnesses Drawer */}
      <div
        style={{
          position: 'absolute',
          bottom: 14,
          left: 14,
          width: 316,
          maxHeight: 220,
          overflowY: 'auto',
          padding: 12,
          borderRadius: 'var(--radius-md)',
          background: 'var(--material-panel)',
          backdropFilter: 'blur(22px)',
          border: '1px solid var(--border-subtle)',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="inspector-section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Cable size={12} /> Fios &amp; Conectores Exatos ({activeHarnesses.length})
          </span>
          <span style={{ fontSize: 10.5, color: 'var(--text-tertiary)' }}>Clique p/ focar</span>
        </div>

        {activeHarnesses.map((h) => {
          const hexStr = `#${DOMAIN_HEX[h.domain].toString(16).padStart(6, '0')}`;
          const active = selectedHarnessId === h.id;
          return (
            <button
              key={h.id}
              onClick={() => onSelectHarness(h)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 8px',
                borderRadius: 8,
                textAlign: 'left',
                background: active ? 'var(--accent-soft)' : 'var(--material-pill)',
                border: `1px solid ${active ? 'var(--accent-border)' : 'transparent'}`,
                fontSize: 11.5,
              }}
            >
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: hexStr, flexShrink: 0 }} />
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {h.label}
              </span>
              <span className="mono" style={{ fontSize: 10, color: 'var(--text-secondary)' }}>
                {h.pins}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom-Right Signal Color Legend */}
      <div
        style={{
          position: 'absolute',
          bottom: 14,
          right: 14,
          padding: '10px 12px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--material-panel)',
          backdropFilter: 'blur(20px)',
          border: '1px solid var(--border-subtle)',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          gap: 5,
          fontSize: 11,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', marginBottom: 2 }}>
          <Box size={12} /> 3D Reativo aos Upgrades · Escala mm
        </div>
        {(Object.keys(DOMAIN_LABELS) as SignalDomain[]).map((d) => (
          <div key={d} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: `#${DOMAIN_HEX[d].toString(16).padStart(6, '0')}` }} />
            <span style={{ color: 'var(--text-secondary)' }}>{DOMAIN_LABELS[d]}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
