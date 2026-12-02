import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js'
import { STLExporter } from 'three/addons/exporters/STLExporter.js'
import { createGeometry, createMaterial, disposeObject } from './geometry'
import type { SceneObjectMeta, TransformMode, ViewPreset } from './types'

type Theme = 'light' | 'dark'

interface Callbacks {
  onSelect: (id: string | null) => void
  onTransformEnd: (object: SceneObjectMeta) => void
  onStats: (stats: { fps: number; triangles: number }) => void
}

const LIGHT = {
  background: '#e9e7e1',
  ground: '#e2e0d9',
  grid: '#c5c2b8',
  gridCenter: '#aba79b',
  selection: '#ff5a36',
}

const DARK = {
  background: '#161615',
  ground: '#1b1b19',
  grid: '#33332f',
  gridCenter: '#4b4a44',
  selection: '#ff6b46',
}

export class SceneManager {
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(38, 1, 0.05, 200)
  readonly renderer: THREE.WebGLRenderer
  readonly controls: OrbitControls
  readonly transform: TransformControls

  private container: HTMLElement
  private callbacks: Callbacks
  private meshes = new Map<string, THREE.Mesh>()
  private geometryKeys = new Map<string, string>()
  private selectedId: string | null = null
  private gizmoVisible = true
  private transformHelper: THREE.Object3D
  private selectionBox: THREE.BoxHelper
  private ground: THREE.Mesh
  private grid: THREE.GridHelper
  private hemisphere: THREE.HemisphereLight
  private keyLight: THREE.DirectionalLight
  private rimLight: THREE.DirectionalLight
  private fillLight: THREE.DirectionalLight
  private frame = 0
  private raf = 0
  private resizeObserver: ResizeObserver
  private raycaster = new THREE.Raycaster()
  private pointer = new THREE.Vector2()
  private pointerDown = { x: 0, y: 0 }
  private transformDragging = false
  private fpsFrames = 0
  private fpsLast = performance.now()
  private currentFps = 60
  private statsLast = performance.now()
  private cameraGoal: { position: THREE.Vector3; target: THREE.Vector3 } | null = null
  private theme: Theme = 'light'
  private disposed = false

