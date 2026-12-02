import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { useTheme } from '../lib/theme'

export function HeroScene({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { theme } = useTheme()
  const themeRef = useRef(theme)
  const sceneRef = useRef<{
    renderer: THREE.WebGLRenderer
    scene: THREE.Scene
    camera: THREE.PerspectiveCamera
    group: THREE.Group
    shadow: THREE.Mesh
    frame: number
    target: { x: number; y: number }
    current: { x: number; y: number }
    dragging: boolean
    last: { x: number; y: number }
    raf: number
    resize: ResizeObserver
  } | null>(null)

  useEffect(() => {
    themeRef.current = theme
    const state = sceneRef.current
    if (!state) return
    ;(state.shadow.material as THREE.ShadowMaterial).opacity = theme === 'dark' ? 0.45 : 0.22
  }, [theme])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.domElement.className = 'hero-canvas'
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60)
    camera.position.set(3.4, 2.3, 4.9)
    camera.lookAt(0, 1.18, 0)

    const pmrem = new THREE.PMREMGenerator(renderer)
    const env = new RoomEnvironment()
    scene.environment = pmrem.fromScene(env, 0.04).texture
    env.dispose()
    pmrem.dispose()

    scene.add(new THREE.HemisphereLight(0xfff4e6, 0x67635b, 1.8))

    const key = new THREE.DirectionalLight(0xfff0df, 4.4)
    key.position.set(4, 7, 4)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.camera.left = -4
    key.shadow.camera.right = 4
    key.shadow.camera.top = 4
    key.shadow.camera.bottom = -4
    key.shadow.bias = -0.0005
    scene.add(key)

    const rim = new THREE.DirectionalLight(0xc8d4ff, 2.6)
    rim.position.set(-5, 3, -4)
    scene.add(rim)

    const warm = new THREE.PointLight(0xff9c70, 12, 12)
    warm.position.set(2.5, 1.3, 2.5)
    scene.add(warm)

    const group = new THREE.Group()
    group.position.y = 0.02
    scene.add(group)

    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.34, 1.44, 0.34, 72),
      new THREE.MeshPhysicalMaterial({
        color: 0xb8ad9c,
        roughness: 0.8,
        metalness: 0,
        clearcoat: 0.15,
        clearcoatRoughness: 0.6,
      }),
    )
    pedestal.position.y = 0.17
    pedestal.castShadow = true
    pedestal.receiveShadow = true
    group.add(pedestal)

    const knot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.68, 0.205, 220, 36, 2, 3),
      new THREE.MeshPhysicalMaterial({
        color: 0xf1eee7,
        roughness: 0.11,
        metalness: 1,
        clearcoat: 0.3,
        clearcoatRoughness: 0.15,
        envMapIntensity: 1.35,
      }),
    )
    knot.position.y = 1.55
    knot.rotation.set(0.35, 0.2, 0.1)
    knot.castShadow = true
    group.add(knot)

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 48, 32),
      new THREE.MeshPhysicalMaterial({
        color: 0xf26a47,
        roughness: 0.38,
        metalness: 0.1,
        clearcoat: 0.35,
      }),
    )
    orb.position.set(1.12, 0.58, 0.42)
    orb.castShadow = true
    group.add(orb)

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.ShadowMaterial({ color: 0x1d1a14, opacity: themeRef.current === 'dark' ? 0.45 : 0.22 }),
    )
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = 0.002
    shadow.receiveShadow = true
    scene.add(shadow)

    const target = { x: 0, y: 0 }
    const current = { x: 0, y: 0 }
    let dragging = false
    let last = { x: 0, y: 0 }
    let manualRotation = 0

    const onPointerMove = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      const nx = (event.clientX - rect.left) / rect.width - 0.5
      const ny = (event.clientY - rect.top) / rect.height - 0.5
      if (dragging) {
        manualRotation += (event.clientX - last.x) * 0.008
        target.y += (event.clientY - last.y) * 0.003
        last = { x: event.clientX, y: event.clientY }
      } else {
        target.x = ny * 0.16
        target.y = nx * 0.24
      }
    }

    const onPointerDown = (event: PointerEvent) => {
      dragging = true
      last = { x: event.clientX, y: event.clientY }
      renderer.domElement.setPointerCapture(event.pointerId)
      renderer.domElement.style.cursor = 'grabbing'
    }

    const onPointerUp = (event: PointerEvent) => {
      dragging = false
      if (renderer.domElement.hasPointerCapture(event.pointerId)) {
        renderer.domElement.releasePointerCapture(event.pointerId)
      }
      renderer.domElement.style.cursor = 'grab'
    }

    const onPointerLeave = () => {
      if (!dragging) {
        target.x = 0
        target.y = 0
      }
    }

    renderer.domElement.addEventListener('pointermove', onPointerMove)
    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointerup', onPointerUp)
    renderer.domElement.addEventListener('pointerleave', onPointerLeave)
    renderer.domElement.style.cursor = 'grab'
    renderer.domElement.style.touchAction = 'none'

    const resize = new ResizeObserver(() => {
      const width = container.clientWidth
      const height = container.clientHeight
      if (!width || !height) return
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    })
    resize.observe(container)
    renderer.setSize(container.clientWidth, container.clientHeight, false)
    camera.aspect = container.clientWidth / Math.max(container.clientHeight, 1)
    camera.updateProjectionMatrix()

    let raf = 0
    let frame = 0
    const animate = () => {
      raf = requestAnimationFrame(animate)
      frame += 1
      current.x += (target.x - current.x) * 0.045
      current.y += (target.y - current.y) * 0.045
      if (!dragging) manualRotation += 0.0022
      group.rotation.y = manualRotation + current.y * 0.7
      group.rotation.x = current.x
      knot.rotation.z = 0.1 + Math.sin(frame * 0.006) * 0.08
      orb.position.y = 0.58 + Math.sin(frame * 0.014) * 0.06
      orb.position.x = 1.12 + Math.cos(frame * 0.009) * 0.05
      renderer.render(scene, camera)
    }
    animate()

    sceneRef.current = {
      renderer,
      scene,
      camera,
      group,
      shadow,
      frame,
      target,
      current,
      dragging,
      last,
      raf,
      resize,
    }

    return () => {
      cancelAnimationFrame(raf)
      resize.disconnect()
      renderer.domElement.removeEventListener('pointermove', onPointerMove)
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave)
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose()
          const materials = Array.isArray(object.material) ? object.material : [object.material]
          materials.forEach((material) => material.dispose())
        }
      })
      renderer.dispose()
      renderer.domElement.remove()
      sceneRef.current = null
    }
  }, [])

  return <div className={`hero-scene ${className}`} ref={containerRef} aria-hidden="true" />
}
