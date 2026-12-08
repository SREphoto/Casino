import { Component, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

import { assetUrl, DRACO_DECODER_PATH } from '../../utils/assetUrl';

// Configure local Three.js Draco decoder so Draco-compressed GLBs load offline with zero CDN latency
useGLTF.setDecoderPath(DRACO_DECODER_PATH);

interface ModelAssetProps {
  url: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
  targetHeight?: number;
  groundToFloor?: boolean;
  centerXZ?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  onMaterial?: (mat: THREE.MeshStandardMaterial, meshName: string) => void;
}

class ModelErrorBoundary extends Component<
  { fallback?: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return this.props.fallback ?? null;
    return this.props.children;
  }
}

function InnerModelAsset({
  url,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  targetHeight,
  groundToFloor = false,
  centerXZ = false,
  castShadow = true,
  receiveShadow = true,
  onMaterial,
}: ModelAssetProps) {
  const gltf = useGLTF(assetUrl(url), DRACO_DECODER_PATH);

  const prepared = useMemo(() => {
    const clone = gltf.scene.clone(true);

    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = castShadow;
        mesh.receiveShadow = receiveShadow;
        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => m.clone());
        } else if (mesh.material) {
          mesh.material = mesh.material.clone();
        }
      }
    });

    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);

    if (targetHeight && size.y > 0.001) {
      const uniformFactor = targetHeight / size.y;
      clone.scale.multiplyScalar(uniformFactor);
      clone.updateMatrixWorld(true);
      box.setFromObject(clone);
    }

    const center = new THREE.Vector3();
    box.getCenter(center);

    if (centerXZ) {
      clone.position.x -= center.x;
      clone.position.z -= center.z;
    }
    if (groundToFloor) {
      clone.position.y -= box.min.y;
    }

    return clone;
  }, [gltf.scene, targetHeight, groundToFloor, centerXZ, castShadow, receiveShadow]);

  useEffect(() => {
    if (!onMaterial) return;
    prepared.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          if (m instanceof THREE.MeshStandardMaterial) {
            onMaterial(m, mesh.name);
          }
        }
      }
    });
  }, [prepared, onMaterial]);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <primitive object={prepared} />
    </group>
  );
}

export function ModelAsset(props: ModelAssetProps) {
  return (
    <ModelErrorBoundary>
      <Suspense fallback={null}>
        <InnerModelAsset {...props} />
      </Suspense>
    </ModelErrorBoundary>
  );
}

export const CORE_PRELOAD_MODELS = [
  '/models/venue/gas_station.glb',
  '/models/hero/hero_slot_cabinet.glb',
  '/models/hero/hero_muscle_car.glb',
  '/models/avatars/Xbot.glb',
  '/models/avatars/Michelle.glb',
  '/models/polyhaven/bar_chair_round_01.glb',
  '/models/polyhaven/bar_chair_lod.glb',
  '/models/polyhaven/CashRegister_01.glb',
  '/models/polyhaven/Chandelier_01.glb',
];

export function preloadCoreModels() {
  for (const url of CORE_PRELOAD_MODELS) {
    useGLTF.preload(assetUrl(url), DRACO_DECODER_PATH);
  }
}
