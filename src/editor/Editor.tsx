import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Box,
  Camera,
  Check,
  ChevronDown,
  Download,
  Focus,
  Grid3X3,
  HelpCircle,
  MousePointer2,
  Move3D,
  PanelLeft,
  PanelRight,
  Plus,
  Redo2,
  Rotate3D,
  Scaling,
  Undo2,
  X,
} from 'lucide-react'
import { Logo } from '../components/Logo'
import { ThemeToggle } from '../components/ThemeToggle'
import { Modal } from '../components/Modal'
import { PrimitiveIcon } from '../components/PrimitiveIcon'
import { useTheme } from '../lib/theme'
import { SceneManager } from './SceneManager'
import { Outliner } from './Outliner'
import { Inspector, type InspectorTab } from './Inspector'
import {
  PRIMITIVES,
  STARTER_OBJECTS,
  cloneObjects,
  createObject,
  makeId,
  type PrimitiveKind,
  type SceneObjectMeta,
  type TransformMode,
  type Vec3,
  type ViewPreset,
} from './types'

type Tool = 'select' | TransformMode
type ExportFormat = 'glb' | 'stl' | 'obj'
type MobilePanel = 'outliner' | 'inspector' | null

const STORAGE_KEY = 'mie.scene.v1'

interface SavedScene {
  name: string
  objects: SceneObjectMeta[]
  selectedId: string | null
}

