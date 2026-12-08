import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { buildStaticColliderBVH } from '../../../engine/physics/bvhCollider';
import {
  GasStationNpcAdapter,
  type RemoteAvatarState,
} from '../../../engine/multiplayer/presenceAdapter';
import { AvatarMesh } from '../../AvatarMesh';
import { PlayerController, type PortalAnchor } from '../../PlayerController';
import { ModelAsset } from '../../components/ModelAsset';
import { CasinoTable3D } from '../../components/CasinoTable3D';
import {
  F1_GAMES,
  GAS_STATION_FLOOR_Y,
  GAS_STATION_PLACEMENTS,
  type VenueGamePlacement,
} from '../../../data/f1Games';
import {
  createF1SlotScreenAtlas,
  getCasinoSignageTextures,
} from '../../materials/casinoTextures';
import {
  GAS_STATION_COLLIDERS,
  classifyGasStationZone,
  getGasStationGroundY,
} from './gasStationColliders';
import { useWorldStore } from '../../../store/worldStore';
import { worldAudio } from '../../../engine/audio/worldAudio';
import { assetUrl, DRACO_DECODER_PATH } from '../../../utils/assetUrl';

const GAS_STATION_SPAWN: [number, number, number] = [1.6, 0.03, 3.6];
const GAS_STATION_VAULT_ANCHOR: [number, number] = [5.05, -4.08];
const GAS_STATION_DOOR_ANCHOR: [number, number] = [1.6, -1.46];

const VIP_PARLOR_PORTAL: PortalAnchor = {
  id: 'portal-vip-parlor',
  position: [6.25, -7.75],
  label: 'VIP Game Room Parlor',
  sublabel: '[E] / Click — Enter Back-Room 27-Game Casino Parlor',
  targetVenue: 'game-room',
};

const DOOR_LEAF_PREFIXES = [
  'AutoSlidingDoorLeaf',
  'Entrance glass',
  'Door lower kickplate',
  'Entrance cross rail',
  'Entrance vertical stile',
  'Entrance pull handle',
  'Hours on entrance',
];

function makeSlotAtlasPlane(
  w: number,
  h: number,
  slotIndex: number,
  totalSlots: number,
  vMin: number,
  vMax: number
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(w, h);
  const uMin = slotIndex / totalSlots + 0.004;
  const uMax = (slotIndex + 1) / totalSlots - 0.004;
  const uv = geo.attributes.uv;
  uv.setXY(0, uMin, vMax);
  uv.setXY(1, uMax, vMax);
  uv.setXY(2, uMin, vMin);
  uv.setXY(3, uMax, vMin);
  uv.needsUpdate = true;
  return geo;
}

/**
 * Loads tobitoxgs-v2.glb (merged & Draco-optimized gas_station.glb), strips any physical
 * transmission passes that conflict with postprocessing Bloom, restores fluorescent/neon lighting,
 * and animates the glass entrance door sliding open as the player approaches!
 */
function GasStationBuildingModel() {
  const gltf = useGLTF(assetUrl('models/venue/gas_station.glb'), DRACO_DECODER_PATH);

  const { sceneClone, doorNodes } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const slidingLeafEntries: { obj: THREE.Object3D; baseX: number }[] = [];

    clone.traverse((obj) => {
      const name = obj.name || '';

      if (DOOR_LEAF_PREFIXES.some((prefix) => name.startsWith(prefix))) {
        slidingLeafEntries.push({ obj, baseX: obj.position.x });
      }

      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.receiveShadow = true;
        mesh.castShadow = false;

        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const updated = mats.map((m) => {
            const cm = m.clone();
            const matLow = (cm.name || '').toLowerCase();

            // Defense-in-depth: strip KHR_materials_transmission so EffectComposer never blanks
            if (cm instanceof THREE.MeshPhysicalMaterial && cm.transmission > 0) {
              cm.transmission = 0;
              cm.thickness = 0;
              cm.transparent = true;
              cm.opacity = 0.24;
              cm.roughness = 0.1;
              cm.depthWrite = false;
            }

            if (cm instanceof THREE.MeshStandardMaterial) {
              if (matLow.includes('storefront glass')) {
                cm.transparent = true;
                cm.opacity = 0.24;
                cm.roughness = 0.1;
                cm.depthWrite = false;
              } else if (matLow.includes('fluorescent')) {
                cm.color.set('#fffbeb');
                cm.emissive.set('#fef3c7');
                cm.emissiveIntensity = 2.4;
              } else if (matLow.includes('hero_brand_atlas')) {
                cm.emissive.set('#fde68a');
                cm.emissiveIntensity = 0.25;
              }
            }
            return cm;
          });
          mesh.material = Array.isArray(mesh.material) ? updated : updated[0];
        }
      }
    });

    return { sceneClone: clone, doorNodes: slidingLeafEntries };
  }, [gltf.scene]);

  useFrame(() => {
    const ratio = useWorldStore.getState().doorOpenRatio;
    const slideX = ratio * 1.42;
    for (const entry of doorNodes) {
      entry.obj.position.x = entry.baseX + slideX;
    }
  });

  return <primitive object={sceneClone} />;
}

