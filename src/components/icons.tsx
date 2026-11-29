/* Satir ici SVG ikonlar. Hepsi susleme amaclidir; anlami yanindaki metin tasir. */
import type { ReactNode } from 'react'

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export function ArrowLeftIcon() {
  return (
    <Icon>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </Icon>
  )
}

export function ChevronIcon() {
  return (
    <Icon>
      <path d="M9 6l6 6-6 6" />
    </Icon>
  )
}

export function ExternalIcon() {
  return (
    <Icon>
      <path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
    </Icon>
  )
}

export function AlertIcon() {
  return (
    <Icon>
      <path d="M12 3 2 20h20L12 3ZM12 10v4M12 17.5v.01" />
    </Icon>
  )
}

export function CheckIcon() {
  return (
    <Icon>
      <path d="m5 13 4 4L19 7" />
    </Icon>
  )
}

export function CrossIcon() {
  return (
    <Icon>
      <path d="M6 6l12 12M18 6 6 18" />
    </Icon>
  )
}

export function LogoMark() {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="logo-ring" x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: 'var(--beam)' }} />
          <stop offset="1" style={{ stopColor: 'var(--prism)' }} />
        </linearGradient>
      </defs>
      <circle cx="14" cy="14" r="10" stroke="url(#logo-ring)" strokeWidth="3" />
      <path d="m21.5 21.5 7 7" stroke="url(#logo-ring)" strokeWidth="3.5" strokeLinecap="round" />
      <path
        d="m11 11-3 3 3 3M17 11l3 3-3 3"
        stroke="var(--text)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
