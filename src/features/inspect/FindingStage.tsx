import type { CSSProperties } from 'react'
import { CheckIcon, CopyIcon, DownIcon, FileIcon, UpIcon } from '@/components/icons'
import { formatLines } from '@/features/analyses/format'
import { SeverityMark } from '@/features/analyses/marks'
import { SEVERITY_LABEL } from '@/features/analyses/severity'
import type { Finding } from '@/types/api'
import { highlight } from './highlight'
import { useCopy } from './useCopy'

interface Props {
  finding: Finding
  position: number
  total: number
  onStep: (step: 1 | -1) => void
}

/*
 * Secili bulgu. Bulgu metinleri modelden gelir ve duz metin olarak basilir.
 * Backend yalnizca kanit satirlarini verir; tam dosya ya da diff gibi gosterilmez.
 */
export default function FindingStage({ finding, position, total, onStep }: Props) {
  const { copy, label, message } = useCopy()
  const lines = finding.evidence.replace(/\r/g, '').replace(/\n+$/, '').split('\n')
  // Satir numarasi yalnizca kanit, bildirilen aralikla birebir ortusuyorsa yazilir.
  const numbered = lines.length === finding.lineEnd - finding.lineStart + 1
  const location = `${finding.file}:${finding.lineStart}`
  const confidence = Math.round(finding.confidence * 100)
  const slash = finding.file.lastIndexOf('/') + 1

  return (
    <article
      className="stage surface"
      data-severity={finding.severity}
      aria-labelledby="stage-title"
    >
      {/* Bulgu degisince icerik yeniden belirir. */}
      <div className="stage-content" key={finding.id}>
        <header className="stage-head">
          <p className="stage-rank">
            <SeverityMark severity={finding.severity} />
            <b>{SEVERITY_LABEL[finding.severity]}</b>
            <span>{finding.category.replaceAll('_', ' ')}</span>
          </p>
          <div className="stage-step">
            <span>
              {position + 1} of {total}
            </span>
            <button
              type="button"
              className="action"
              data-icon
              aria-label="Previous finding"
              disabled={position === 0}
              onClick={() => onStep(-1)}
            >
              <UpIcon />
            </button>
            <button
              type="button"
              className="action"
              data-icon
              aria-label="Next finding"
              disabled={position === total - 1}
              onClick={() => onStep(1)}
            >
              <DownIcon />
            </button>
          </div>
        </header>

        <h2 id="stage-title">{finding.title}</h2>

        <figure className="evidence">
          <figcaption>
            <span className="evidence-path">
              <FileIcon />
              <span>
                <i>{finding.file.slice(0, slash)}</i>
                <b>{finding.file.slice(slash)}</b>
              </span>
              <em>{formatLines(finding.lineStart, finding.lineEnd)}</em>
            </span>
            <span className="evidence-actions">
              <button
                type="button"
                className="action"
                data-quiet
                onClick={() => copy('path', location)}
              >
                <CopyIcon />
                {label('path', 'Copy path')}
              </button>
              <button
                type="button"
                className="action"
                data-quiet
                onClick={() => copy('code', finding.evidence)}
              >
                {label('code', 'Copy code') === 'Copied' ? <CheckIcon /> : <CopyIcon />}
                {label('code', 'Copy code')}
              </button>
            </span>
          </figcaption>
          {/* Yatay kaydirilan kod klavye ile de kaydirilabilsin. */}
          <pre tabIndex={0} role="group" aria-label="Code evidence">
            {lines.map((line, index) => (
              <span
                className="evidence-line"
                key={index}
                style={{ '--order': index } as CSSProperties}
              >
                <span className="evidence-number" aria-hidden="true">
                  {numbered ? finding.lineStart + index : '›'}
                </span>
                <code>
                  {highlight(line, finding.file).map((token, part) => (
                    <span key={part} className={`code-${token.kind}`}>
                      {token.text}
                    </span>
                  ))}
                </code>
              </span>
            ))}
          </pre>
          <p>
            Evidence quoted by the model. This is not the full file or the diff.
            {!numbered && ' The quoted lines do not map one to one onto the reported range.'}
          </p>
        </figure>
        <p className="visually-hidden" role="status">
          {message}
        </p>

        <div className="stage-lower">
          <section aria-labelledby="why-title">
            <h3 id="why-title">Explanation</h3>
            <p>{finding.explanation}</p>
          </section>

          <section className="confidence" aria-labelledby="confidence-title">
            <h3 id="confidence-title">Model-reported confidence</h3>
            <p className="confidence-value">
              {confidence}
              <span>%</span>
            </p>
            <span className="confidence-scale" aria-hidden="true">
              {Array.from({ length: 20 }, (_, index) => (
                <i key={index} data-on={index < Math.round(finding.confidence * 20) || undefined} />
              ))}
            </span>
            <p>The model's own estimate. It is not a measured accuracy.</p>
          </section>
        </div>
      </div>
    </article>
  )
}
