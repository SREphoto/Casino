import { Component, Suspense, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { assetUrl, DRACO_DECODER_PATH } from '../../utils/assetUrl';

export interface ModelInstanceSpec {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  colorsByMatName?: Record<string, string>;
}

interface InstancedModelGroupProps {
  url: string;
  instances: ModelInstanceSpec[];
  targetHeight?: number;
  groundToFloor?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

class InstanceErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

interface SubMeshEntry {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  localMatrix: THREE.Matrix4;
  matName: string;
}

function InnerInstancedModelGroup({
  url,
  instances,
  targetHeight,
  groundToFloor = true,
  castShadow = true,
  receiveShadow = true,
}: InstancedModelGroupProps) {
  const gltf = useGLTF(assetUrl(url), DRACO_DECODER_PATH);
  const meshRefs = useRef<(THREE.InstancedMesh | null)[]>([]);

  const { subMeshes, normScale, yShift } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);

    const factor = targetHeight && size.y > 0.001 ? targetHeight / size.y : 1;
    const minYAfterScale = box.min.y * factor;
    const shiftY = groundToFloor ? -minYAfterScale : 0;

    const entries: SubMeshEntry[] = [];
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const baseMat = mats[0].clone();
        entries.push({
          geometry: mesh.geometry,
          material: baseMat,
          localMatrix: mesh.matrixWorld.clone(),
          matName: baseMat.name || mesh.name,
        });
      }
    });

    return { subMeshes: entries, normScale: factor, yShift: shiftY };
  }, [gltf.scene, targetHeight, groundToFloor]);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const instMat = new THREE.Matrix4();
    const scaleVec = new THREE.Vector3();
    const color = new THREE.Color();

    subMeshes.forEach((entry, sIdx) => {
      const iMesh = meshRefs.current[sIdx];
      if (!iMesh) return;

      let usedColors = false;
      instances.forEach((inst, iIdx) => {
        const s = (inst.scale ?? 1) * normScale;
        scaleVec.set(s, s, s);
        dummy.position.set(inst.position[0], inst.position[1] + yShift, inst.position[2]);
        dummy.rotation.set(0, inst.rotationY ?? 0, 0);
        dummy.scale.copy(scaleVec);
        dummy.updateMatrix();

        instMat.multiplyMatrices(dummy.matrix, entry.localMatrix);
        iMesh.setMatrixAt(iIdx, instMat);

        const customHex = inst.colorsByMatName?.[entry.matName];
        if (customHex) {
          usedColors = true;
          color.set(customHex);
          iMesh.setColorAt(iIdx, color);
        } else if (inst.colorsByMatName) {
          color.set('#ffffff');
          iMesh.setColorAt(iIdx, color);
        }
      });

      if (usedColors && entry.material instanceof THREE.MeshStandardMaterial) {
        entry.material.color.set('#ffffff');
        if (entry.matName === 'Mat_TrimAccent' || entry.matName === 'Mat_TopperGlow') {
          entry.material.emissive.set('#222222');
          entry.material.emissiveIntensity = 0.45;
        }
      }

      iMesh.instanceMatrix.needsUpdate = true;
      if (usedColors && iMesh.instanceColor) {
        iMesh.instanceColor.needsUpdate = true;
      }
      iMesh.computeBoundingSphere();
    });
  }, [subMeshes, instances, normScale, yShift]);

  if (instances.length === 0) return null;

  return (
    <group>
      {subMeshes.map((entry, idx) => (
        <instancedMesh
          key={`${url}-${idx}`}
          ref={(el) => {
            meshRefs.current[idx] = el;
          }}
          args={[entry.geometry, entry.material, instances.length]}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}

export function InstancedModelGroup(props: InstancedModelGroupProps) {
  return (
    <InstanceErrorBoundary>
      <Suspense fallback={null}>
        <InnerInstancedModelGroup {...props} />
      </Suspense>
    </InstanceErrorBoundary>
  );
}
