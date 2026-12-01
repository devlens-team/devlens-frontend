import type { KeyboardEvent, ReactNode } from 'react'
import { CAPABILITIES } from '@/features/capabilities'
import { TABS, type Tab } from '@/features/review-inspector/selection'

const TAB_LABEL: Record<Tab, string> = {
  finding: 'Finding',
  patch: 'Suggested patch',
  validation: 'Validation',
  approval: 'Approval',
}

const TAB_READY: Record<Tab, boolean> = {
  finding: true,
  patch: CAPABILITIES.patch,
  validation: CAPABILITIES.validation,
  approval: CAPABILITIES.approval,
}

interface Props {
  tab: Tab
  onTab: (tab: Tab) => void
  /** Sekmelerin yonettigi panelin kimligi. */
  panelId: string
  /** Ilk sekmenin adi ekrana gore degisebilir. */
  findingLabel?: string
  /** Sekme satirinin sagi. */
  children?: ReactNode
}

/** Bulgudan onaya inceleme adimlari; Overview ve ayrinti ekraninda ayni. Ok tuslari gezdirir. */
export default function StageTabs({ tab, onTab, panelId, findingLabel, children }: Props) {
  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!by) return
    event.preventDefault()
    const next = TABS[(TABS.indexOf(tab) + by + TABS.length) % TABS.length]
    onTab(next)
    document.getElementById(`tab-${next}`)?.focus()
  }

  return (
    <div className="stage-tabs">
      <div role="tablist" aria-label="Review steps" onKeyDown={onKey}>
        {TABS.map((item) => (
          <button
            key={item}
            id={`tab-${item}`}
            type="button"
            role="tab"
            aria-selected={tab === item}
            aria-controls={panelId}
            tabIndex={tab === item ? 0 : -1}
            data-planned={!TAB_READY[item] || undefined}
            title={TAB_READY[item] ? undefined : `${TAB_LABEL[item]} is planned`}
            onClick={() => onTab(item)}
          >
            {item === 'finding' && findingLabel ? findingLabel : TAB_LABEL[item]}
            {!TAB_READY[item] && <span className="visually-hidden">, planned</span>}
          </button>
        ))}
      </div>
      {children}
    </div>
  )
}
