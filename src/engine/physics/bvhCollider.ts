import * as THREE from 'three';
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';

let bvhPatched = false;
export function ensureBVHPatched() {
  if (bvhPatched) return;
  bvhPatched = true;
  (
    THREE.BufferGeometry.prototype as unknown as {
      computeBoundsTree: typeof computeBoundsTree;
    }
  ).computeBoundsTree = computeBoundsTree;
  (
    THREE.BufferGeometry.prototype as unknown as {
      disposeBoundsTree: typeof disposeBoundsTree;
    }
  ).disposeBoundsTree = disposeBoundsTree;
  THREE.Mesh.prototype.raycast = acceleratedRaycast;
}

export interface ColliderBox {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

/**
 * Merges simplified AABB architectural colliders into a single indexed BufferGeometry
 * and computes a three-mesh-bvh BoundsTree for O(log N) capsule push-out and camera raycasts.
 */
export function buildStaticColliderBVH(boxes: ColliderBox[]): THREE.Mesh {
  ensureBVHPatched();

  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const basePos = unitBox.attributes.position;
  const baseNorm = unitBox.attributes.normal;
  const baseIndex = unitBox.getIndex()!;

  let vertOffset = 0;

  for (const box of boxes) {
    const sx = Math.max(0.01, box.maxX - box.minX);
    const sy = Math.max(0.01, box.maxY - box.minY);
    const sz = Math.max(0.01, box.maxZ - box.minZ);
    const cx = (box.minX + box.maxX) * 0.5;
    const cy = (box.minY + box.maxY) * 0.5;
    const cz = (box.minZ + box.maxZ) * 0.5;

    for (let i = 0; i < basePos.count; i++) {
      positions.push(
        basePos.getX(i) * sx + cx,
        basePos.getY(i) * sy + cy,
        basePos.getZ(i) * sz + cz
      );
      normals.push(baseNorm.getX(i), baseNorm.getY(i), baseNorm.getZ(i));
    }

    for (let i = 0; i < baseIndex.count; i++) {
      indices.push(baseIndex.getX(i) + vertOffset);
    }

    vertOffset += basePos.count;
  }

  unitBox.dispose();

  const mergedGeo = new THREE.BufferGeometry();
  mergedGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  mergedGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  mergedGeo.setIndex(indices);
  (mergedGeo as unknown as { computeBoundsTree: () => void }).computeBoundsTree();

  const colliderMesh = new THREE.Mesh(
    mergedGeo,
    new THREE.MeshBasicMaterial({ visible: false, side: THREE.FrontSide })
  );
  colliderMesh.name = 'StaticWorldBVHCollider';
  colliderMesh.updateMatrixWorld(true);
  return colliderMesh;
}

const _capsuleSegA = new THREE.Vector3();
const _capsuleSegB = new THREE.Vector3();
const _closestTriPt = new THREE.Vector3();
const _closestSegPt = new THREE.Vector3();
const _delta = new THREE.Vector3();
const _boxExpand = new THREE.Box3();
const _triBox = new THREE.Box3();

/**
 * Resolves player capsule movement against the BVH static collider with smooth wall-sliding
 * and optional floor elevation function (e.g., exterior asphalt vs raised C-store slab).
 */
export function resolveCapsuleMovement(
  colliderMesh: THREE.Mesh,
  position: THREE.Vector3,
  desiredDelta: THREE.Vector3,
  radius = 0.32,
  height = 1.72,
  getGroundY?: (x: number, z: number) => number
): void {
  const bvh = (
    colliderMesh.geometry as unknown as {
      boundsTree?: {
        shapecast: (callbacks: {
          intersectsBounds: (box: THREE.Box3) => boolean;
          intersectsTriangle: (tri: THREE.Triangle) => boolean;
        }) => void;
      };
    }
  ).boundsTree;

  position.add(desiredDelta);
  const floorY = getGroundY ? getGroundY(position.x, position.z) : 0;
  position.y = floorY;

  if (!bvh) return;

  for (let iter = 0; iter < 2; iter++) {
    _capsuleSegA.set(position.x, position.y + radius, position.z);
    _capsuleSegB.set(position.x, position.y + height - radius, position.z);

    _boxExpand.setFromPoints([_capsuleSegA, _capsuleSegB]);
    _boxExpand.expandByScalar(radius + 0.05);

    bvh.shapecast({
      intersectsBounds: (box) => box.intersectsBox(_boxExpand),
      intersectsTriangle: (tri) => {
        _triBox.setFromPoints([tri.a, tri.b, tri.c]);
        if (!_triBox.intersectsBox(_boxExpand)) return false;

        const segSamples = [0, 0.45, 0.9];
        for (const t of segSamples) {
          _closestSegPt.lerpVectors(_capsuleSegA, _capsuleSegB, t);
          tri.closestPointToPoint(_closestSegPt, _closestTriPt);
          _delta.subVectors(_closestSegPt, _closestTriPt);
          _delta.y = 0;
          const distSq = _delta.lengthSq();
          if (distSq < radius * radius) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            if (dist > 1e-5) {
              _delta.multiplyScalar(push / dist);
            } else {
              tri.getMidpoint(_closestTriPt);
              _delta.subVectors(_closestSegPt, _closestTriPt);
              _delta.y = 0;
              if (_delta.lengthSq() < 1e-6) _delta.set(0, 0, 1);
              _delta.normalize().multiplyScalar(radius);
            }
            position.x += _delta.x;
            position.z += _delta.z;
            _capsuleSegA.x = position.x;
            _capsuleSegA.z = position.z;
            _capsuleSegB.x = position.x;
            _capsuleSegB.z = position.z;
          }
        }
        return false;
      },
    });
  }

  if (getGroundY) {
    position.y = getGroundY(position.x, position.z);
  }
}
