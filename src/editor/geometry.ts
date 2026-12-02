import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { PrimitiveKind, SceneObjectMeta } from './types'

const clamp = THREE.MathUtils.clamp

export function createGeometry(kind: PrimitiveKind, params: Record<string, number>): THREE.BufferGeometry {
  switch (kind) {
    case 'box': {
      const radius = clamp(params.radius ?? 0, 0, Math.min(params.width, params.height, params.depth) * 0.49)
      return new RoundedBoxGeometry(params.width, params.height, params.depth, 4, radius)
    }
    case 'sphere':
      return new THREE.SphereGeometry(params.radius, 56, 36)
    case 'cylinder':
      return new THREE.CylinderGeometry(params.radiusTop, params.radiusBottom, params.height, 64, 1)
    case 'cone':
      return new THREE.ConeGeometry(params.radius, params.height, 64, 1)
    case 'torus':
      return new THREE.TorusGeometry(params.radius, params.tube, 32, 96)
    case 'knot':
      return new THREE.TorusKnotGeometry(params.radius, params.tube, 160, 24, 2, 3)
    case 'plane':
      return new THREE.PlaneGeometry(params.width, params.height, 1, 1)
    default:
      return new THREE.BoxGeometry(1, 1, 1)
  }
}

export function createMaterial(meta: SceneObjectMeta): THREE.MeshPhysicalMaterial {
  const glass = meta.material.transmission > 0.02
  return new THREE.MeshPhysicalMaterial({
    color: meta.material.color,
    roughness: meta.material.roughness,
    metalness: meta.material.metalness,
    opacity: meta.material.opacity,
    transparent: glass || meta.material.opacity < 1,
    transmission: meta.material.transmission,
    thickness: glass ? 0.7 : 0,
    ior: glass ? 1.46 : 1.5,
    clearcoat: glass ? 0.25 : 0.08,
    clearcoatRoughness: 0.22,
    wireframe: meta.material.wireframe,
    side: meta.kind === 'plane' ? THREE.DoubleSide : THREE.FrontSide,
    envMapIntensity: 1.1,
    depthWrite: !glass,
  })
}

export function disposeObject(mesh: THREE.Object3D) {
  mesh.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose()
      const materials = Array.isArray(child.material) ? child.material : [child.material]
      materials.forEach((material) => material.dispose())
    }
  })
}
