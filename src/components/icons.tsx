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

/** GitHub'in isareti; yalnizca GitHub ile giris dugmesinde. */
export function GitHubIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  )
}

export function SignOutIcon() {
  return (
    <Icon>
      <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h10" />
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

export function RepoIcon() {
  return (
    <Icon>
      <circle cx="6" cy="5" r="2" />
      <circle cx="6" cy="19" r="2" />
      <circle cx="18" cy="7" r="2" />
      <path d="M6 7v10M18 9a6 6 0 0 1-6 6H8" />
    </Icon>
  )
}

export function MenuIcon() {
  return (
    <Icon>
      <path d="M4 6h16M4 12h16M4 18h16" />
    </Icon>
  )
}

export function SearchIcon() {
  return (
    <Icon>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </Icon>
  )
}

export function FileIcon() {
  return (
    <Icon>
      <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5Z" />
      <path d="M14 3v5h5" />
    </Icon>
  )
}

export function RefreshIcon() {
  return (
    <Icon>
      <path d="M20 11a8 8 0 0 0-14.5-3.5M4 4v4h4M4 13a8 8 0 0 0 14.5 3.5M20 20v-4h-4" />
    </Icon>
  )
}

export function SidebarIcon() {
  return (
    <Icon>
      <path d="M4 5h16v14H4zM9.5 5v14" />
    </Icon>
  )
}

export function OverviewMark() {
  return (
    <Icon>
      <circle cx="15" cy="12" r="6" />
      <circle cx="15" cy="12" r="2" />
      <path d="M2 6c4 0 5 3.5 7.5 4.5M2 18c4 0 5-3.500 7.5-4.5" />
    </Icon>
  )
}

export function ReviewsMark() {
  return (
    <Icon>
      <path d="M3 7h6M15 7h6M3 17h10M19 17h2" />
      <circle cx="12" cy="7" r="3" />
      <circle cx="16" cy="17" r="3" />
    </Icon>
  )
}

export function ReposMark() {
  return (
    <Icon>
      <path d="M12 3 21 8l-9 5-9-5 9-5Z" />
      <path d="m3 13 9 5 9-5M3 17.500 12 22l9-4.500" />
    </Icon>
  )
}

export function PatchMark() {
  return (
    <Icon>
      <path d="M6 3h9l4 4v14H6zM15 3v4h4M9.5 11h5M12 8.5v5M9.5 17h5" />
    </Icon>
  )
}

export function ValidationMark() {
  return (
    <Icon>
      <path d="M12 3 20 6v6c0 4.6-3.2 7.6-8 9-4.8-1.4-8-4.4-8-9V6zM8.5 12l2.4 2.4 4.6-4.8" />
    </Icon>
  )
}

export function ExperimentMark() {
  return (
    <Icon>
      <path d="M9 3h6M10 3v6l-5.4 9A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.7-3L14 9V3M7.5 15h9" />
    </Icon>
  )
}

export function CopyIcon() {
  return (
    <Icon>
      <path d="M9 9h11v11H9zM15 5V4H4v11h1" />
    </Icon>
  )
}

export function PanelLeftIcon() {
  return (
    <Icon>
      <path d="M4 5h16v14H4zM9.500 5v14M6.500 9h0M6.500 12h0" />
    </Icon>
  )
}

export function PanelRightIcon() {
  return (
    <Icon>
      <path d="M4 5h16v14H4zM14.500 5v14M17.500 9h0M17.500 12h0" />
    </Icon>
  )
}

export function PreviewIcon() {
  return (
    <Icon>
      <path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z" />
      <circle cx="12" cy="12" r="2.800" />
    </Icon>
  )
}

export function UpIcon() {
  return (
    <Icon>
      <path d="m6 15 6-6 6 6" />
    </Icon>
  )
}

export function DownIcon() {
  return (
    <Icon>
      <path d="m6 9 6 6 6-6" />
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