  constructor(container: HTMLElement, callbacks: Callbacks) {
    this.container = container
    this.callbacks = callbacks

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.domElement.className = 'viewport-canvas'
    container.appendChild(this.renderer.domElement)

    this.camera.position.set(5.2, 4.1, 6.4)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.075
    this.controls.target.set(0, 1.05, 0)
    this.controls.minDistance = 1.2
    this.controls.maxDistance = 32
    this.controls.maxPolarAngle = Math.PI * 0.495
    this.controls.update()

    this.scene.background = new THREE.Color(LIGHT.background)

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    const environment = new RoomEnvironment()
    this.scene.environment = pmrem.fromScene(environment, 0.04).texture
    environment.dispose()
    pmrem.dispose()

    this.hemisphere = new THREE.HemisphereLight(0xfff8ee, 0x726f65, 1.7)
    this.scene.add(this.hemisphere)

    this.keyLight = new THREE.DirectionalLight(0xfff5e6, 4.2)
    this.keyLight.position.set(5, 9, 5)
    this.keyLight.castShadow = true
    this.keyLight.shadow.mapSize.set(2048, 2048)
    this.keyLight.shadow.camera.left = -8
    this.keyLight.shadow.camera.right = 8
    this.keyLight.shadow.camera.top = 8
    this.keyLight.shadow.camera.bottom = -8
    this.keyLight.shadow.camera.near = 0.1
    this.keyLight.shadow.camera.far = 30
    this.keyLight.shadow.bias = -0.0004
    this.keyLight.shadow.radius = 3
    this.scene.add(this.keyLight)

    this.rimLight = new THREE.DirectionalLight(0xcfd9ff, 2.1)
    this.rimLight.position.set(-6, 4, -5)
    this.scene.add(this.rimLight)

    this.fillLight = new THREE.DirectionalLight(0xffd8bd, 0.9)
    this.fillLight.position.set(-4, 2, 6)
    this.scene.add(this.fillLight)

    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ color: LIGHT.ground, roughness: 0.97, metalness: 0 }),
    )
    this.ground.rotation.x = -Math.PI / 2
    this.ground.receiveShadow = true
    this.ground.userData.helper = true
    this.scene.add(this.ground)

    this.grid = new THREE.GridHelper(24, 24, LIGHT.gridCenter, LIGHT.grid)
    this.grid.position.y = 0.002
    const gridMaterials = Array.isArray(this.grid.material) ? this.grid.material : [this.grid.material]
    gridMaterials.forEach((material) => {
      material.transparent = true
      material.opacity = 0.62
    })
    this.scene.add(this.grid)

    this.transform = new TransformControls(this.camera, this.renderer.domElement)
    this.transform.setSize(0.85)
    const helper = (this.transform as unknown as { getHelper?: () => THREE.Object3D }).getHelper
      ? (this.transform as unknown as { getHelper: () => THREE.Object3D }).getHelper()
      : (this.transform as unknown as THREE.Object3D)
    this.transformHelper = helper
    this.scene.add(helper)

    this.transform.addEventListener('dragging-changed', (event) => {
      const dragging = Boolean((event as unknown as { value: boolean }).value)
      this.transformDragging = dragging
      this.controls.enabled = !dragging
      if (dragging) this.cameraGoal = null
    })

    this.transform.addEventListener('objectChange', () => {
      this.updateSelectionBox()
    })

    this.transform.addEventListener('mouseUp', () => {
      const mesh = this.getSelectedMesh()
      if (!mesh) return
      const meta = this.meshToMeta(mesh)
      this.callbacks.onTransformEnd(meta)
    })

    this.selectionBox = new THREE.BoxHelper(new THREE.Object3D(), LIGHT.selection)
    this.selectionBox.visible = false
    const selectionMaterial = this.selectionBox.material as THREE.LineBasicMaterial
    selectionMaterial.transparent = true
    selectionMaterial.opacity = 0.9
    this.selectionBox.userData.helper = true
    this.scene.add(this.selectionBox)

    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown)
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp)
    this.controls.addEventListener('start', () => {
      this.cameraGoal = null
    })

    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(container)
    this.resize()
    this.animate()
  }

  private resize() {
    const width = this.container.clientWidth
    const height = this.container.clientHeight
    if (!width || !height) return
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  private onPointerDown = (event: PointerEvent) => {
    this.pointerDown = { x: event.clientX, y: event.clientY }
  }

  private onPointerUp = (event: PointerEvent) => {
    if (this.transformDragging) return
    const moved = Math.hypot(event.clientX - this.pointerDown.x, event.clientY - this.pointerDown.y)
    if (moved > 4) return
    if (event.button !== 0) return

    const rect = this.renderer.domElement.getBoundingClientRect()
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    this.raycaster.setFromCamera(this.pointer, this.camera)

    const candidates = [...this.meshes.values()].filter((mesh) => mesh.visible)
    const hits = this.raycaster.intersectObjects(candidates, false)
    const nextId = hits.length > 0 ? (hits[0].object.userData.id as string) : null
    this.setSelected(nextId)
    this.callbacks.onSelect(nextId)
  }

  setSelected(id: string | null) {
    this.selectedId = id
    const mesh = this.getSelectedMesh()
    if (mesh) {
      if (this.gizmoVisible) this.transform.attach(mesh)
      this.selectionBox.setFromObject(mesh)
      this.selectionBox.visible = true
    } else {
      this.transform.detach()
      this.selectionBox.visible = false
    }
  }

  setTransformMode(mode: TransformMode) {
    this.transform.setMode(mode)
  }

  setGizmoVisible(visible: boolean) {
    this.gizmoVisible = visible
    if (!visible) {
      this.transform.detach()
    } else {
      const mesh = this.getSelectedMesh()
      if (mesh) this.transform.attach(mesh)
    }
  }

  setGridVisible(visible: boolean) {
    this.grid.visible = visible
  }

  setTheme(theme: Theme) {
    this.theme = theme
    const palette = theme === 'light' ? LIGHT : DARK
    const dark = theme === 'dark'
    this.renderer.toneMappingExposure = dark ? 0.9 : 1.05
    this.hemisphere.intensity = dark ? 0.55 : 1.7
    this.keyLight.intensity = dark ? 2.6 : 4.2
    this.rimLight.intensity = dark ? 1.2 : 2.1
    this.fillLight.intensity = dark ? 0.38 : 0.9
    ;(this.scene.background as THREE.Color).set(palette.background)
    const groundMaterial = this.ground.material as THREE.MeshStandardMaterial
    groundMaterial.color.set(dark ? '#090908' : palette.ground)
    groundMaterial.envMapIntensity = dark ? 0.18 : 0.7
    const gridMaterials = Array.isArray(this.grid.material) ? this.grid.material : [this.grid.material]
    gridMaterials.forEach((material) => material.color.set('#ffffff'))
    const colors = (this.grid.geometry.getAttribute('color') as THREE.BufferAttribute) ?? null
    if (colors) {
      const center = new THREE.Color(palette.gridCenter)
      const line = new THREE.Color(palette.grid)
      for (let i = 0; i < colors.count; i += 1) {
        const color = i < 2 ? center : line
        colors.setXYZ(i, color.r, color.g, color.b)
      }
      colors.needsUpdate = true
    }
    ;(this.selectionBox.material as THREE.LineBasicMaterial).color.set(palette.selection)
    this.selectionBox.visible = Boolean(this.getSelectedMesh())
  }

  setView(view: ViewPreset) {
    const target = new THREE.Vector3(0, 1, 0)
    const mesh = this.getSelectedMesh()
    if (mesh) {
      const box = new THREE.Box3().setFromObject(mesh)
      box.getCenter(target)
    }
    const distance = 7
    let position: THREE.Vector3
    switch (view) {
      case 'front':
        position = new THREE.Vector3(target.x, target.y, target.z + distance)
        break
      case 'side':
        position = new THREE.Vector3(target.x + distance, target.y, target.z)
        break
      case 'top':
        position = new THREE.Vector3(target.x, target.y + distance, target.z + 0.001)
        break
      default:
        position = new THREE.Vector3(target.x + 5.2, target.y + 3.2, target.z + 5.7)
    }
    this.cameraGoal = { position, target }
  }

  focusSelected() {
    const mesh = this.getSelectedMesh()
    if (!mesh) return
    const box = new THREE.Box3().setFromObject(mesh)
    const sphere = box.getBoundingSphere(new THREE.Sphere())
    const distance = Math.max(2.2, sphere.radius * 3.4)
    const direction = this.camera.position.clone().sub(this.controls.target).normalize()
    this.cameraGoal = {
      position: sphere.center.clone().add(direction.multiplyScalar(distance)),
      target: sphere.center.clone(),
    }
  }

  private getSelectedMesh(): THREE.Mesh | null {
    if (!this.selectedId) return null
    return this.meshes.get(this.selectedId) ?? null
  }

  private updateSelectionBox() {
    const mesh = this.getSelectedMesh()
    if (!mesh) {
      this.selectionBox.visible = false
      return
    }
    this.selectionBox.setFromObject(mesh)
    this.selectionBox.visible = true
  }

  syncObjects(objects: SceneObjectMeta[]) {
    const liveIds = new Set(objects.map((object) => object.id))
    for (const [id, mesh] of this.meshes) {
      if (!liveIds.has(id)) {
        if (this.selectedId === id) this.setSelected(null)
        this.scene.remove(mesh)
        disposeObject(mesh)
        this.meshes.delete(id)
        this.geometryKeys.delete(id)
      }
    }

    for (const meta of objects) {
      let mesh = this.meshes.get(meta.id)
      if (!mesh) {
        const material = createMaterial(meta)
        mesh = new THREE.Mesh(createGeometry(meta.kind, meta.params), material)
        mesh.castShadow = meta.kind !== 'plane'
        mesh.receiveShadow = true
        mesh.userData.id = meta.id
        mesh.userData.kind = meta.kind
        this.scene.add(mesh)
        this.meshes.set(meta.id, mesh)
        this.geometryKeys.set(meta.id, this.geomKey(meta))
      } else {
        const key = this.geomKey(meta)
        if (this.geometryKeys.get(meta.id) !== key) {
          mesh.geometry.dispose()
          mesh.geometry = createGeometry(meta.kind, meta.params)
          this.geometryKeys.set(meta.id, key)
        }
      }

      mesh.name = meta.name
      mesh.position.fromArray(meta.position)
      mesh.rotation.fromArray(meta.rotation)
      mesh.scale.fromArray(meta.scale)
      mesh.visible = meta.visible
      mesh.castShadow = meta.kind !== 'plane'
      mesh.receiveShadow = true

      const material = mesh.material as THREE.MeshPhysicalMaterial
      const glass = meta.material.transmission > 0.02
      material.color.set(meta.material.color)
      material.roughness = meta.material.roughness
      material.metalness = meta.material.metalness
      material.opacity = meta.material.opacity
      material.transmission = meta.material.transmission
      material.thickness = glass ? 0.7 : 0
      material.transparent = glass || meta.material.opacity < 1
      material.wireframe = meta.material.wireframe
      material.depthWrite = !glass
      material.side = meta.kind === 'plane' ? THREE.DoubleSide : THREE.FrontSide
      material.needsUpdate = true
    }

    if (this.selectedId && !this.meshes.has(this.selectedId)) {
      this.setSelected(null)
    } else {
      this.updateSelectionBox()
    }
  }

  private geomKey(meta: SceneObjectMeta) {
    return `${meta.kind}:${JSON.stringify(meta.params)}`
  }

  private meshToMeta(mesh: THREE.Mesh): SceneObjectMeta {
    return {
      id: mesh.userData.id as string,
      name: mesh.name,
      kind: mesh.userData.kind as SceneObjectMeta['kind'],
      params: {},
      position: mesh.position.toArray() as [number, number, number],
      rotation: [mesh.rotation.x, mesh.rotation.y, mesh.rotation.z],
      scale: mesh.scale.toArray() as [number, number, number],
      material: {
        color: `#${(mesh.material as THREE.MeshPhysicalMaterial).color.getHexString()}`,
        roughness: (mesh.material as THREE.MeshPhysicalMaterial).roughness,
        metalness: (mesh.material as THREE.MeshPhysicalMaterial).metalness,
        opacity: (mesh.material as THREE.MeshPhysicalMaterial).opacity,
        transmission: (mesh.material as THREE.MeshPhysicalMaterial).transmission,
        wireframe: (mesh.material as THREE.MeshPhysicalMaterial).wireframe,
      },
      visible: mesh.visible,
    }
  }

  private animate = () => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.animate)
    this.frame += 1

    if (this.cameraGoal) {
      this.camera.position.lerp(this.cameraGoal.position, 0.12)
      this.controls.target.lerp(this.cameraGoal.target, 0.12)
      if (
        this.camera.position.distanceTo(this.cameraGoal.position) < 0.015 &&
        this.controls.target.distanceTo(this.cameraGoal.target) < 0.015
      ) {
        this.camera.position.copy(this.cameraGoal.position)
        this.controls.target.copy(this.cameraGoal.target)
        this.cameraGoal = null
      }
    }

    this.controls.update()
    this.renderer.render(this.scene, this.camera)

    this.fpsFrames += 1
    const now = performance.now()
    if (now - this.fpsLast >= 700) {
      this.currentFps = Math.round((this.fpsFrames * 1000) / (now - this.fpsLast))
      this.fpsFrames = 0
      this.fpsLast = now
    }
    if (now - this.statsLast > 900) {
      let triangles = 0
      this.meshes.forEach((mesh) => {
        const geometry = mesh.geometry
        triangles += geometry.index ? geometry.index.count / 3 : geometry.attributes.position.count / 3
      })
      this.callbacks.onStats({ fps: this.currentFps, triangles: Math.round(triangles) })
      this.statsLast = now
    }
  }

  private exportGroup() {
    const group = new THREE.Group()
    this.meshes.forEach((mesh) => {
      if (!mesh.visible) return
      const clone = mesh.clone()
      clone.position.copy(mesh.position)
      clone.rotation.copy(mesh.rotation)
      clone.scale.copy(mesh.scale)
      group.add(clone)
    })
    return group
  }

  async exportModel(format: 'glb' | 'obj' | 'stl'): Promise<Blob> {
    const group = this.exportGroup()
    if (format === 'glb') {
      const exporter = new GLTFExporter()
      const result = await exporter.parseAsync(group, { binary: true, onlyVisible: true })
      return new Blob([result as ArrayBuffer], { type: 'model/gltf-binary' })
    }
    if (format === 'obj') {
      const exporter = new OBJExporter()
      return new Blob([exporter.parse(group)], { type: 'text/plain' })
    }
    const exporter = new STLExporter()
    return new Blob([exporter.parse(group, { binary: true })], { type: 'model/stl' })
  }

  captureImage(): string {
    const selectionVisible = this.selectionBox.visible
    const helperVisible = this.transformHelper.visible
    this.selectionBox.visible = false
    this.transformHelper.visible = false
    this.renderer.render(this.scene, this.camera)
    const data = this.renderer.domElement.toDataURL('image/png')
    this.selectionBox.visible = selectionVisible
    this.transformHelper.visible = helperVisible
    this.renderer.render(this.scene, this.camera)
    return data
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.resizeObserver.disconnect()
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown)
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp)
    this.controls.dispose()
    this.transform.dispose()
    this.meshes.forEach((mesh) => {
      this.scene.remove(mesh)
      disposeObject(mesh)
    })
    this.meshes.clear()
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose()
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        materials.forEach((material) => material.dispose())
      }
    })
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
