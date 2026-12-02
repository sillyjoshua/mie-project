export type PrimitiveKind =
  | 'box'
  | 'sphere'
  | 'cylinder'
  | 'cone'
  | 'torus'
  | 'knot'
  | 'plane'

export type Vec3 = [number, number, number]

export interface MaterialMeta {
  color: string
  roughness: number
  metalness: number
  opacity: number
  transmission: number
  wireframe: boolean
}

export interface SceneObjectMeta {
  id: string
  name: string
  kind: PrimitiveKind
  params: Record<string, number>
  position: Vec3
  rotation: Vec3
  scale: Vec3
  material: MaterialMeta
  visible: boolean
}

export interface SceneSnapshot {
  objects: SceneObjectMeta[]
  selectedId: string | null
  name: string
}

export type TransformMode = 'translate' | 'rotate' | 'scale'

export type ViewPreset = 'perspective' | 'front' | 'side' | 'top'

export interface ParamDef {
  key: string
  label: string
  min: number
  max: number
  step: number
}

export interface PrimitiveDef {
  kind: PrimitiveKind
  label: string
  params: Record<string, number>
  paramDefs: ParamDef[]
}

export const PRIMITIVES: PrimitiveDef[] = [
  {
    kind: 'box',
    label: 'Cube',
    params: { width: 1.2, height: 1.2, depth: 1.2, radius: 0.1 },
    paramDefs: [
      { key: 'width', label: 'Width', min: 0.1, max: 8, step: 0.05 },
      { key: 'height', label: 'Height', min: 0.1, max: 8, step: 0.05 },
      { key: 'depth', label: 'Depth', min: 0.1, max: 8, step: 0.05 },
      { key: 'radius', label: 'Corner', min: 0, max: 0.49, step: 0.01 },
    ],
  },
  {
    kind: 'sphere',
    label: 'Sphere',
    params: { radius: 0.75 },
    paramDefs: [{ key: 'radius', label: 'Radius', min: 0.05, max: 4, step: 0.01 }],
  },
  {
    kind: 'cylinder',
    label: 'Cylinder',
    params: { radiusTop: 0.6, radiusBottom: 0.6, height: 1.3 },
    paramDefs: [
      { key: 'radiusTop', label: 'Top radius', min: 0.01, max: 4, step: 0.01 },
      { key: 'radiusBottom', label: 'Base radius', min: 0.01, max: 4, step: 0.01 },
      { key: 'height', label: 'Height', min: 0.05, max: 8, step: 0.01 },
    ],
  },
  {
    kind: 'cone',
    label: 'Cone',
    params: { radius: 0.7, height: 1.4 },
    paramDefs: [
      { key: 'radius', label: 'Radius', min: 0.05, max: 4, step: 0.01 },
      { key: 'height', label: 'Height', min: 0.05, max: 8, step: 0.01 },
    ],
  },
  {
    kind: 'torus',
    label: 'Torus',
    params: { radius: 0.65, tube: 0.22 },
    paramDefs: [
      { key: 'radius', label: 'Radius', min: 0.1, max: 4, step: 0.01 },
      { key: 'tube', label: 'Thickness', min: 0.02, max: 1.5, step: 0.01 },
    ],
  },
  {
    kind: 'knot',
    label: 'Knot',
    params: { radius: 0.6, tube: 0.18 },
    paramDefs: [
      { key: 'radius', label: 'Radius', min: 0.1, max: 4, step: 0.01 },
      { key: 'tube', label: 'Thickness', min: 0.02, max: 1.2, step: 0.01 },
    ],
  },
  {
    kind: 'plane',
    label: 'Plane',
    params: { width: 2, height: 2 },
    paramDefs: [
      { key: 'width', label: 'Width', min: 0.1, max: 10, step: 0.05 },
      { key: 'height', label: 'Height', min: 0.1, max: 10, step: 0.05 },
    ],
  },
]

export const MATERIAL_PRESETS = [
  { name: 'Clay', color: '#c9b9a3', roughness: 0.88, metalness: 0, transmission: 0 },
  { name: 'Chrome', color: '#e8e8e6', roughness: 0.12, metalness: 1, transmission: 0 },
  { name: 'Ink', color: '#1c1c1a', roughness: 0.42, metalness: 0.25, transmission: 0 },
  { name: 'Coral', color: '#f26a47', roughness: 0.55, metalness: 0.05, transmission: 0 },
  { name: 'Glass', color: '#dfeff1', roughness: 0.06, metalness: 0, transmission: 0.92 },
  { name: 'Moss', color: '#76806a', roughness: 0.7, metalness: 0.08, transmission: 0 },
]

export function makeId() {
  return `mie_${Math.random().toString(36).slice(2, 10)}`
}

function restingHeight(kind: PrimitiveKind, params: Record<string, number>) {
  if (kind === 'plane') return 0.01
  if (kind === 'sphere') return params.radius
  if (kind === 'cylinder' || kind === 'cone') return params.height / 2
  if (kind === 'box') return params.height / 2
  return 0.95
}

export function createObject(kind: PrimitiveKind, overrides: Partial<SceneObjectMeta> = {}): SceneObjectMeta {
  const def = PRIMITIVES.find((p) => p.kind === kind) ?? PRIMITIVES[0]
  const params = { ...def.params }
  return {
    id: makeId(),
    name: `${def.label} ${String(Math.floor(Math.random() * 89) + 10)}`,
    kind,
    params,
    position: [0, restingHeight(kind, params), 0],
    rotation: kind === 'plane' ? [-Math.PI / 2, 0, 0] : [0, 0, 0],
    scale: [1, 1, 1],
    material: {
      color: '#d7c6ae',
      roughness: 0.62,
      metalness: 0.05,
      opacity: 1,
      transmission: 0,
      wireframe: false,
    },
    visible: true,
    ...overrides,
  }
}

export const STARTER_OBJECTS: SceneObjectMeta[] = [
  {
    id: 'mie_starter_knot',
    name: 'Chrome study',
    kind: 'knot',
    params: { radius: 0.66, tube: 0.2 },
    position: [0, 1.85, 0],
    rotation: [0.3, 0.2, 0],
    scale: [1, 1, 1],
    material: {
      color: '#e7e4dd',
      roughness: 0.14,
      metalness: 1,
      opacity: 1,
      transmission: 0,
      wireframe: false,
    },
    visible: true,
  },
  {
    id: 'mie_starter_base',
    name: 'Stone plinth',
    kind: 'cylinder',
    params: { radiusTop: 1.25, radiusBottom: 1.35, height: 0.5 },
    position: [0, 0.25, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    material: {
      color: '#b8ad9c',
      roughness: 0.82,
      metalness: 0,
      opacity: 1,
      transmission: 0,
      wireframe: false,
    },
    visible: true,
  },
]

export function cloneObjects(objects: SceneObjectMeta[]): SceneObjectMeta[] {
  return objects.map((object) => ({
    ...object,
    params: { ...object.params },
    position: [...object.position] as Vec3,
    rotation: [...object.rotation] as Vec3,
    scale: [...object.scale] as Vec3,
    material: { ...object.material },
  }))
}
