import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { buildStaticColliderBVH } from '../../../engine/physics/bvhCollider';
import {
  F1_GAMES,
  F1_SLOT_GAMES,
  GAME_ROOM_PLACEMENTS,
  type VenueGamePlacement,
} from '../../../data/f1Games';
import {
  createF1SlotScreenAtlas,
  getCasinoSignageTextures,
  getPolyHavenPBRMaps,
} from '../../materials/casinoTextures';
import { InstancedModelGroup, type ModelInstanceSpec } from '../../components/InstancedModelGroup';
import { ModelAsset } from '../../components/ModelAsset';
import { CasinoTable3D } from '../../components/CasinoTable3D';
import { AvatarMesh } from '../../AvatarMesh';
import { PlayerController, type PortalAnchor } from '../../PlayerController';
import { useWorldStore } from '../../../store/worldStore';
import { worldAudio } from '../../../engine/audio/worldAudio';
import type { RemoteAvatarState } from '../../../engine/multiplayer/presenceAdapter';
import { GAME_ROOM_COLLIDERS, classifyGameRoomZone } from './gameRoomColliders';
import { GameRoomNpcAdapter } from './gameRoomNpcs';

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

const GAME_ROOM_SPAWN: [number, number, number] = [0, 0, 6.4];
const GAME_ROOM_VAULT: [number, number] = [4.65, 0.6];

const BACK_TO_GAS_PORTAL: PortalAnchor = {
  id: 'portal-back-gas',
  position: [0, 7.65],
  label: 'Back to Gas Station',
  sublabel: '[E] / Click — Return to Tier 1 Roadside Gas Station',
  targetVenue: 'gas-station',
  customSpawn: { x: 6.25, z: -6.75, yaw: Math.PI, zoneName: 'Back-Room VIP Door' },
};