function GasStationSlotCabinet({
  placement,
  atlasTexture,
  totalSlots,
}: {
  placement: VenueGamePlacement;
  atlasTexture: THREE.CanvasTexture;
  totalSlots: number;
}) {
  const def = F1_GAMES[placement.gameId];
  const setActiveInteraction = useWorldStore((s) => s.setActiveInteraction);
  const hoveredTarget = useWorldStore((s) => s.hoveredTarget);
  const [pointerHover, setPointerHover] = useState(false);

  const isHighlighted = pointerHover || hoveredTarget?.id === placement.id;

  const upperGeo = useMemo(
    () => makeSlotAtlasPlane(0.55, 0.42, def.slotIndex, totalSlots, 0.59, 0.99),
    [def.slotIndex, totalSlots]
  );
  const lowerGeo = useMemo(
    () => makeSlotAtlasPlane(0.55, 0.56, def.slotIndex, totalSlots, 0.01, 0.57),
    [def.slotIndex, totalSlots]
  );

  const applyThemeMaterials = useCallback(
    (mat: THREE.MeshStandardMaterial) => {
      if (mat.name === 'Mat_CabBody') {
        mat.color.set(def.cabinetBodyHex);
      } else if (mat.name === 'Mat_TrimAccent') {
        mat.color.set(def.accentHex);
        mat.emissive.set(def.accentHex);
        mat.emissiveIntensity = isHighlighted ? 2.6 : 1.6;
      } else if (mat.name === 'Mat_TopperGlow') {
        mat.color.set(def.secondaryHex);
        mat.emissive.set(def.secondaryHex);
        mat.emissiveIntensity = isHighlighted ? 2.4 : 1.5;
      } else if (mat.name === 'Mat_SpinBtn') {
        mat.emissiveIntensity = isHighlighted ? 2.6 : 1.7;
      }
    },
    [def.cabinetBodyHex, def.accentHex, def.secondaryHex, isHighlighted]
  );

  const handleOpen = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    worldAudio.play('openGame');
    setActiveInteraction({
      type: 'game',
      placementId: placement.id,
      gameId: placement.gameId,
    });
  };

  return (
    <group
      position={placement.position}
      rotation={[0, placement.rotationY, 0]}
      onClick={handleOpen}
      onPointerOver={(e) => {
        e.stopPropagation();
        setPointerHover(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setPointerHover(false);
        document.body.style.cursor = 'auto';
      }}
    >
      <ModelAsset
        url="/models/hero/hero_slot_cabinet.glb"
        groundToFloor
        onMaterial={applyThemeMaterials}
      />

      {/* Upper Live F1 Artwork Screen */}
      <mesh geometry={upperGeo} position={[0, 1.56, 0.256]}>
        <meshStandardMaterial
          map={atlasTexture}
          emissive="#ffffff"
          emissiveMap={atlasTexture}
          emissiveIntensity={isHighlighted ? 1.25 : 0.92}
          roughness={0.16}
        />
      </mesh>

      {/* Lower Animated Reel Preview Screen */}
      <mesh geometry={lowerGeo} position={[0, 1.01, 0.256]}>
        <meshStandardMaterial
          map={atlasTexture}
          emissive="#ffffff"
          emissiveMap={atlasTexture}
          emissiveIntensity={isHighlighted ? 1.3 : 0.98}
          roughness={0.15}
        />
      </mesh>

      {/* Poly Haven Chrome & Padded Swivel Casino Stool */}
      <ModelAsset
        url="/models/polyhaven/bar_chair_round_01.glb"
        position={[0, 0, 0.92]}
        targetHeight={0.78}
        groundToFloor
      />

      {/* Selection Ring on Floor */}
      {isHighlighted && (
        <mesh position={[0, 0.015, 0.42]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.46, 0.56, 28]} />
          <meshBasicMaterial color={def.accentHex} />
        </mesh>
      )}
    </group>
  );
}

