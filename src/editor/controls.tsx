import { useEffect, useId, useRef, useState } from 'react'

function format(value: number) {
  if (!Number.isFinite(value)) return '0'
  return String(Math.round(value * 1000) / 1000)
}

export function NumberField({
  value,
  onChange,
  step = 0.1,
  min,
  max,
  label,
  ariaLabel,
  compact = false,
}: {
  value: number
  onChange: (value: number) => void
  step?: number
  min?: number
  max?: number
  label?: string
  ariaLabel?: string
  compact?: boolean
}) {
  const [draft, setDraft] = useState(format(value))
  const focused = useRef(false)

  useEffect(() => {
    if (!focused.current) setDraft(format(value))
  }, [value])

  return (
    <label className={`number-field ${compact ? 'number-field-compact' : ''}`}>
      {label && <span className="number-field-label">{label}</span>}
      <input
        type="text"
        inputMode="decimal"
        value={draft}
        aria-label={ariaLabel ?? label}
        onFocus={(event) => {
          focused.current = true
          event.currentTarget.select()
        }}
        onBlur={() => {
          focused.current = false
          setDraft(format(value))
        }}
        onChange={(event) => {
          const next = event.target.value
          setDraft(next)
          if (next.trim() === '' || next === '-' || next === '.') return
          const parsed = Number(next)
          if (!Number.isFinite(parsed)) return
          let clamped = parsed
          if (typeof min === 'number') clamped = Math.max(min, clamped)
          if (typeof max === 'number') clamped = Math.min(max, clamped)
          onChange(clamped)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
          if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault()
            const direction = event.key === 'ArrowUp' ? 1 : -1
            const next = Math.round((value + direction * step) * 1000) / 1000
            setDraft(format(next))
            onChange(next)
          }
        }}
      />
    </label>
  )
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  display,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  display?: string
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <label className="slider-field">
      <span className="slider-label">
        <span>{label}</span>
        <span className="slider-value">{display ?? Math.round(pct) + '%'}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ '--slider-pct': `${pct}%` } as React.CSSProperties}
      />
    </label>
  )
}

export function Toggle({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  hint?: string
}) {
  const id = useId()
  return (
    <label className="toggle-row" htmlFor={id}>
      <span>
        <span className="toggle-label">{label}</span>
        {hint && <span className="toggle-hint">{hint}</span>}
      </span>
      <input id={id} type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-thumb" />
      </span>
    </label>
  )
}

export function ColorField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = useState(value.toUpperCase())
  const focused = useRef(false)

  useEffect(() => {
    if (!focused.current) setDraft(value.toUpperCase())
  }, [value])

  return (
    <div className="color-field">
      <label className="color-swatch" style={{ background: value }}>
        <input type="color" value={value} onChange={(event) => onChange(event.target.value)} aria-label="Object color" />
      </label>
      <input
        className="color-hex"
        type="text"
        value={draft}
        maxLength={7}
        onFocus={() => {
          focused.current = true
        }}
        onBlur={() => {
          focused.current = false
          setDraft(value.toUpperCase())
        }}
        onChange={(event) => {
          const next = event.target.value.toUpperCase()
          setDraft(next)
          if (/^#[0-9A-F]{6}$/.test(next)) onChange(next)
        }}
        aria-label="Hex color"
      />
    </div>
  )
}