function loadScene(): SavedScene | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SavedScene
    if (!parsed || !Array.isArray(parsed.objects)) return null
    return {
      name: typeof parsed.name === 'string' ? parsed.name : 'Untitled study',
      objects: parsed.objects.filter((object) => object && typeof object.id === 'string'),
      selectedId: typeof parsed.selectedId === 'string' ? parsed.selectedId : null,
    }
  } catch {
    return null
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function safeFilename(name: string) {
  const clean = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return clean || 'mie-model'
}

const baseHeight = (kind: PrimitiveKind, params: Record<string, number>) => {
  if (kind === 'plane') return 0.01
  if (kind === 'sphere') return params.radius
  if (kind === 'cylinder' || kind === 'cone') return params.height / 2
  if (kind === 'box') return params.height / 2
  return 1
}

export function Editor() {
  const { theme } = useTheme()
  const initial = useMemo(() => loadScene(), [])
  const [objects, setObjects] = useState<SceneObjectMeta[]>(() =>
    initial ? cloneObjects(initial.objects) : cloneObjects(STARTER_OBJECTS),
  )
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    if (initial) return initial.selectedId
    return STARTER_OBJECTS[0]?.id ?? null
  })
  const [sceneName, setSceneName] = useState(() => initial?.name ?? 'Chrome study')
  const [tab, setTab] = useState<InspectorTab>('object')
  const [activeTool, setActiveTool] = useState<Tool>('translate')
  const [activeView, setActiveView] = useState<ViewPreset>('perspective')
  const [gridVisible, setGridVisible] = useState(true)
  const [addOpen, setAddOpen] = useState(false)
  const [mobilePanel, setMobilePanel] = useState<MobilePanel>(null)
  const [stats, setStats] = useState({ fps: 60, triangles: 0 })
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved')
  const [showExport, setShowExport] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [showNewScene, setShowNewScene] = useState(false)
  const [exportFormat, setExportFormat] = useState<ExportFormat>('glb')
  const [exporting, setExporting] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [past, setPast] = useState<SceneObjectMeta[][]>([])
  const [future, setFuture] = useState<SceneObjectMeta[][]>([])

  const viewportRef = useRef<HTMLDivElement>(null)
  const managerRef = useRef<SceneManager | null>(null)
  const objectsRef = useRef(objects)
  const selectedRef = useRef(selectedId)
  const themeRef = useRef(theme)
  const lastAction = useRef<{ key: string; time: number } | null>(null)
  const toastTimer = useRef<number | null>(null)
  const hydrated = useRef(false)

  useEffect(() => {
    objectsRef.current = objects
  }, [objects])

  useEffect(() => {
    selectedRef.current = selectedId
  }, [selectedId])

  useEffect(() => {
    themeRef.current = theme
  }, [theme])

  const notify = useCallback((message: string) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    setToast(message)
    toastTimer.current = window.setTimeout(() => setToast(null), 2800)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
    }
  }, [])

  const commit = useCallback(
    (recipe: SceneObjectMeta[] | ((current: SceneObjectMeta[]) => SceneObjectMeta[]), coalesceKey?: string) => {
      const current = objectsRef.current
      const next = typeof recipe === 'function' ? recipe(current) : recipe
      if (next === current) return
      if (JSON.stringify(next) === JSON.stringify(current)) return

      const now = Date.now()
      const shouldPush =
        !coalesceKey ||
        !lastAction.current ||
        lastAction.current.key !== coalesceKey ||
        now - lastAction.current.time > 900

      if (shouldPush) {
        setPast((history) => [...history.slice(-49), cloneObjects(current)])
        setFuture([])
      }
      lastAction.current = coalesceKey ? { key: coalesceKey, time: now } : null
      objectsRef.current = next
      setObjects(next)
    },
    [],
  )

  const undo = useCallback(() => {
    if (past.length === 0) return
    const previous = past[past.length - 1]
    const current = cloneObjects(objectsRef.current)
    setPast(past.slice(0, -1))
    setFuture([current, ...future].slice(0, 50))
    lastAction.current = null
    objectsRef.current = cloneObjects(previous)
    setObjects(objectsRef.current)
    setSelectedId((id) => (id && previous.some((object) => object.id === id) ? id : null))
  }, [past, future])

  const redo = useCallback(() => {
    if (future.length === 0) return
    const next = future[0]
    setPast([...past.slice(-49), cloneObjects(objectsRef.current)])
    setFuture(future.slice(1))
    lastAction.current = null
    objectsRef.current = cloneObjects(next)
    setObjects(objectsRef.current)
    setSelectedId((id) => (id && next.some((object) => object.id === id) ? id : null))
  }, [past, future])

  useEffect(() => {
    const container = viewportRef.current
    if (!container) return

    let manager: SceneManager
    try {
      manager = new SceneManager(container, {
        onSelect: (id) => {
          setSelectedId(id)
          if (id) setTab('object')
        },
        onTransformEnd: (meta) => {
          const current = objectsRef.current
          const existing = current.find((object) => object.id === meta.id)
          if (!existing) return
          commit(
            current.map((object) =>
              object.id === meta.id
                ? {
                    ...object,
                    position: meta.position,
                    rotation: meta.rotation,
                    scale: meta.scale,
                    name: meta.name,
                    visible: meta.visible,
                  }
                : object,
            ),
          )
        },
        onStats: setStats,
      })
    } catch {
      notify('This browser could not start WebGL.')
      return
    }

    managerRef.current = manager
    manager.syncObjects(objectsRef.current)
    manager.setSelected(selectedRef.current)
    manager.setTheme(themeRef.current)
    manager.setGridVisible(true)
    manager.setGizmoVisible(true)

    return () => {
      manager.dispose()
      managerRef.current = null
    }
  }, [commit, notify])

  useEffect(() => {
    managerRef.current?.syncObjects(objects)
  }, [objects])

  useEffect(() => {
    managerRef.current?.setSelected(selectedId)
  }, [selectedId])

  useEffect(() => {
    const manager = managerRef.current
    if (!manager) return
    if (activeTool === 'select') {
      manager.setGizmoVisible(false)
    } else {
      manager.setGizmoVisible(true)
      manager.setTransformMode(activeTool)
    }
  }, [activeTool])

  useEffect(() => {
    managerRef.current?.setGridVisible(gridVisible)
  }, [gridVisible])

  useEffect(() => {
    managerRef.current?.setTheme(theme)
  }, [theme])

  useEffect(() => {
    if (!hydrated.current) {
      hydrated.current = true
      return
    }
    setSaveState('saving')
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ name: sceneName, objects, selectedId } satisfies SavedScene),
        )
        setSaveState('saved')
      } catch {
        setSaveState('saved')
      }
    }, 550)
    return () => window.clearTimeout(timer)
  }, [objects, sceneName, selectedId])

  const selectedObject = objects.find((object) => object.id === selectedId) ?? null

  const addObject = useCallback(
    (kind: PrimitiveKind) => {
      const current = objectsRef.current
      const radius = current.length === 0 ? 0 : 2.15
      const angle = current.length * 1.9
      const object = createObject(kind, {
        position: [Math.cos(angle) * radius, 0.9, Math.sin(angle) * radius],
      })
      object.position[1] = baseHeight(kind, object.params)
      if (kind === 'plane') object.rotation = [-Math.PI / 2, 0, 0]
      commit([...current, object])
      setSelectedId(object.id)
      setTab('object')
      setActiveTool('translate')
      setAddOpen(false)
      setMobilePanel(null)
      notify(`${object.name} added`)
    },
    [commit, notify],
  )

  const duplicateSelected = useCallback(() => {
    if (!selectedId) return
    const source = objectsRef.current.find((object) => object.id === selectedId)
    if (!source) return
    const copy = cloneObjects([source])[0]
    copy.id = makeId()
    copy.name = `${source.name} copy`
    copy.position = [source.position[0] + 0.4, source.position[1], source.position[2] + 0.4]
    commit([...objectsRef.current, copy])
    setSelectedId(copy.id)
    notify('Object duplicated')
  }, [selectedId, commit, notify])

  const deleteSelected = useCallback(() => {
    if (!selectedId) return
    const current = objectsRef.current
    const target = current.find((object) => object.id === selectedId)
    if (!target) return
    commit(current.filter((object) => object.id !== selectedId))
    setSelectedId(null)
    notify(`${target.name} deleted`)
  }, [selectedId, commit, notify])

  const toggleVisible = useCallback(
    (id: string) => {
      commit(
        (current) =>
          current.map((object) => (object.id === id ? { ...object, visible: !object.visible } : object)),
        `visibility-${id}`,
      )
    },
    [commit],
  )

  const patchObject = useCallback(
    (id: string, patch: Partial<SceneObjectMeta>, coalesceKey?: string) => {
      commit(
        (current) => current.map((object) => (object.id === id ? { ...object, ...patch } : object)),
        coalesceKey,
      )
    },
    [commit],
  )

  const focusSelected = useCallback(() => {
    managerRef.current?.focusSelected()
  }, [])

  const setView = useCallback((view: ViewPreset) => {
    setActiveView(view)
    managerRef.current?.setView(view)
  }, [])

  const saveNow = useCallback(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ name: sceneName, objects: objectsRef.current, selectedId: selectedRef.current } satisfies SavedScene),
      )
      setSaveState('saved')
      notify('Scene saved locally')
    } catch {
      notify('Could not save to this browser')
    }
  }, [sceneName, notify])

  const exportModel = useCallback(async () => {
    const manager = managerRef.current
    if (!manager) return
    setExporting(true)
    try {
      const blob = await manager.exportModel(exportFormat)
      const extension = exportFormat
      downloadBlob(blob, `${safeFilename(sceneName)}.${extension}`)
      setShowExport(false)
      notify(`${extension.toUpperCase()} exported`)
    } catch {
      notify('Export failed. Try another format.')
    } finally {
      setExporting(false)
    }
  }, [exportFormat, sceneName, notify])

  const saveScreenshot = useCallback(() => {
    const manager = managerRef.current
    if (!manager) return
    const data = manager.captureImage()
    const link = document.createElement('a')
    link.href = data
    link.download = `${safeFilename(sceneName)}.png`
    document.body.appendChild(link)
    link.click()
    link.remove()
    notify('PNG saved')
  }, [sceneName, notify])

  const newScene = useCallback(() => {
    commit([])
    setSceneName('Untitled study')
    setSelectedId(null)
    setTab('scene')
    setShowNewScene(false)
    setMobilePanel(null)
    notify('New scene ready')
  }, [commit, notify])

  const loadStarter = useCallback(() => {
    commit(cloneObjects(STARTER_OBJECTS))
    setSceneName('Chrome study')
    setSelectedId(STARTER_OBJECTS[0].id)
    setTab('object')
    notify('Starter study loaded')
  }, [commit, notify])

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
          event.preventDefault()
          saveNow()
        }
        return
      }

      const mod = event.ctrlKey || event.metaKey
      const key = event.key.toLowerCase()

      if (mod && key === 'z') {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
        return
      }
      if (mod && key === 'y') {
        event.preventDefault()
        redo()
        return
      }
      if (mod && key === 's') {
        event.preventDefault()
        saveNow()
        return
      }
      if (mod && key === 'd') {
        event.preventDefault()
        duplicateSelected()
        return
      }
      if (key === 'delete' || key === 'backspace') {
        event.preventDefault()
        deleteSelected()
        return
      }
      if (key === 'escape') {
        setSelectedId(null)
        setAddOpen(false)
        setMobilePanel(null)
        return
      }
      if (key === 'g') setActiveTool('translate')
      if (key === 'r') setActiveTool('rotate')
      if (key === 's') setActiveTool('scale')
      if (key === 'v') setActiveTool('select')
      if (key === 'f') focusSelected()
      if (key === '?') setShowShortcuts(true)
      if (key === '1') setView('front')
      if (key === '3') setView('side')
      if (key === '7') setView('top')
      if (key === '5') setView('perspective')
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [
    undo,
    redo,
    saveNow,
    duplicateSelected,
    deleteSelected,
    focusSelected,
    setView,
  ])

  const toggleMobilePanel = (panel: MobilePanel) => {
    setMobilePanel((current) => (current === panel ? null : panel))
  }

  const handleRailAdd = () => {
    setAddOpen(true)
    setMobilePanel('outliner')
  }

  const closeModals = () => {
    setShowExport(false)
    setShowShortcuts(false)
    setShowNewScene(false)
  }

  return (
    <div className="editor-shell">
      <header className="editor-topbar">
        <div className="editor-brand">
          <a className="editor-home" href="/" aria-label="Back to mie home">
            <ArrowLeft size={15} />
          </a>
          <a className="editor-logo-link" href="/" aria-label="mie home">
            <Logo compact />
          </a>
          <span className="topbar-rule" />
          <div className="document-meta">
            <input
              className="document-name"
              value={sceneName}
              onChange={(event) => setSceneName(event.target.value)}
              aria-label="Scene name"
              spellCheck={false}
            />
            <span className={`save-state ${saveState === 'saving' ? 'is-saving' : ''}`}>
              <span className="save-dot" />
              {saveState === 'saving' ? 'Saving' : 'Saved locally'}
            </span>
          </div>
        </div>

        <div className="topbar-center">
          <button type="button" className="icon-button" onClick={undo} disabled={past.length === 0} aria-label="Undo" title="Undo (Ctrl+Z)">
            <Undo2 size={16} />
          </button>
          <button type="button" className="icon-button" onClick={redo} disabled={future.length === 0} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
            <Redo2 size={16} />
          </button>
          <span className="topbar-mini-rule" />
          <button type="button" className="icon-button mobile-only" onClick={() => toggleMobilePanel('outliner')} aria-label="Scene panel">
            <PanelLeft size={16} />
          </button>
          <button type="button" className="icon-button mobile-only" onClick={() => toggleMobilePanel('inspector')} aria-label="Properties panel">
            <PanelRight size={16} />
          </button>
        </div>

        <div className="topbar-actions">
          <ThemeToggle />
          <button
            type="button"
            className="icon-button"
            onClick={() => setShowShortcuts(true)}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts"
          >
            <HelpCircle size={16} />
          </button>
          <button type="button" className="primary-button compact" onClick={() => setShowExport(true)}>
            <Download size={14} />
            Export
          </button>
        </div>
      </header>

      <div className="editor-layout">
        <nav className="tool-rail" aria-label="Modeling tools">
          <div className="tool-group">
            <button
              type="button"
              className={`rail-button ${activeTool === 'select' ? 'is-active' : ''}`}
              onClick={() => setActiveTool('select')}
              aria-label="Select"
              title="Select (V)"
            >
              <MousePointer2 size={18} />
            </button>
            <button
              type="button"
              className={`rail-button ${activeTool === 'translate' ? 'is-active' : ''}`}
              onClick={() => setActiveTool('translate')}
              aria-label="Move"
              title="Move (G)"
            >
              <Move3D size={18} />
            </button>
            <button
              type="button"
              className={`rail-button ${activeTool === 'rotate' ? 'is-active' : ''}`}
              onClick={() => setActiveTool('rotate')}
              aria-label="Rotate"
              title="Rotate (R)"
            >
              <Rotate3D size={18} />
            </button>
            <button
              type="button"
              className={`rail-button ${activeTool === 'scale' ? 'is-active' : ''}`}
              onClick={() => setActiveTool('scale')}
              aria-label="Scale"
              title="Scale (S)"
            >
              <Scaling size={18} />
            </button>
          </div>
          <span className="rail-rule" />
          <div className="tool-group">
            <button type="button" className="rail-button" onClick={handleRailAdd} aria-label="Add a form" title="Add a form">
              <Plus size={18} />
            </button>
            <button
              type="button"
              className="rail-button"
              onClick={focusSelected}
              disabled={!selectedId}
              aria-label="Frame selection"
              title="Frame selection (F)"
            >
              <Focus size={18} />
            </button>
            <button
              type="button"
              className={`rail-button ${gridVisible ? 'is-active' : ''}`}
              onClick={() => setGridVisible((value) => !value)}
              aria-label="Toggle grid"
              title="Toggle grid"
            >
              <Grid3X3 size={17} />
            </button>
          </div>
          <span className="rail-spacer" />
          <button
            type="button"
            className="rail-button rail-help"
            onClick={() => setShowShortcuts(true)}
            aria-label="Help and shortcuts"
            title="Shortcuts"
          >
            <span>?</span>
          </button>
        </nav>

        <Outliner
          objects={objects}
          selectedId={selectedId}
          addOpen={addOpen}
          mobileOpen={mobilePanel === 'outliner'}
          onSelect={(id) => {
            setSelectedId(id)
            setTab('object')
            setMobilePanel(null)
          }}
          onFocus={(id) => {
            setSelectedId(id)
            window.setTimeout(() => managerRef.current?.focusSelected(), 0)
          }}
          onAdd={addObject}
          onToggleVisible={toggleVisible}
          onAddOpenChange={setAddOpen}
          onCloseMobile={() => setMobilePanel(null)}
        />

        <main className="viewport-panel">
          <div className="viewport" ref={viewportRef}>
            <div className="viewport-topline">
              <div className="viewport-breadcrumb glass">
                <span>Scene</span>
                <span className="crumb-separator">/</span>
                <span className="crumb-current">{selectedObject?.name ?? 'Overview'}</span>
              </div>
              <div className="view-switcher glass">
                {(
                  [
                    ['perspective', 'Persp'],
                    ['front', 'Front'],
                    ['side', 'Side'],
                    ['top', 'Top'],
                  ] as const
                ).map(([view, label]) => (
                  <button
                    type="button"
                    key={view}
                    className={activeView === view ? 'is-active' : ''}
                    onClick={() => setView(view)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {objects.length === 0 && (
              <div className="viewport-empty">
                <span className="viewport-empty-kicker">Empty scene</span>
                <h2>Start with a form.</h2>
                <p>Pick a primitive, then push it into shape.</p>
                <div className="quick-add-row">
                  {(['box', 'sphere', 'cylinder', 'torus'] as PrimitiveKind[]).map((kind) => (
                    <button type="button" className="quick-add" key={kind} onClick={() => addObject(kind)}>
                      <PrimitiveIcon kind={kind} size={22} />
                      <span>{PRIMITIVES.find((entry) => entry.kind === kind)?.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="viewport-hints glass">
              <span><b>Drag</b> orbit</span>
              <span><b>Scroll</b> zoom</span>
              <span><b>Shift</b> pan</span>
            </div>

            <div className="axis-widget" aria-hidden="true">
              <span className="axis-line axis-line-x" />
              <span className="axis-line axis-line-y" />
              <span className="axis-line axis-line-z" />
              <span className="axis-tag axis-tag-x">X</span>
              <span className="axis-tag axis-tag-y">Y</span>
              <span className="axis-tag axis-tag-z">Z</span>
              <span className="axis-center" />
            </div>

            {selectedObject && (
              <div className="selection-chip glass">
                <span className="selection-dot" />
                <span>{selectedObject.name}</span>
                <button type="button" onClick={() => setSelectedId(null)} aria-label="Clear selection">
                  <X size={12} />
                </button>
              </div>
            )}
          </div>

          <div className="viewport-statusbar">
            <div className="status-left">
              <span className="status-item">
                <Box size={13} />
                {objects.length} {objects.length === 1 ? 'object' : 'objects'}
              </span>
              <span className="status-item">
                <span className="status-dot" />
                {stats.triangles.toLocaleString()} tris
              </span>
              <span className="status-item muted">{stats.fps} fps</span>
            </div>
            <div className="status-right">
              <span className="status-item muted">Local workspace</span>
              <span className="status-separator" />
              <span className="status-item">{selectedObject ? 'Edit mode' : 'Object mode'}</span>
            </div>
          </div>
        </main>

        <Inspector
          object={selectedObject}
          sceneName={sceneName}
          tab={tab}
          mobileOpen={mobilePanel === 'inspector'}
          gridVisible={gridVisible}
          stats={stats}
          onTabChange={setTab}
          onSceneNameChange={setSceneName}
          onPatch={patchObject}
          onDelete={deleteSelected}
          onDuplicate={duplicateSelected}
          onGridChange={setGridVisible}
          onView={setView}
          onExport={() => setShowExport(true)}
          onScreenshot={saveScreenshot}
          onNewScene={() => setShowNewScene(true)}
          onLoadStarter={loadStarter}
          onCloseMobile={() => setMobilePanel(null)}
        />
      </div>

      {mobilePanel && <button type="button" className="mobile-scrim" onClick={() => setMobilePanel(null)} aria-label="Close panel" />}

      {toast && (
        <div className="toast glass" role="status">
          <Check size={14} />
          {toast}
        </div>
      )}

      <Modal
        open={showExport}
        onClose={() => setShowExport(false)}
        eyebrow="Local export"
        title="Take your model with you."
        footer={
          <>
            <span className="modal-note">Only visible objects are exported.</span>
            <button type="button" className="primary-button" onClick={exportModel} disabled={exporting}>
              <Download size={15} />
              {exporting ? 'Preparing…' : `Export ${exportFormat.toUpperCase()}`}
            </button>
          </>
        }
      >
        <div className="export-options">
          {(
            [
              ['glb', 'GLB', 'Best for Blender, Unity, Godot, and the web.', 'Materials included'],
              ['stl', 'STL', 'The standard for 3D printing and fabrication.', 'Geometry only'],
              ['obj', 'OBJ', 'Widely supported by CAD and older pipelines.', 'Geometry only'],
            ] as const
          ).map(([format, label, description, tag]) => (
            <button
              type="button"
              key={format}
              className={`export-option ${exportFormat === format ? 'is-selected' : ''}`}
              onClick={() => setExportFormat(format)}
            >
              <span className="export-format-badge">.{format}</span>
              <span className="export-option-copy">
                <strong>{label}</strong>
                <span>{description}</span>
                <em>{tag}</em>
              </span>
              <span className="radio-mark">{exportFormat === format && <Check size={12} />}</span>
            </button>
          ))}
        </div>
        <div className="export-secondary">
          <div>
            <strong>Need a still?</strong>
            <span>Save a clean PNG of the current view.</span>
          </div>
          <button type="button" className="soft-button" onClick={saveScreenshot}>
            <Camera size={14} />
            Save PNG
          </button>
        </div>
      </Modal>

      <Modal
        open={showShortcuts}
        onClose={() => setShowShortcuts(false)}
        eyebrow="Work faster"
        title="Keyboard shortcuts"
        footer={<span className="modal-note">Shortcuts pause while typing in a field.</span>}
      >
        <div className="shortcut-grid">
          {(
            [
              ['Move', 'G'],
              ['Rotate', 'R'],
              ['Scale', 'S'],
              ['Select', 'V'],
              ['Frame selection', 'F'],
              ['Duplicate', 'Ctrl D'],
              ['Undo', 'Ctrl Z'],
              ['Redo', 'Ctrl ⇧ Z'],
              ['Delete', '⌫'],
              ['Perspective', '5'],
              ['Front', '1'],
              ['Top', '7'],
              ['Save', 'Ctrl S'],
              ['Deselect', 'Esc'],
            ] as const
          ).map(([label, shortcut]) => (
            <div className="shortcut-row" key={label}>
              <span>{label}</span>
              <kbd>{shortcut}</kbd>
            </div>
          ))}
        </div>
      </Modal>

      <Modal
        open={showNewScene}
        onClose={() => setShowNewScene(false)}
        eyebrow="Start fresh"
        title="Clear this scene?"
        footer={
          <>
            <button type="button" className="soft-button" onClick={() => setShowNewScene(false)}>
              Keep working
            </button>
            <button type="button" className="primary-button" onClick={newScene}>
              New empty scene
            </button>
          </>
        }
      >
        <p className="modal-copy">
          This clears the objects in the current scene. You can undo it, and your previous scene stays in this browser
          until you make another change.
        </p>
      </Modal>
    </div>
  )
}
