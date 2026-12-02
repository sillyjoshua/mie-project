import type { PrimitiveKind } from '../editor/types'

export function PrimitiveIcon({ kind, size = 20 }: { kind: PrimitiveKind; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.35,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }

  switch (kind) {
    case 'box':
      return (
        <svg {...common}>
          <path d="m12 2.8 8 4.4v9.6l-8 4.4-8-4.4V7.2l8-4.4Z" />
          <path d="m4.4 7.4 7.6 4.2 7.6-4.2M12 11.6v9.2" />
        </svg>
      )
    case 'sphere':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.7" />
          <ellipse cx="12" cy="12" rx="3.5" ry="8.7" />
          <path d="M3.6 12h16.8" />
        </svg>
      )
    case 'cylinder':
      return (
        <svg {...common}>
          <ellipse cx="12" cy="5.6" rx="7.1" ry="2.8" />
          <path d="M4.9 5.6v12.8c0 1.5 3.2 2.8 7.1 2.8s7.1-1.3 7.1-2.8V5.6" />
          <path d="M4.9 15.4c0 1.5 3.2 2.8 7.1 2.8s7.1-1.3 7.1-2.8" opacity=".45" />
        </svg>
      )
    case 'cone':
      return (
        <svg {...common}>
          <ellipse cx="12" cy="18.4" rx="7.1" ry="2.8" />
          <path d="m4.9 18.4 7.1-15 7.1 15" />
          <path d="M9.6 10.5h4.8" opacity=".45" />
        </svg>
      )
    case 'torus':
      return (
        <svg {...common}>
          <ellipse cx="12" cy="12" rx="9" ry="5.7" />
          <ellipse cx="12" cy="12" rx="4.3" ry="2.2" />
        </svg>
      )
    case 'knot':
      return (
        <svg {...common}>
          <path d="M8.2 7.3c-3.4 1.1-4.5 5.4-1.7 7.4 2.2 1.6 5.3.7 5.8-1.7.4-2-1.4-3.7-3.3-3.1-1.6.5-1.9 2.5-.7 3.5" />
          <path d="M15.8 16.7c3.4-1.1 4.5-5.4 1.7-7.4-2.2-1.6-5.3-.7-5.8 1.7-.4 2 1.4 3.7 3.3 3.1 1.6-.5 1.9-2.5.7-3.5" />
        </svg>
      )
    case 'plane':
      return (
        <svg {...common}>
          <path d="M3.2 16.5 9.5 5l11.3 2.5L14.5 19 3.2 16.5Z" />
          <path d="m9.5 5 5 14M3.2 16.5l11.3 2.5" opacity=".45" />
        </svg>
      )
  }
}
