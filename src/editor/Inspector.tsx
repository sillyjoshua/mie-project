import {
  Box,
  Camera,
  Copy,
  Download,
  Grid3X3,
  Layers3,
  MousePointer2,
  Paintbrush,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import { ColorField, NumberField, Slider, Toggle } from './controls'
import {
  MATERIAL_PRESETS,
  PRIMITIVES,
  type SceneObjectMeta,
  type Vec3,
  type ViewPreset,
} from './types'
import { PrimitiveIcon } from '../components/PrimitiveIcon'

export type InspectorTab = 'object' | 'material' | 'scene'

interface InspectorProps {
  object: SceneObjectMeta | null
  sceneName: string
  tab: InspectorTab
  mobileOpen: boolean
  gridVisible: boolean
  stats: { fps: number; triangles: number }
  onTabChange: (tab: InspectorTab) => void
  onSceneNameChange: (name: string) => void
  onPatch: (id: string, patch: Partial<SceneObjectMeta>, coalesceKey?: string) => void
  onDelete: () => void
  onDuplicate: () => void
  onGridChange: (visible: boolean) => void
  onView: (view: ViewPreset) => void
  onExport: () => void
  onScreenshot: () => void
  onNewScene: () => void
  onLoadStarter: () => void
  onCloseMobile: () => void
}

const AXES = ['X', 'Y', 'Z'] as const

function Vec3Row({
  label,
  value,
  step,
  min,
  max,
  onChange,
  suffix,
}: {
  label: string
  value: Vec3
  step: number
  min?: number
  max?: number
  onChange: (axis: number, value: number) => void
  suffix?: string
}) {
  return (
    <div className="vec-row">
      <span className="field-label">{label}</span>
      <div className="vec-fields">
        {value.map((axisValue, index) => (
          <div className="axis-field" key={AXES[index]}>
            <span className={`axis-label axis-${AXES[index].toLowerCase()}`}>{AXES[index]}</span>
            <NumberField
              value={axisValue}
              onChange={(next) => onChange(index, next)}
              step={step}
              min={min}
              max={max}
              ariaLabel={`${label} ${AXES[index]}`}
              compact
            />
          </div>
        ))}
      </div>
      {suffix && <span className="vec-suffix">{suffix}</span>}
    </div>
  )
}

export function Inspector({
  object,
  sceneName,
  tab,
  mobileOpen,
  gridVisible,
  stats,
  onTabChange,
  onSceneNameChange,
  onPatch,
  onDelete,
  onDuplicate,
  onGridChange,
  onView,
  onExport,
  onScreenshot,
  onNewScene,
  onLoadStarter,
  onCloseMobile,
}: InspectorProps) {
  const primitive = object ? PRIMITIVES.find((entry) => entry.kind === object.kind) : null
  const degrees = object
    ? (object.rotation.map((value) => Math.round((value * 180) / Math.PI * 10) / 10) as Vec3)
    : ([0, 0, 0] as Vec3)

  const patchTransform = (key: 'position' | 'rotation' | 'scale', axis: number, value: number) => {
    if (!object) return
    const next = [...object[key]] as Vec3
    next[axis] = value
    onPatch(object.id, { [key]: next }, `${object.id}-${key}-${axis}`)
  }

  const patchRotation = (axis: number, value: number) => {
    if (!object) return
    const next = [...object.rotation] as Vec3
    next[axis] = (value * Math.PI) / 180
    onPatch(object.id, { rotation: next }, `${object.id}-rotation-${axis}`)
  }

  const patchParam = (key: string, value: number) => {
    if (!object) return
    onPatch(object.id, { params: { ...object.params, [key]: value } }, `${object.id}-param-${key}`)
  }

  const patchMaterial = (patch: Partial<SceneObjectMeta['material']>, coalesceKey: string) => {
    if (!object) return
    onPatch(object.id, { material: { ...object.material, ...patch } }, `${object.id}-${coalesceKey}`)
  }

  return (
    <aside className={`panel inspector ${mobileOpen ? 'mobile-open' : ''}`} aria-label="Properties">
      <div className="inspector-top">
        <div className="inspector-tabs" role="tablist" aria-label="Inspector sections">
          {(
            [
              ['object', 'Object'],
              ['material', 'Material'],
              ['scene', 'Scene'],
            ] as const
          ).map(([value, label]) => (
            <button
              type="button"
              key={value}
              role="tab"
              aria-selected={tab === value}
              className={`inspector-tab ${tab === value ? 'is-active' : ''}`}
              onClick={() => onTabChange(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="icon-button small mobile-only" onClick={onCloseMobile} aria-label="Close properties">
          <X size={15} />
        </button>
      </div>

      <div className="inspector-body">
        {tab === 'object' &&
          (object ? (
            <>
              <section className="inspector-section identity-section">
                <div className="object-heading">
                  <span className="object-heading-icon">
                    <PrimitiveIcon kind={object.kind} size={22} />
                  </span>
                  <div>
                    <input
                      className="object-title-input"
                      value={object.name}
                      onChange={(event) => onPatch(object.id, { name: event.target.value }, `${object.id}-name`)}
                      aria-label="Object name"
                    />
                    <span className="object-kind">
                      {primitive?.label ?? object.kind} · {object.visible ? 'Visible' : 'Hidden'}
                    </span>
                  </div>
                </div>
              </section>

              <section className="inspector-section">
                <div className="section-heading">
                  <span>Transform</span>
                  <button
                    type="button"
                    className="mini-action"
                    title="Reset transform"
                    onClick={() =>
                      onPatch(
                        object.id,
                        {
                          position: [
                            0,
                            object.kind === 'plane'
                              ? 0.01
                              : object.kind === 'sphere'
                                ? object.params.radius
                                : object.kind === 'box' || object.kind === 'cylinder' || object.kind === 'cone'
                                  ? object.params.height / 2
                                  : 0.95,
                            0,
                          ],
                          rotation: object.kind === 'plane' ? [-Math.PI / 2, 0, 0] : [0, 0, 0],
                          scale: [1, 1, 1],
                        },
                        undefined,
                      )
                    }
                  >
                    <RotateCcw size={12} />
                    Reset
                  </button>
                </div>
                <div className="transform-fields">
                  <Vec3Row label="Position" value={object.position} step={0.1} onChange={(axis, value) => patchTransform('position', axis, value)} />
                  <Vec3Row label="Rotation" value={degrees} step={1} onChange={patchRotation} suffix="°" />
                  <Vec3Row label="Scale" value={object.scale} step={0.05} min={0.01} onChange={(axis, value) => patchTransform('scale', axis, value)} />
                </div>
              </section>

              <section className="inspector-section">
                <div className="section-heading">
                  <span>Geometry</span>
                  <span className="section-meta">{primitive?.label}</span>
                </div>
                <div className="param-grid">
                  {primitive?.paramDefs.map((def) => (
                    <label className="param-field" key={def.key}>
                      <span>{def.label}</span>
                      <NumberField
                        value={object.params[def.key] ?? 0}
                        onChange={(value) => patchParam(def.key, value)}
                        step={def.step}
                        min={def.min}
                        max={def.max}
                        ariaLabel={def.label}
                      />
                    </label>
                  ))}
                </div>
              </section>

              <section className="inspector-section object-actions">
                <button type="button" className="soft-button" onClick={onDuplicate}>
                  <Copy size={14} />
                  Duplicate
                </button>
                <button type="button" className="soft-button danger" onClick={onDelete}>
                  <Trash2 size={14} />
                  Delete
                </button>
              </section>
            </>
          ) : (
            <div className="empty-inspector">
              <span className="empty-inspector-icon">
                <MousePointer2 size={24} strokeWidth={1.4} />
              </span>
              <h3>Select a form</h3>
              <p>Pick an object in the scene to adjust its shape, position, and finish.</p>
              <button type="button" className="text-button" onClick={() => onTabChange('scene')}>
                Scene settings
              </button>
            </div>
          ))}

        {tab === 'material' &&
          (object ? (
            <>
              <section className="inspector-section">
                <div className="section-heading">
                  <span>Finish</span>
                  <span className="section-meta">Physical</span>
                </div>
                <div className="preset-grid">
                  {MATERIAL_PRESETS.map((preset) => (
                    <button
                      type="button"
                      className="material-preset"
                      key={preset.name}
                      onClick={() =>
                        onPatch(
                          object.id,
                          {
                            material: {
                              ...object.material,
                              color: preset.color,
                              roughness: preset.roughness,
                              metalness: preset.metalness,
                              transmission: preset.transmission,
                              opacity: 1,
                            },
                          },
                          undefined,
                        )
                      }
                    >
                      <span
                        className={`preset-orb ${preset.name === 'Glass' ? 'is-glass' : ''}`}
                        style={{ background: preset.color }}
                      />
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="inspector-section">
                <div className="section-heading">
                  <span>Surface</span>
                  <Paintbrush size={13} />
                </div>
                <ColorField
                  value={object.material.color}
                  onChange={(value) => patchMaterial({ color: value }, 'color')}
                />
                <div className="sliders">
                  <Slider
                    label="Roughness"
                    value={object.material.roughness}
                    min={0}
                    max={1}
                    step={0.01}
                    onChange={(value) => patchMaterial({ roughness: value }, 'roughness')}
                    display={object.material.roughness.toFixed(2)}
                  />
                  <Slider
                    label="Metalness"
                    value={object.material.metalness}
                    min={0}
                    max={1}
                    step={0.01}
                    onChange={(value) => patchMaterial({ metalness: value }, 'metalness')}
                    display={object.material.metalness.toFixed(2)}
                  />
                  <Slider
                    label="Opacity"
                    value={object.material.opacity}
                    min={0.05}
                    max={1}
                    step={0.01}
                    onChange={(value) => patchMaterial({ opacity: value }, 'opacity')}
                    display={`${Math.round(object.material.opacity * 100)}%`}
                  />
                </div>
              </section>

              <section className="inspector-section">
                <Toggle
                  label="Glass"
                  hint="Light transmission"
                  checked={object.material.transmission > 0.02}
                  onChange={(checked) =>
                    patchMaterial(
                      { transmission: checked ? 0.92 : 0, roughness: checked ? 0.06 : 0.55 },
                      'glass',
                    )
                  }
                />
                <Toggle
                  label="Wireframe"
                  hint="Show mesh edges"
                  checked={object.material.wireframe}
                  onChange={(checked) => patchMaterial({ wireframe: checked }, 'wireframe')}
                />
              </section>
            </>
          ) : (
            <div className="empty-inspector">
              <span className="empty-inspector-icon">
                <Paintbrush size={24} strokeWidth={1.4} />
              </span>
              <h3>No finish selected</h3>
              <p>Select an object, then choose a material or dial in the surface yourself.</p>
            </div>
          ))}

        {tab === 'scene' && (
          <>
            <section className="inspector-section">
              <div className="section-heading">
                <span>Document</span>
                <span className="section-meta">Local</span>
              </div>
              <label className="stacked-field">
                <span>Scene name</span>
                <input value={sceneName} onChange={(event) => onSceneNameChange(event.target.value)} />
              </label>
              <div className="scene-stat-grid">
                <div>
                  <strong>{stats.triangles.toLocaleString()}</strong>
                  <span>Triangles</span>
                </div>
                <div>
                  <strong>{stats.fps}</strong>
                  <span>FPS</span>
                </div>
              </div>
            </section>

            <section className="inspector-section">
              <div className="section-heading">
                <span>Viewport</span>
                <Grid3X3 size={13} />
              </div>
              <div className="view-button-grid">
                {(
                  [
                    ['perspective', 'Persp'],
                    ['front', 'Front'],
                    ['side', 'Side'],
                    ['top', 'Top'],
                  ] as const
                ).map(([view, label]) => (
                  <button type="button" key={view} className="soft-button" onClick={() => onView(view)}>
                    {label}
                  </button>
                ))}
              </div>
              <Toggle label="Grid" hint="Studio floor guides" checked={gridVisible} onChange={onGridChange} />
            </section>

            <section className="inspector-section">
              <div className="section-heading">
                <span>Take it with you</span>
                <Download size={13} />
              </div>
              <p className="section-copy">Export the visible scene as a game-ready model or a still image.</p>
              <button type="button" className="soft-button full" onClick={onExport}>
                <Box size={14} />
                Export model
              </button>
              <button type="button" className="soft-button full" onClick={onScreenshot}>
                <Camera size={14} />
                Save PNG
              </button>
            </section>

            <section className="inspector-section">
              <div className="section-heading">
                <span>Scene</span>
                <Layers3 size={13} />
              </div>
              <button type="button" className="soft-button full" onClick={onLoadStarter}>
                Load starter study
              </button>
              <button type="button" className="soft-button full danger" onClick={onNewScene}>
                New empty scene
              </button>
            </section>
          </>
        )}
      </div>
    </aside>
  )
}