function GasStationNpcs() {
  const [npcs, setNpcs] = useState<RemoteAvatarState[]>([]);

  useEffect(() => {
    const adapter = new GasStationNpcAdapter();
    const unsub = adapter.subscribe(setNpcs);
    return () => {
      unsub();
      adapter.dispose();
    };
  }, []);

  return (
    <>
      {npcs.map((npc) => (
        <AvatarMesh
          key={npc.id}
          name={npc.name}
          role={npc.role}
          variant={npc.variant}
          position={[npc.x, npc.y, npc.z]}
          yaw={npc.yaw}
          animState={npc.animState}
          jacketColor={npc.jacketColor}
          showLabel
        />
      ))}
    </>
  );
}

/**
 * Tier 1 Playable 3D Gas Station Casino built around the real tobitoxgs-v2.glb station:
 * - Auto-opening glass entrance door
 * - Restored interior fluorescents & vibrant neon casino glow
 * - ALL 9 intact F1 Pop-Up Casino games (6 live-art video slots + Blackjack + Grid Dice + Ritual Dice)
 * - Cashier & Your Vault counter + Glowing Back-Room VIP Portal Door straight into Tier 2 Parlor
 */
export function GasStationScene() {
  const colliderMesh = useMemo(() => buildStaticColliderBVH(GAS_STATION_COLLIDERS), []);
  const slotAtlas = useMemo(() => createF1SlotScreenAtlas(), []);
  const signage = useMemo(() => getCasinoSignageTextures(), []);
  const setActiveInteraction = useWorldStore((s) => s.setActiveInteraction);
  const setActiveVenue = useWorldStore((s) => s.setActiveVenue);
  const hoveredTarget = useWorldStore((s) => s.hoveredTarget);
  const lastAtlasDrawRef = useRef(0);

  useEffect(() => {
    return () => {
      colliderMesh.geometry.dispose();
      (colliderMesh.material as { dispose?: () => void }).dispose?.();
    };
  }, [colliderMesh]);

  useFrame(({ clock }) => {
    if (useWorldStore.getState().activeInteraction?.type === 'game') return;
    const now = clock.elapsedTime;
    if (now - lastAtlasDrawRef.current > 0.12) {
      lastAtlasDrawRef.current = now;
      slotAtlas.draw(now);
    }
  });

  const slotPlacements = useMemo(
    () => GAS_STATION_PLACEMENTS.filter((p) => F1_GAMES[p.gameId].category === 'slot'),
    []
  );
  const tablePlacements = useMemo(
    () => GAS_STATION_PLACEMENTS.filter((p) => F1_GAMES[p.gameId].category === 'table'),
    []
  );

  const portalHighlighted = hoveredTarget?.id === VIP_PARLOR_PORTAL.id;
  const vaultHighlighted = hoveredTarget?.id === 'cashier-vault';

  return (
    <group name="GasStationCasinoWorld">
      <primitive object={colliderMesh} />

      {/* Outer Twilight Highway Surround Plane */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[140, 140]} />
        <meshStandardMaterial color="#0b0f1d" roughness={0.95} />
      </mesh>

      {/* Real High-Detail Gas Station 3D Model (tobitoxgs-v2.glb optimized) */}
      <GasStationBuildingModel />

      {/* === RESTORED NEON CASINO LIGHTING & SIGNAGE === */}
      {/* Bright Interior Ceiling Fill Lights (restoring the darkened station into an inviting 24/7 casino) */}
      <pointLight position={[3.6, 3.35, -5.6]} intensity={24} distance={14} decay={1.5} color="#fff7ed" />
      <pointLight position={[-2.6, 3.35, -3.5]} intensity={20} distance={12} decay={1.5} color="#e0f2fe" />
      <pointLight position={[7.6, 3.2, -3.5]} intensity={16} distance={9} decay={1.6} color="#f0abfc" />
      <pointLight position={[4.4, 2.9, -5.35]} intensity={12} distance={7} decay={1.6} color="#6ee7b7" />
      <pointLight position={[-3.0, 2.8, -3.15]} intensity={11} distance={7} decay={1.6} color="#f43f5e" />

      {/* Fuel Canopy & Forecourt Illuminators */}
      <pointLight position={[-1.4, 4.35, 3.9]} intensity={32} distance={18} decay={1.4} color="#e0f2fe" />
      <pointLight position={[1.6, 3.5, 0.2]} intensity={18} distance={10} decay={1.5} color="#fde68a" />
      <pointLight position={[-10.4, 7.2, 7.6]} intensity={20} distance={14} decay={1.5} color="#fbbf24" />

      {/* Vibrant Neon Trim Strips along Storefront Fascia & Canopy Rim */}
      <mesh position={[1.5, 3.24, -1.22]}>
        <boxGeometry args={[15.5, 0.08, 0.08]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2.0} />
      </mesh>
      <mesh position={[1.5, 4.04, -1.22]}>
        <boxGeometry args={[15.5, 0.07, 0.07]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.9} />
      </mesh>
      <mesh position={[-1.1, 4.62, 7.04]}>
        <boxGeometry args={[13.6, 0.09, 0.09]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={2.1} />
      </mesh>
      <mesh position={[-1.1, 4.86, 7.04]}>
        <boxGeometry args={[13.6, 0.07, 0.07]} />
        <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={1.9} />
      </mesh>

      {/* Glowing Entrance Welcome Arch over Auto-Sliding Glass Door */}
      <mesh position={[1.6, 3.16, -1.28]}>
        <boxGeometry args={[2.1, 0.08, 0.1]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={2.2} />
      </mesh>

      {/* Casino Carpet Runners inside the Gas Station Gaming Zones (seated cleanly on Y=0.24 floor) */}
      <mesh position={[4.2, GAS_STATION_FLOOR_Y + 0.008, -5.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[6.4, 4.1]} />
        <meshStandardMaterial map={signage.casinoCarpet} roughness={0.84} />
      </mesh>
      <mesh position={[-3.0, GAS_STATION_FLOOR_Y + 0.008, -3.15]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[5.8, 2.3]} />
        <meshStandardMaterial map={signage.casinoCarpet} roughness={0.84} />
      </mesh>

      {/* Overhead Neon Banner above the North Slot Bank */}
      <group position={[3.1, 2.95, -7.88]}>
        <mesh>
          <boxGeometry args={[4.4, 0.86, 0.1]} />
          <meshStandardMaterial color="#090d1b" roughness={0.35} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.06]}>
          <planeGeometry args={[4.25, 0.74]} />
          <meshStandardMaterial
            map={signage.gasCasinoBanner}
            emissive="#ffffff"
            emissiveMap={signage.gasCasinoBanner}
            emissiveIntensity={1.1}
          />
        </mesh>
      </group>

      {/* Interactive Cashier & Your Vault Counter Click Zone + Neon Header */}
      <group
        position={[5.05, GAS_STATION_FLOOR_Y, -3.14]}
        onClick={(e) => {
          e.stopPropagation();
          worldAudio.play('vault');
          setActiveInteraction({ type: 'vault' });
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[0, 0.9, 0]} visible={false}>
          <boxGeometry args={[3.2, 1.8, 1.2]} />
          <meshBasicMaterial />
        </mesh>
        <mesh position={[0, 2.48, 0]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[2.6, 0.62]} />
          <meshStandardMaterial
            map={signage.cashierVaultSign}
            emissive="#ffffff"
            emissiveMap={signage.cashierVaultSign}
            emissiveIntensity={vaultHighlighted ? 1.5 : 1.0}
          />
        </mesh>
        <mesh position={[0, 2.48, 0.02]}>
          <planeGeometry args={[2.6, 0.62]} />
          <meshStandardMaterial
            map={signage.cashierVaultSign}
            emissive="#ffffff"
            emissiveMap={signage.cashierVaultSign}
            emissiveIntensity={vaultHighlighted ? 1.5 : 1.0}
          />
        </mesh>
        {vaultHighlighted && (
          <mesh position={[0, 0.02, -0.95]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.55, 0.68, 28]} />
            <meshBasicMaterial color="#34d399" />
          </mesh>
        )}
      </group>

      {/* Glowing Back-Room VIP Game Room Portal Door (X = 6.25, Z = -7.96) */}
      <group
        position={[6.25, GAS_STATION_FLOOR_Y, -7.94]}
        onClick={(e) => {
          e.stopPropagation();
          worldAudio.play('portal');
          setActiveVenue('game-room');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Neon Purple/Gold Archway Trim */}
        <mesh position={[-0.6, 1.16, 0.06]}>
          <boxGeometry args={[0.08, 2.32, 0.1]} />
          <meshStandardMaterial
            color="#a855f7"
            emissive="#a855f7"
            emissiveIntensity={portalHighlighted ? 3.0 : 1.9}
          />
        </mesh>
        <mesh position={[0.6, 1.16, 0.06]}>
          <boxGeometry args={[0.08, 2.32, 0.1]} />
          <meshStandardMaterial
            color="#a855f7"
            emissive="#a855f7"
            emissiveIntensity={portalHighlighted ? 3.0 : 1.9}
          />
        </mesh>
        <mesh position={[0, 2.34, 0.06]}>
          <boxGeometry args={[1.28, 0.09, 0.1]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#fbbf24"
            emissiveIntensity={portalHighlighted ? 3.0 : 2.0}
          />
        </mesh>
        {/* Glowing Transom Sign */}
        <mesh position={[0, 2.74, 0.08]}>
          <planeGeometry args={[2.1, 0.56]} />
          <meshStandardMaterial
            map={signage.vipPortalSign}
            emissive="#ffffff"
            emissiveMap={signage.vipPortalSign}
            emissiveIntensity={portalHighlighted ? 1.55 : 1.15}
          />
        </mesh>
        {/* Shimmering Portal Door Glow Overlay */}
        <mesh position={[0, 1.15, 0.04]}>
          <planeGeometry args={[1.08, 2.22]} />
          <meshStandardMaterial
            color="#4c1d95"
            emissive="#9333ea"
            emissiveIntensity={portalHighlighted ? 1.6 : 0.75}
            transparent
            opacity={0.42}
          />
        </mesh>
        <pointLight position={[0, 1.9, 0.75]} intensity={10} distance={5} color="#c084fc" />
        {portalHighlighted && (
          <mesh position={[0, 0.02, 0.65]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.52, 0.65, 28]} />
            <meshBasicMaterial color="#c084fc" />
          </mesh>
        )}
      </group>

      {/* === ALL 6 INTACT F1 POP-UP CASINO SLOT CABINETS === */}
      {slotPlacements.map((p) => (
        <GasStationSlotCabinet
          key={p.id}
          placement={p}
          atlasTexture={slotAtlas.texture}
          totalSlots={slotAtlas.numCols}
        />
      ))}

      {/* === ALL 3 INTACT F1 TABLE & 3D DICE GAMES === */}
      {tablePlacements.map((p) => (
        <CasinoTable3D key={p.id} placement={p} />
      ))}

      {/* Hero Parked Muscle Coupe on East Forecourt */}
      <ModelAsset
        url="/models/hero/hero_muscle_car.glb"
        position={[8.6, 0.03, 4.3]}
        rotation={[0, -0.18, 0]}
        groundToFloor
      />

      {/* Skeletal-Rigged NPCs */}
      <GasStationNpcs />

      {/* Walkable BVH Player Controller */}
      <PlayerController
        colliderMesh={colliderMesh}
        placements={GAS_STATION_PLACEMENTS}
        spawnPos={GAS_STATION_SPAWN}
        spawnYaw={0}
        vaultAnchor={GAS_STATION_VAULT_ANCHOR}
        portalAnchor={VIP_PARLOR_PORTAL}
        doorAnchor={GAS_STATION_DOOR_ANCHOR}
        getGroundY={getGasStationGroundY}
        classifyZone={classifyGasStationZone}
      />
    </group>
  );
}
