import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { resolveCapsuleMovement } from '../engine/physics/bvhCollider';
import { useWorldStore, type VenueId } from '../store/worldStore';
import { AvatarMesh } from './AvatarMesh';
import { F1_GAMES, type VenueGamePlacement } from '../data/f1Games';
import { worldAudio } from '../engine/audio/worldAudio';

export interface PortalAnchor {
  id: string;
  position: [number, number];
  label: string;
  sublabel: string;
  targetVenue: VenueId;
  customSpawn?: { x: number; z: number; yaw: number; zoneName: string };
}

interface PlayerControllerProps {
  colliderMesh: THREE.Mesh;
  placements: VenueGamePlacement[];
  spawnPos: [number, number, number];
  spawnYaw?: number;
  vaultAnchor: [number, number];
  portalAnchor?: PortalAnchor;
  doorAnchor?: [number, number];
  getGroundY?: (x: number, z: number) => number;
  classifyZone: (x: number, z: number) => string;
}

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDelta = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();

export function PlayerController({
  colliderMesh,
  placements,
  spawnPos,
  spawnYaw = 0,
  vaultAnchor,
  portalAnchor,
  doorAnchor,
  getGroundY,
  classifyZone,
}: PlayerControllerProps) {
  const { camera, gl } = useThree();
  const cameraMode = useWorldStore((s) => s.cameraMode);
  const activeInteraction = useWorldStore((s) => s.activeInteraction);
  const toggleCameraMode = useWorldStore((s) => s.toggleCameraMode);
  const setActiveInteraction = useWorldStore((s) => s.setActiveInteraction);
  const setActiveVenue = useWorldStore((s) => s.setActiveVenue);
  const setHoveredTarget = useWorldStore((s) => s.setHoveredTarget);
  const setPointerLocked = useWorldStore((s) => s.setPointerLocked);
  const setPlayerTransform = useWorldStore((s) => s.setPlayerTransform);
  const setDoorOpenRatio = useWorldStore((s) => s.setDoorOpenRatio);
  const teleportRequest = useWorldStore((s) => s.teleportRequest);

  const [spawnX, spawnY, spawnZ] = spawnPos;
  const posRef = useRef(new THREE.Vector3(spawnX, spawnY, spawnZ));
  const yawRef = useRef(spawnYaw);
  const pitchRef = useRef(-0.08);
  const keysRef = useRef<Set<string>>(new Set());
  const dragLookRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const lastHudSyncRef = useRef(0);
  const lastTeleportNonceRef = useRef(teleportRequest?.nonce ?? 0);
  const doorRatioRef = useRef(0);
  const doorWasOpenRef = useRef(false);

  const [localVisual, setLocalVisual] = useState({
    x: spawnX,
    y: spawnY,
    z: spawnZ,
    yaw: spawnYaw,
    walking: false,
    running: false,
  });

  useEffect(() => {
    const startY = getGroundY ? getGroundY(spawnX, spawnZ) : spawnY;
    posRef.current.set(spawnX, startY, spawnZ);
    yawRef.current = spawnYaw;
    pitchRef.current = -0.08;
    lastHudSyncRef.current = 0;
    setLocalVisual({
      x: spawnX,
      y: startY,
      z: spawnZ,
      yaw: spawnYaw,
      walking: false,
      running: false,
    });
  }, [spawnX, spawnY, spawnZ, spawnYaw, getGroundY]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const code = e.code;
      keysRef.current.add(code);

      if (code === 'KeyV' && !useWorldStore.getState().activeInteraction) {
        toggleCameraMode();
      } else if (code === 'KeyL' && !useWorldStore.getState().activeInteraction) {
        if (document.pointerLockElement === gl.domElement) {
          document.exitPointerLock?.();
        } else {
          try {
            const maybePromise = gl.domElement.requestPointerLock?.() as unknown as
              | Promise<void>
              | undefined;
            if (maybePromise && typeof maybePromise.catch === 'function') {
              maybePromise.catch(() => {});
            }
          } catch {
            // Pointer lock restricted; drag-look stays active
          }
        }
      } else if (code === 'KeyE') {
        const hovered = useWorldStore.getState().hoveredTarget;
        const current = useWorldStore.getState().activeInteraction;
        if (!current && hovered) {
          if ((hovered.type === 'slot' || hovered.type === 'table') && hovered.gameId) {
            worldAudio.play('openGame');
            setActiveInteraction({
              type: 'game',
              placementId: hovered.id,
              gameId: hovered.gameId,
            });
          } else if (hovered.type === 'vault') {
            worldAudio.play('vault');
            setActiveInteraction({ type: 'vault' });
          } else if (hovered.type === 'portal' && hovered.targetVenue) {
            worldAudio.play('portal');
            setActiveVenue(hovered.targetVenue, portalAnchor?.customSpawn);
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onPointerLockChange = () => {
      setPointerLocked(document.pointerLockElement === gl.domElement);
    };

    const onMouseDown = (e: PointerEvent) => {
      if (useWorldStore.getState().activeInteraction) return;
      if (e.button === 0 || e.button === 2) {
        dragLookRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
      }
    };

    const onMouseMove = (e: PointerEvent) => {
      if (useWorldStore.getState().activeInteraction) return;
      if (document.pointerLockElement === gl.domElement) {
        yawRef.current -= e.movementX * 0.0028;
        pitchRef.current = THREE.MathUtils.clamp(
          pitchRef.current - e.movementY * 0.0024,
          -0.65,
          0.55
        );
      } else if (dragLookRef.current.active) {
        const dx = e.clientX - dragLookRef.current.lastX;
        const dy = e.clientY - dragLookRef.current.lastY;
        dragLookRef.current.lastX = e.clientX;
        dragLookRef.current.lastY = e.clientY;
        yawRef.current -= dx * 0.0045;
        pitchRef.current = THREE.MathUtils.clamp(pitchRef.current - dy * 0.0038, -0.65, 0.55);
      }
    };

    const onMouseUp = () => {
      dragLookRef.current.active = false;
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    const dom = gl.domElement;
    dom.addEventListener('pointerdown', onMouseDown);
    window.addEventListener('pointermove', onMouseMove);
    window.addEventListener('pointerup', onMouseUp);
    dom.addEventListener('contextmenu', onContextMenu);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      dom.removeEventListener('pointerdown', onMouseDown);
      window.removeEventListener('pointermove', onMouseMove);
      window.removeEventListener('pointerup', onMouseUp);
      dom.removeEventListener('contextmenu', onContextMenu);
    };
  }, [gl, portalAnchor, setActiveInteraction, setActiveVenue, setPointerLocked, toggleCameraMode]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    if (teleportRequest && teleportRequest.nonce !== lastTeleportNonceRef.current) {
      lastTeleportNonceRef.current = teleportRequest.nonce;
      const ty = getGroundY ? getGroundY(teleportRequest.x, teleportRequest.z) : 0;
      posRef.current.set(teleportRequest.x, ty, teleportRequest.z);
      yawRef.current = teleportRequest.yaw;
      pitchRef.current = -0.06;
      lastHudSyncRef.current = 0;
    }

    const keys = keysRef.current;
    const joy = useWorldStore.getState().joystickInput;

    let moveForward = joy.y;
    let moveRight = joy.x;
    if (!activeInteraction) {
      if (keys.has('KeyW') || keys.has('ArrowUp')) moveForward += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) moveForward -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) moveRight += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) moveRight -= 1;
    }

    const yaw = yawRef.current;
    _forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    _right.set(Math.cos(yaw), 0, -Math.sin(yaw));

    _moveDelta.set(0, 0, 0);
    _moveDelta.addScaledVector(_forward, moveForward);
    _moveDelta.addScaledVector(_right, moveRight);

    const hasMovement = _moveDelta.lengthSq() > 0.001;
    const isRunning = hasMovement && (keys.has('ShiftLeft') || keys.has('ShiftRight'));
    const speed = isRunning ? 6.2 : 3.9;

    if (hasMovement) {
      _moveDelta.normalize().multiplyScalar(speed * dt);
      resolveCapsuleMovement(colliderMesh, posRef.current, _moveDelta, 0.3, 1.72, getGroundY);
    }

    const p = posRef.current;

    // Auto-opening glass entrance door proximity sensor
    if (doorAnchor) {
      const distDoor = Math.hypot(p.x - doorAnchor[0], p.z - doorAnchor[1]);
      const shouldOpen = distDoor < 3.1;
      if (shouldOpen && !doorWasOpenRef.current) {
        doorWasOpenRef.current = true;
        worldAudio.play('door');
      } else if (!shouldOpen && distDoor > 3.6) {
        doorWasOpenRef.current = false;
      }
      const target = shouldOpen ? 1 : 0;
      const nextRatio = THREE.MathUtils.lerp(doorRatioRef.current, target, 1 - Math.exp(-7 * dt));
      if (Math.abs(nextRatio - doorRatioRef.current) > 0.002) {
        doorRatioRef.current = nextRatio;
        setDoorOpenRatio(nextRatio);
      }
    }

    // Proximity interactable detection (slots, tables, cashier/vault, portal)
    if (!activeInteraction) {
      let best: {
        id: string;
        label: string;
        sublabel: string;
        type: 'slot' | 'table' | 'vault' | 'portal';
        gameId?: VenueGamePlacement['gameId'];
        targetVenue?: VenueId;
        dist: number;
      } | null = null;

      for (const item of placements) {
        const def = F1_GAMES[item.gameId];
        const isTable = def.category === 'table';
        const frontOffset = isTable ? 0.55 : 0.88;
        const fx = item.position[0] + Math.sin(item.rotationY) * frontOffset;
        const fz = item.position[2] + Math.cos(item.rotationY) * frontOffset;
        const d = Math.hypot(p.x - fx, p.z - fz);
        const radius = isTable ? 2.15 : 1.85;
        if (d < radius && (!best || d < best.dist)) {
          best = {
            id: item.id,
            label: item.label,
            sublabel: `[E] / Click — ${def.subtitle}`,
            type: isTable ? 'table' : 'slot',
            gameId: item.gameId,
            dist: d,
          };
        }
      }

      const dVault = Math.hypot(p.x - vaultAnchor[0], p.z - vaultAnchor[1]);
      if (dVault < 2.4 && (!best || dVault < best.dist)) {
        best = {
          id: 'cashier-vault',
          label: 'Cashier & Your Vault',
          sublabel: '[E] / Click — Deposit, Piggy Bank, Daily Streak & Hourly Chest',
          type: 'vault',
          dist: dVault,
        };
      }

      if (portalAnchor) {
        const dPortal = Math.hypot(p.x - portalAnchor.position[0], p.z - portalAnchor.position[1]);
        if (dPortal < 2.25 && (!best || dPortal < best.dist)) {
          best = {
            id: portalAnchor.id,
            label: portalAnchor.label,
            sublabel: portalAnchor.sublabel,
            type: 'portal',
            targetVenue: portalAnchor.targetVenue,
            dist: dPortal,
          };
        }
      }

      const prevHovered = useWorldStore.getState().hoveredTarget;
      const nextHovered = best
        ? {
            id: best.id,
            label: best.label,
            sublabel: best.sublabel,
            type: best.type,
            gameId: best.gameId,
            targetVenue: best.targetVenue,
          }
        : null;
      if (prevHovered?.id !== nextHovered?.id) {
        setHoveredTarget(nextHovered);
      }
    }

    // Camera framing
    const eyeY = p.y + 1.64;
    if (activeInteraction?.type === 'game') {
      const m = placements.find((item) => item.id === activeInteraction.placementId);
      if (m) {
        const frontDirX = Math.sin(m.rotationY);
        const frontDirZ = Math.cos(m.rotationY);
        _camDesired.set(
          m.position[0] + frontDirX * 1.55,
          m.position[1] + 1.38,
          m.position[2] + frontDirZ * 1.55
        );
        _camTarget.set(m.position[0], m.position[1] + 1.18, m.position[2]);
        camera.position.lerp(_camDesired, 1 - Math.exp(-8 * dt));
        camera.lookAt(_camTarget);
      }
    } else if (cameraMode === 'first-person') {
      _camDesired.set(p.x, eyeY, p.z);
      camera.position.lerp(_camDesired, 1 - Math.exp(-16 * dt));
      _camTarget.set(
        p.x - Math.sin(yaw) * Math.cos(pitchRef.current) * 4,
        eyeY + Math.sin(pitchRef.current) * 4,
        p.z - Math.cos(yaw) * Math.cos(pitchRef.current) * 4
      );
      camera.lookAt(_camTarget);
    } else {
      const armDist = 3.05;
      const shoulderOffset = 0.38;
      _rayOrigin.set(p.x, p.y + 1.48, p.z);
      const cosPitch = Math.cos(pitchRef.current);
      _camDesired.set(
        p.x + Math.sin(yaw) * cosPitch * armDist + Math.cos(yaw) * shoulderOffset,
        Math.max(p.y + 0.45, p.y + 1.55 - Math.sin(pitchRef.current) * armDist * 0.72),
        p.z + Math.cos(yaw) * cosPitch * armDist - Math.sin(yaw) * shoulderOffset
      );

      _rayDir.subVectors(_camDesired, _rayOrigin);
      const maxLen = _rayDir.length();
      if (maxLen > 0.01) {
        _rayDir.divideScalar(maxLen);
        _raycaster.set(_rayOrigin, _rayDir);
        _raycaster.near = 0.1;
        _raycaster.far = maxLen;
        const hits = _raycaster.intersectObject(colliderMesh, false);
        if (hits.length > 0 && hits[0].distance < maxLen) {
          _camDesired
            .copy(_rayOrigin)
            .addScaledVector(_rayDir, Math.max(0.45, hits[0].distance - 0.18));
        }
      }

      camera.position.lerp(_camDesired, 1 - Math.exp(-14 * dt));
      _camTarget.set(
        p.x - Math.sin(yaw) * 2.2,
        p.y + 1.32 + Math.sin(pitchRef.current) * 1.1,
        p.z - Math.cos(yaw) * 2.2
      );
      camera.lookAt(_camTarget);
    }

    const now = performance.now();
    if (now - lastHudSyncRef.current > 55) {
      lastHudSyncRef.current = now;
      setLocalVisual({
        x: p.x,
        y: p.y,
        z: p.z,
        yaw,
        walking: hasMovement,
        running: isRunning,
      });
      setPlayerTransform({
        x: p.x,
        y: p.y,
        z: p.z,
        yaw,
        speed: hasMovement ? speed : 0,
        isRunning,
        zoneName: classifyZone(p.x, p.z),
      });
    }
  });

  if (cameraMode === 'first-person' && !activeInteraction) return null;

  return (
    <AvatarMesh
      name="You"
      variant="xbot"
      position={[localVisual.x, localVisual.y, localVisual.z]}
      yaw={localVisual.yaw}
      animState={
        activeInteraction?.type === 'game'
          ? 'sit'
          : localVisual.running
            ? 'run'
            : localVisual.walking
              ? 'walk'
              : 'idle'
      }
      jacketColor="#0ea5e9"
      showLabel={false}
      isLocal
    />
  );
}
