export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="logo" aria-label="mie">
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none">
          <path
            d="M7.2 23.5V8.5h4.1l4.7 7 4.7-7h4.1v15h-4V14.2l-4 6.1h-1.6l-4-6.1v9.3H7.2Z"
            fill="currentColor"
          />
        </svg>
      </span>
      {!compact && <span className="logo-word">mie</span>}
    </span>
  )
}