function GameRoomNpcs() {
  const [npcs, setNpcs] = useState<RemoteAvatarState[]>([]);

  useEffect(() => {
    const adapter = new GameRoomNpcAdapter();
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
          variant={npc.variant ?? 'xbot'}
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
 * Playable Tier 2: Full 27-Station F1 Pop-Up Casino Game Room Parlor (18m x 16m):
 * - 24 Instanced Video Slot Cabinets featuring live real-artwork screens across all 6 F1 slot games
 * - Central Table Games Pit: Blackjack Legends, Grid Dice & Sleep Token Ritual Dice
 * - Vault & Cashier Redemption Booth + VIP High-Limit Salon + Lounge + Return Door to Gas Station
 */
export function GameRoomScene() {
  const colliderMesh = useMemo(() => buildStaticColliderBVH(GAME_ROOM_COLLIDERS), []);
  const signage = useMemo(() => getCasinoSignageTextures(), []);
  const pbr = useMemo(() => getPolyHavenPBRMaps(), []);
  const slotAtlas = useMemo(() => createF1SlotScreenAtlas(), []);

  const setActiveInteraction = useWorldStore((s) => s.setActiveInteraction);
  const setActiveVenue = useWorldStore((s) => s.setActiveVenue);
  const hoveredTarget = useWorldStore((s) => s.hoveredTarget);
  const [hoveredMachineId, setHoveredMachineId] = useState<string | null>(null);

  const carouselSignRef = useRef<THREE.Mesh>(null);
  const lastAtlasDrawRef = useRef(0);

  useEffect(() => {
    return () => {
      colliderMesh.geometry.dispose();
      (colliderMesh.material as { dispose?: () => void }).dispose?.();
    };
  }, [colliderMesh]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (carouselSignRef.current) {
      carouselSignRef.current.rotation.y += dt * 0.55;
    }
    if (useWorldStore.getState().activeInteraction?.type === 'game') return;
    const now = clock.elapsedTime;
    if (now - lastAtlasDrawRef.current > 0.12) {
      lastAtlasDrawRef.current = now;
      slotAtlas.draw(now);
    }
  });

  const slotPlacements = useMemo(
    () => GAME_ROOM_PLACEMENTS.filter((p) => F1_GAMES[p.gameId].category === 'slot'),
    []
  );
  const tablePlacements = useMemo(
    () => GAME_ROOM_PLACEMENTS.filter((p) => F1_GAMES[p.gameId].category === 'table'),
    []
  );

  // Shared 6-game screen geometries
  const screenGeos = useMemo(
    () =>
      F1_SLOT_GAMES.map((_, idx) => ({
        upper: makeSlotAtlasPlane(0.55, 0.42, idx, F1_SLOT_GAMES.length, 0.59, 0.99),
        lower: makeSlotAtlasPlane(0.55, 0.56, idx, F1_SLOT_GAMES.length, 0.01, 0.57),
      })),
    []
  );

  const { cabinetInstances, stoolInstances } = useMemo(() => {
    const cabs: ModelInstanceSpec[] = [];
    const stools: ModelInstanceSpec[] = [];

    for (const p of slotPlacements) {
      const def = F1_GAMES[p.gameId];
      cabs.push({
        position: p.position,
        rotationY: p.rotationY,
        colorsByMatName: {
          Mat_CabBody: def.cabinetBodyHex,
          Mat_TrimAccent: def.accentHex,
          Mat_TopperGlow: def.secondaryHex,
        },
      });
      stools.push({
        position: [
          p.position[0] + Math.sin(p.rotationY) * 0.92,
          0,
          p.position[2] + Math.cos(p.rotationY) * 0.92,
        ],
        rotationY: p.rotationY,
      });
    }
    return { cabinetInstances: cabs, stoolInstances: stools };
  }, [slotPlacements]);

  const handleOpenMachine = (e: ThreeEvent<MouseEvent>, p: VenueGamePlacement) => {
    e.stopPropagation();
    worldAudio.play('openGame');
    setActiveInteraction({ type: 'game', placementId: p.id, gameId: p.gameId });
  };

  const handleVaultClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    worldAudio.play('vault');
    setActiveInteraction({ type: 'vault' });
  };

  const exitHighlighted = hoveredTarget?.id === BACK_TO_GAS_PORTAL.id;

  return (
    <group name="GameRoomParlorWorld">
      <primitive object={colliderMesh} />

      {/* Main Casino Carpet Floor (18m x 16m) */}
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 16]} />
        <meshStandardMaterial map={signage.parlorCarpet} roughness={0.84} />
      </mesh>

      {/* Outer Night Pavement Surround */}
      <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial
          map={pbr.asphalt.map}
          normalMap={pbr.asphalt.normalMap}
          roughness={0.92}
        />
      </mesh>

      {/* Entry Foyer Marble Pad */}
      <mesh position={[0, 0.006, 6.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.4, 2.6]} />
        <meshStandardMaterial
          map={pbr.marble.map}
          normalMap={pbr.marble.normalMap}
          roughnessMap={pbr.marble.roughnessMap}
          roughness={0.22}
          metalness={0.08}
        />
      </mesh>

      {/* VIP High-Limit Nook Polished Marble Pad */}
      <mesh position={[-6.7, 0.007, 6.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.6, 4.0]} />
        <meshStandardMaterial
          map={pbr.marble.map}
          normalMap={pbr.marble.normalMap}
          roughnessMap={pbr.marble.roughnessMap}
          color="#cbd5e1"
          roughness={0.18}
          metalness={0.12}
        />
      </mesh>

      {/* Dark Wood Wainscot & Upper Perimeter Walls (18m x 16m x 4.2m) */}
      <mesh position={[0, 2.1, -8.0]} receiveShadow>
        <boxGeometry args={[18.2, 4.2, 0.35]} />
        <meshStandardMaterial color="#14192b" roughness={0.68} />
      </mesh>
      <mesh position={[0, 0.65, -7.81]}>
        <boxGeometry args={[18.0, 1.3, 0.06]} />
        <meshStandardMaterial
          map={pbr.wood.map}
          normalMap={pbr.wood.normalMap}
          roughnessMap={pbr.wood.roughnessMap}
          roughness={0.55}
        />
      </mesh>
      <mesh position={[-9.0, 2.1, 0]} receiveShadow>
        <boxGeometry args={[0.35, 4.2, 16.2]} />
        <meshStandardMaterial color="#14192b" roughness={0.68} />
      </mesh>
      <mesh position={[-8.81, 0.65, 0]}>
        <boxGeometry args={[0.06, 1.3, 16.0]} />
        <meshStandardMaterial
          map={pbr.wood.map}
          normalMap={pbr.wood.normalMap}
          roughnessMap={pbr.wood.roughnessMap}
          roughness={0.55}
        />
      </mesh>
      <mesh position={[9.0, 2.1, 0]} receiveShadow>
        <boxGeometry args={[0.35, 4.2, 16.2]} />
        <meshStandardMaterial color="#14192b" roughness={0.68} />
      </mesh>
      <mesh position={[8.81, 0.65, 0]}>
        <boxGeometry args={[0.06, 1.3, 16.0]} />
        <meshStandardMaterial
          map={pbr.wood.map}
          normalMap={pbr.wood.normalMap}
          roughnessMap={pbr.wood.roughnessMap}
          roughness={0.55}
        />
      </mesh>

      {/* South Glass Storefront Wall, Marquee & Interactive Return Portal to Gas Station */}
      <mesh position={[-5.25, 0.6, 8.0]} castShadow>
        <boxGeometry args={[7.5, 1.2, 0.32]} />
        <meshStandardMaterial map={pbr.brick.map} normalMap={pbr.brick.normalMap} roughness={0.8} />
      </mesh>
      <mesh position={[5.25, 0.6, 8.0]} castShadow>
        <boxGeometry args={[7.5, 1.2, 0.32]} />
        <meshStandardMaterial map={pbr.brick.map} normalMap={pbr.brick.normalMap} roughness={0.8} />
      </mesh>
      <mesh position={[-5.25, 2.2, 8.0]}>
        <boxGeometry args={[7.4, 2.1, 0.08]} />
        <meshPhysicalMaterial color="#0f172a" transparent opacity={0.45} roughness={0.08} metalness={0.25} />
      </mesh>
      <mesh position={[5.25, 2.2, 8.0]}>
        <boxGeometry args={[7.4, 2.1, 0.08]} />
        <meshPhysicalMaterial color="#0f172a" transparent opacity={0.45} roughness={0.08} metalness={0.25} />
      </mesh>
      <mesh position={[0, 3.6, 8.0]}>
        <boxGeometry args={[18.2, 1.2, 0.35]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} />
      </mesh>
      <mesh position={[0, 3.6, 7.78]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[8.5, 0.9]} />
        <meshStandardMaterial
          map={signage.parlorMarquee}
          emissive="#ffffff"
          emissiveMap={signage.parlorMarquee}
          emissiveIntensity={0.95}
        />
      </mesh>

      {/* Interactive South Door back to Tier 1 Gas Station */}
      <group
        position={[0, 0, 7.9]}
        onClick={(e) => {
          e.stopPropagation();
          worldAudio.play('portal');
          setActiveVenue('gas-station', BACK_TO_GAS_PORTAL.customSpawn);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[-1.45, 1.35, 0]}>
          <boxGeometry args={[0.1, 2.7, 0.12]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={exitHighlighted ? 2.8 : 1.7} />
        </mesh>
        <mesh position={[1.45, 1.35, 0]}>
          <boxGeometry args={[0.1, 2.7, 0.12]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={exitHighlighted ? 2.8 : 1.7} />
        </mesh>
        <mesh position={[0, 2.7, 0]}>
          <boxGeometry args={[3.0, 0.1, 0.12]} />
          <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={exitHighlighted ? 2.8 : 1.7} />
        </mesh>
        <mesh position={[0, 2.95, -0.08]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[2.8, 0.66]} />
          <meshStandardMaterial
            map={signage.exitToGasSign}
            emissive="#ffffff"
            emissiveMap={signage.exitToGasSign}
            emissiveIntensity={exitHighlighted ? 1.5 : 1.05}
          />
        </mesh>
        <mesh position={[0, 1.35, 0]}>
          <planeGeometry args={[2.8, 2.65]} />
          <meshStandardMaterial
            color="#082f49"
            emissive="#0284c7"
            emissiveIntensity={exitHighlighted ? 1.2 : 0.45}
            transparent
            opacity={0.32}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Ceiling Deck + Neon Cove Molding + Poly Haven Fluorescent Fixtures */}
      <mesh position={[0, 4.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18.2, 16.2]} />
        <meshStandardMaterial color="#0b0f1c" roughness={0.85} />
      </mesh>
      {[
        [0, 4.12, -7.8, 17.8, 0.08],
        [0, 4.12, 7.8, 17.8, 0.08],
      ].map(([cx, cy, cz, w, d], i) => (
        <mesh key={i} position={[cx, cy, cz]}>
          <boxGeometry args={[w, 0.08, d]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.5} />
        </mesh>
      ))}
      {[-4.5, 0, 4.5].map((lx) =>
        [-4.2, 0.5].map((lz) => (
          <group key={`${lx}-${lz}`} position={[lx, 4.18, lz]}>
            <ModelAsset
              url="/models/polyhaven/mounted_fluorescent_lights.glb"
              scale={[1.9, 1.9, 1.9]}
              castShadow={false}
            />
            <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.5, 0.24]} />
              <meshStandardMaterial color="#e0f2fe" emissive="#bae6fd" emissiveIntensity={1.35} />
            </mesh>
          </group>
        ))
      )}

      {/* === 24 INSTANCED F1 VIDEO SLOT CABINETS + 24 POLY HAVEN STOOLS === */}
      <InstancedModelGroup
        url="/models/hero/hero_slot_cabinet.glb"
        instances={cabinetInstances}
        groundToFloor
      />
      <InstancedModelGroup
        url="/models/polyhaven/bar_chair_lod.glb"
        instances={stoolInstances}
        targetHeight={0.78}
        groundToFloor
      />

      {/* Paired Live Real-Artwork Screens & Click Targets for all 24 Slot Cabinets */}
      {slotPlacements.map((p) => {
        const def = F1_GAMES[p.gameId];
        const isHighlighted = hoveredMachineId === p.id || hoveredTarget?.id === p.id;
        const geos = screenGeos[def.slotIndex % screenGeos.length];
        return (
          <group
            key={p.id}
            position={p.position}
            rotation={[0, p.rotationY, 0]}
            onClick={(e) => handleOpenMachine(e, p)}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredMachineId(p.id);
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              setHoveredMachineId(null);
              document.body.style.cursor = 'auto';
            }}
          >
            <mesh position={[0, 1.05, 0.05]} visible={false}>
              <boxGeometry args={[0.76, 2.05, 0.86]} />
              <meshBasicMaterial />
            </mesh>
            <mesh geometry={geos.upper} position={[0, 1.56, 0.256]}>
              <meshStandardMaterial
                map={slotAtlas.texture}
                emissive="#ffffff"
                emissiveMap={slotAtlas.texture}
                emissiveIntensity={isHighlighted ? 1.25 : 0.88}
                roughness={0.18}
              />
            </mesh>
            <mesh geometry={geos.lower} position={[0, 1.01, 0.256]}>
              <meshStandardMaterial
                map={slotAtlas.texture}
                emissive="#ffffff"
                emissiveMap={slotAtlas.texture}
                emissiveIntensity={isHighlighted ? 1.3 : 0.96}
                roughness={0.16}
              />
            </mesh>
            {isHighlighted && (
              <mesh position={[0, 0.015, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.45, 0.56, 28]} />
                <meshBasicMaterial color={def.accentHex} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* === CENTRAL TABLE GAMES PIT: BLACKJACK LEGENDS, GRID DICE & RITUAL DICE === */}
      {tablePlacements.map((p) => (
        <CasinoTable3D key={p.id} placement={p} />
      ))}

      {/* Overhead Table Games Pit Sign */}
      <group position={[0.0, 3.32, 0.85]}>
        <mesh>
          <boxGeometry args={[3.4, 0.72, 0.14]} />
          <meshStandardMaterial color="#07111a" metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <planeGeometry args={[3.26, 0.62]} />
          <meshStandardMaterial
            map={signage.tablePitSign}
            emissive="#ffffff"
            emissiveMap={signage.tablePitSign}
            emissiveIntensity={1.05}
          />
        </mesh>
        <mesh position={[0, 0, -0.08]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[3.26, 0.62]} />
          <meshStandardMaterial
            map={signage.tablePitSign}
            emissive="#ffffff"
            emissiveMap={signage.tablePitSign}
            emissiveIntensity={1.05}
          />
        </mesh>
        <pointLight position={[0, -0.4, 0]} intensity={16} distance={9} color="#fef3c7" />
      </group>

      {/* Rotating Overhead Grand Jackpot Carousel Sign */}
      <group position={[-1.6, 0, 4.8]}>
        <mesh position={[0, 2.65, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.42, 0.9, 24]} />
          <meshStandardMaterial color="#1e293b" metalness={0.78} roughness={0.22} />
        </mesh>
        <mesh ref={carouselSignRef} position={[0, 2.85, 0]}>
          <cylinderGeometry args={[1.38, 1.38, 0.72, 36, 1, true]} />
          <meshStandardMaterial
            map={signage.carouselSign}
            emissive="#ffffff"
            emissiveMap={signage.carouselSign}
            emissiveIntensity={0.95}
            side={THREE.DoubleSide}
          />
        </mesh>
        <pointLight position={[0, 3.2, 0]} intensity={14} distance={8} color="#fde047" />
      </group>

      {/* VIP High-Limit Nook */}
      <ModelAsset
        url="/models/polyhaven/Chandelier_01.glb"
        position={[-6.7, 4.18, 5.8]}
        targetHeight={1.25}
      />
      <pointLight position={[-6.7, 3.35, 5.8]} intensity={16} distance={9} color="#fef08a" />
      <mesh position={[-8.8, 2.85, 6.2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[3.4, 0.78]} />
        <meshStandardMaterial
          map={signage.parlorVipSign}
          emissive="#ffffff"
          emissiveMap={signage.parlorVipSign}
          emissiveIntensity={0.95}
        />
      </mesh>
      {[5.25, 6.5, 7.75].map((sz, i) => (
        <mesh key={i} position={[-4.5, 0.48, sz]} castShadow>
          <cylinderGeometry args={[0.04, 0.14, 0.96, 20]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.18} />
        </mesh>
      ))}
      <mesh position={[-4.5, 0.82, 6.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 2.5, 14]} />
        <meshStandardMaterial color="#be123c" roughness={0.65} />
      </mesh>

      {/* East Vault & Cashier Cage */}
      <group
        position={[5.6, 0, 0.6]}
        onClick={handleVaultClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.78, 1.12, 3.7]} />
          <meshStandardMaterial map={pbr.marble.map} normalMap={pbr.marble.normalMap} roughness={0.25} />
        </mesh>
        <mesh position={[0, 1.16, 0]}>
          <boxGeometry args={[0.9, 0.08, 3.85]} />
          <meshStandardMaterial color="#0f172a" roughness={0.25} metalness={0.45} />
        </mesh>
        {[-1.5, -0.75, 0, 0.75, 1.5].map((bz, idx) => (
          <mesh key={idx} position={[-0.32, 1.85, bz]}>
            <cylinderGeometry args={[0.02, 0.02, 1.35, 14]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.92} roughness={0.16} />
          </mesh>
        ))}
        <ModelAsset
          url="/models/polyhaven/CashRegister_01.glb"
          position={[0.04, 1.2, -0.45]}
          rotation={[0, -Math.PI / 2, 0]}
          targetHeight={0.48}
          groundToFloor
        />
        <mesh position={[-0.2, 2.85, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[3.7, 0.85]} />
          <meshStandardMaterial
            map={signage.parlorCashierBanner}
            emissive="#ffffff"
            emissiveMap={signage.parlorCashierBanner}
            emissiveIntensity={0.95}
          />
        </mesh>
      </group>

      {/* North-East Refreshment & Lounge Corner */}
      <ModelAsset
        url="/models/polyhaven/CoffeeCart_01.glb"
        position={[6.9, 0, -6.2]}
        rotation={[0, -Math.PI * 0.75, 0]}
        targetHeight={1.78}
        groundToFloor
      />
      <ModelAsset
        url="/models/polyhaven/Sofa_01.glb"
        position={[4.2, 0, -6.8]}
        targetHeight={0.88}
        groundToFloor
      />
      <ModelAsset
        url="/models/polyhaven/ArmChair_01.glb"
        position={[2.25, 0, -6.4]}
        rotation={[0, 0.45, 0]}
        targetHeight={0.88}
        groundToFloor
      />
      <ModelAsset
        url="/models/polyhaven/dartboard.glb"
        position={[5.3, 1.65, -7.76]}
        targetHeight={0.62}
      />
      <ModelAsset
        url="/models/polyhaven/boombox.glb"
        position={[6.85, 0.92, -6.15]}
        rotation={[0, -0.6, 0]}
        targetHeight={0.28}
        groundToFloor
      />

      {/* Sconces, Cameras, Planters & Wet Floor Sign */}
      {[-5.0, 0.6, 5.6].map((wz, i) => (
        <ModelAsset
          key={i}
          url="/models/polyhaven/industrial_wall_sconce.glb"
          position={[8.76, 2.35, wz]}
          rotation={[0, -Math.PI / 2, 0]}
          targetHeight={0.36}
        />
      ))}
      <ModelAsset
        url="/models/polyhaven/WetFloorSign_01.glb"
        position={[2.1, 0, 6.4]}
        rotation={[0, -0.35, 0]}
        targetHeight={0.68}
        groundToFloor
      />
      <ModelAsset
        url="/models/polyhaven/planter_box_01.glb"
        position={[-2.2, 0, 7.35]}
        targetHeight={0.75}
        groundToFloor
      />
      <ModelAsset
        url="/models/polyhaven/planter_box_01.glb"
        position={[2.2, 0, 7.35]}
        targetHeight={0.75}
        groundToFloor
      />
      <ModelAsset
        url="/models/polyhaven/security_camera_01.glb"
        position={[-8.3, 3.7, -7.2]}
        rotation={[0.35, 0.7, 0]}
        targetHeight={0.34}
      />
      <ModelAsset
        url="/models/polyhaven/security_camera_01.glb"
        position={[8.3, 3.7, 7.2]}
        rotation={[0.35, -2.4, 0]}
        targetHeight={0.34}
      />

      {/* Ambient Parlor Fill Light */}
      <pointLight position={[0, 3.8, -1.0]} intensity={24} distance={22} decay={1.4} color="#f8fafc" />

      {/* 6 Skeletal-Rigged NPCs */}
      <GameRoomNpcs />

      {/* Player BVH Controller across all 27 Parlor Stations */}
      <PlayerController
        colliderMesh={colliderMesh}
        placements={GAME_ROOM_PLACEMENTS}
        spawnPos={GAME_ROOM_SPAWN}
        spawnYaw={0}
        vaultAnchor={GAME_ROOM_VAULT}
        portalAnchor={BACK_TO_GAS_PORTAL}
        classifyZone={classifyGameRoomZone}
      />
    </group>
  );
}
