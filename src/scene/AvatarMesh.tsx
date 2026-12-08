import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { AvatarAnimState } from '../engine/multiplayer/presenceAdapter';
import { assetUrl, DRACO_DECODER_PATH } from '../utils/assetUrl';

export type AvatarVariant = 'xbot' | 'michelle';

interface AvatarMeshProps {
  name?: string;
  role?: string;
  variant?: AvatarVariant;
  position: [number, number, number];
  yaw: number;
  animState: AvatarAnimState;
  jacketColor?: string;
  showLabel?: boolean;
  isLocal?: boolean;
}

function createNameplateTexture(name: string, role?: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  const text = role ? `${name} • ${role}` : name;
  ctx.clearRect(0, 0, 512, 96);

  ctx.fillStyle = 'rgba(8, 12, 24, 0.88)';
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.65)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(24, 14, 464, 68, 34);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function RiggedHumanoid({
  variant,
  jacketColor,
  isLocal,
  animState,
}: {
  variant: AvatarVariant;
  jacketColor: string;
  isLocal: boolean;
  animState: AvatarAnimState;
}) {
  const url = assetUrl(variant === 'michelle' ? 'models/avatars/Michelle.glb' : 'models/avatars/Xbot.glb');
  const gltf = useGLTF(url, DRACO_DECODER_PATH);

  const { rigRoot, normScale, groundOffset, bones } = useMemo(() => {
    const cloned = cloneSkeleton(gltf.scene);
    cloned.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);
    const targetH = variant === 'michelle' ? 1.68 : 1.76;
    const factor = size.y > 0.01 ? targetH / size.y : 1;
    const offset = -box.min.y * factor;

    const foundBones: Record<string, THREE.Object3D | undefined> = {};
    cloned.traverse((obj) => {
      if ((obj as THREE.Bone).isBone) {
        foundBones[obj.name] = obj;
      }
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;

        if (variant === 'xbot' && mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const clonedMats = mats.map((m) => {
            const cm = m.clone();
            if (cm instanceof THREE.MeshStandardMaterial) {
              if (cm.name.includes('Beta_HighLimbs')) {
                cm.color.set(jacketColor);
                cm.roughness = 0.38;
                cm.metalness = 0.22;
              } else if (cm.name.includes('Beta_Joints')) {
                cm.color.set('#0f172a');
                cm.emissive.set(isLocal ? '#22d3ee' : jacketColor);
                cm.emissiveIntensity = isLocal ? 0.35 : 0.18;
                cm.roughness = 0.3;
                cm.metalness = 0.72;
              }
            }
            return cm;
          });
          mesh.material = Array.isArray(mesh.material) ? clonedMats : clonedMats[0];
        }
      }
    });

    return {
      rigRoot: cloned,
      normScale: factor,
      groundOffset: offset,
      bones: foundBones,
    };
  }, [gltf.scene, variant, jacketColor, isLocal]);

  const mixer = useMemo(() => new THREE.AnimationMixer(rigRoot), [rigRoot]);
  const actionsRef = useRef<Record<string, THREE.AnimationAction>>({});
  const currentClipRef = useRef<string | null>(null);

  useEffect(() => {
    const map: Record<string, THREE.AnimationAction> = {};
    for (const clip of gltf.animations) {
      map[clip.name] = mixer.clipAction(clip);
    }
    actionsRef.current = map;

    const initialName =
      variant === 'michelle'
        ? map.SambaDance
          ? 'SambaDance'
          : gltf.animations[0]?.name
        : map.idle
          ? 'idle'
          : gltf.animations[0]?.name;

    if (initialName && map[initialName]) {
      map[initialName].reset().play();
      currentClipRef.current = initialName;
    }

    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(rigRoot);
    };
  }, [gltf.animations, mixer, rigRoot, variant]);

  useEffect(() => {
    if (variant === 'michelle') return;
    const map = actionsRef.current;
    let target = 'idle';
    if (animState === 'walk') target = map.walk ? 'walk' : 'idle';
    else if (animState === 'run') target = map.run ? 'run' : map.walk ? 'walk' : 'idle';
    else if (animState === 'cheer') target = map.agree ? 'agree' : 'idle';
    else if (animState === 'sit') target = map.idle ? 'idle' : 'idle';

    if (currentClipRef.current === target || !map[target]) return;
    const prev = currentClipRef.current ? map[currentClipRef.current] : null;
    const next = map[target];
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
    if (prev) {
      prev.crossFadeTo(next, 0.22, true);
    }
    currentClipRef.current = target;
  }, [animState, variant]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    mixer.update(dt);

    if (animState === 'sit' && variant === 'xbot') {
      const lHip = bones['mixamorigLeftUpLeg'] ?? bones['mixamorig:LeftUpLeg'];
      const rHip = bones['mixamorigRightUpLeg'] ?? bones['mixamorig:RightUpLeg'];
      const lKnee = bones['mixamorigLeftLeg'] ?? bones['mixamorig:LeftLeg'];
      const rKnee = bones['mixamorigRightLeg'] ?? bones['mixamorig:RightLeg'];
      if (lHip && rHip && lKnee && rKnee) {
        lHip.rotation.x = -1.42;
        rHip.rotation.x = -1.42;
        lKnee.rotation.x = 1.48;
        rKnee.rotation.x = 1.48;
      }
    }
  });

  return (
    <group
      position={[0, groundOffset + (animState === 'sit' ? -0.16 : 0), 0]}
      rotation={[0, Math.PI, 0]}
      scale={normScale}
    >
      <primitive object={rigRoot} />
    </group>
  );
}

export function AvatarMesh({
  name,
  role,
  variant = 'xbot',
  position,
  yaw,
  animState,
  jacketColor = '#0ea5e9',
  showLabel = true,
  isLocal = false,
}: AvatarMeshProps) {
  const labelTex = useMemo(() => {
    if (!showLabel || !name) return null;
    return createNameplateTexture(name, role);
  }, [showLabel, name, role]);

  useEffect(() => {
    return () => {
      labelTex?.dispose();
    };
  }, [labelTex]);

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.32, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.38} depthWrite={false} />
      </mesh>

      <Suspense fallback={null}>
        <RiggedHumanoid
          variant={variant}
          jacketColor={jacketColor}
          isLocal={isLocal}
          animState={animState}
        />
      </Suspense>

      {labelTex && (
        <sprite position={[0, 1.98, 0]} scale={[1.18, 0.23, 1]}>
          <spriteMaterial map={labelTex} transparent depthWrite={false} />
        </sprite>
      )}
    </group>
  );
}
