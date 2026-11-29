import { useState } from 'react'
import { AlertIcon, FileIcon, FlaskIcon, SparkIcon } from '@/components/icons'
import FindingCard from '@/features/analyses/FindingCard'
import { formatLines } from '@/features/analyses/format'
import { SEVERITIES, SEVERITY_LABEL } from '@/features/analyses/severity'
import type { Finding } from '@/types/api'

/**
 * Solda bulgu listesi, sagda secilen bulgunun ayrintisi. Dar ekranda alt alta dizilir.
 * Bulgu metinleri LLM'den gelir; FindingCard onlari duz metin olarak basar.
 */
export default function FindingInspector({ findings }: { findings: Finding[] }) {
  const sorted = findings.toSorted(
    (a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity),
  )
  const [selectedId, setSelectedId] = useState(sorted[0]?.id)
  const selected = sorted.find((finding) => finding.id === selectedId) ?? sorted[0]

  if (!selected) return null

  return (
    <div className="inspector">
      <div className="inspector-list">
        <p className="panel-label">
          Findings <span className="nav-count">{sorted.length}</span>
        </p>
        <ul>
          {sorted.map((finding) => (
            <li key={finding.id}>
              <button
                type="button"
                className="inspector-item"
                data-severity={finding.severity}
                aria-pressed={finding.id === selected.id}
                onClick={() => setSelectedId(finding.id)}
              >
                <span className="severity-tag">{SEVERITY_LABEL[finding.severity]}</span>
                <strong>{finding.title}</strong>
                <span className="inspector-file">
                  <FileIcon />
                  <code>{finding.file}</code>
                  <span>{formatLines(finding.lineStart, finding.lineEnd)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="inspector-detail">
        {/* Yama ve test uretimi henuz yok; sekmeler yer tutar, tiklanamaz. */}
        <div className="inspector-tabs" role="tablist" aria-label="Finding details">
          <button
            type="button"
            role="tab"
            id="inspector-tab-finding"
            aria-selected="true"
            aria-controls="inspector-panel"
            className="inspector-tab"
          >
            <AlertIcon />
            Finding
          </button>
          <button
            type="button"
            role="tab"
            aria-selected="false"
            aria-disabled="true"
            className="inspector-tab"
            tabIndex={-1}
          >
            <SparkIcon />
            Suggested patch
            <span className="nav-soon">Soon</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected="false"
            aria-disabled="true"
            className="inspector-tab"
            tabIndex={-1}
          >
            <FlaskIcon />
            Tests
            <span className="nav-soon">Soon</span>
          </button>
        </div>
        <div role="tabpanel" id="inspector-panel" aria-labelledby="inspector-tab-finding">
          <FindingCard key={selected.id} finding={selected} />
        </div>
      </div>
    </div>
  )
}
