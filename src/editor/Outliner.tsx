import { Eye, EyeOff, Layers3, Plus, X } from 'lucide-react'
import { PRIMITIVES, type PrimitiveKind, type SceneObjectMeta } from './types'
import { PrimitiveIcon } from '../components/PrimitiveIcon'

interface OutlinerProps {
  objects: SceneObjectMeta[]
  selectedId: string | null
  addOpen: boolean
  mobileOpen: boolean
  onSelect: (id: string) => void
  onFocus: (id: string) => void
  onAdd: (kind: PrimitiveKind) => void
  onToggleVisible: (id: string) => void
  onAddOpenChange: (open: boolean) => void
  onCloseMobile: () => void
}

export function Outliner({
  objects,
  selectedId,
  addOpen,
  mobileOpen,
  onSelect,
  onFocus,
  onAdd,
  onToggleVisible,
  onAddOpenChange,
  onCloseMobile,
}: OutlinerProps) {
  return (
    <aside className={`panel outliner ${mobileOpen ? 'mobile-open' : ''}`} aria-label="Scene objects">
      <div className="panel-heading">
        <div className="panel-title-row">
          <span className="panel-kicker">
            <Layers3 size={13} strokeWidth={1.7} />
            Scene
          </span>
          <span className="count-badge">{String(objects.length).padStart(2, '0')}</span>
        </div>
        <div className="panel-title-actions">
          <button
            type="button"
            className={`icon-button small ${addOpen ? 'is-active' : ''}`}
            onClick={() => onAddOpenChange(!addOpen)}
            aria-label="Add a form"
            title="Add a form"
          >
            {addOpen ? <X size={15} /> : <Plus size={15} />}
          </button>
          <button type="button" className="icon-button small mobile-only" onClick={onCloseMobile} aria-label="Close scene panel">
            <X size={15} />
          </button>
        </div>
      </div>

      {addOpen && (
        <div className="add-form-grid">
          {PRIMITIVES.map((primitive) => (
            <button
              type="button"
              className="add-form"
              key={primitive.kind}
              onClick={() => onAdd(primitive.kind)}
              title={`Add ${primitive.label}`}
            >
              <span className="add-form-icon">
                <PrimitiveIcon kind={primitive.kind} size={21} />
              </span>
              <span>{primitive.label}</span>
            </button>
          ))}
        </div>
      )}

      <div
        className="object-list"
        role="listbox"
        aria-label="Objects"
        aria-activedescendant={selectedId ? `object-${selectedId}` : undefined}
        tabIndex={0}
      >
        {objects.length === 0 && (
          <div className="outliner-empty">
            <div className="empty-orbit" aria-hidden="true">
              <span />
            </div>
            <p>Nothing in the scene yet.</p>
            <button type="button" className="text-button" onClick={() => onAddOpenChange(true)}>
              Add your first form
            </button>
          </div>
        )}
        {objects.map((object) => {
          const selected = object.id === selectedId
          return (
            <div
              key={object.id}
              id={`object-${object.id}`}
              role="option"
              aria-selected={selected}
              className={`object-row ${selected ? 'is-selected' : ''} ${object.visible ? '' : 'is-hidden'}`}
              onClick={() => onSelect(object.id)}
              onDoubleClick={() => onFocus(object.id)}
            >
              <span className="object-icon">
                <PrimitiveIcon kind={object.kind} size={17} />
              </span>
              <span className="object-name" title={object.name}>
                {object.name}
              </span>
              <button
                type="button"
                className="visibility-button"
                onClick={(event) => {
                  event.stopPropagation()
                  onToggleVisible(object.id)
                }}
                aria-label={`${object.visible ? 'Hide' : 'Show'} ${object.name}`}
                title={object.visible ? 'Hide object' : 'Show object'}
              >
                {object.visible ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
            </div>
          )
        })}
      </div>

      <div className="outliner-footer">
        <span>Double-click to frame</span>
        <kbd>F</kbd>
      </div>
    </aside>
  )
}
