import type { CSSProperties } from 'react'
import { CheckIcon, CopyIcon, ExternalIcon, FileIcon } from '@/components/icons'
import { formatLines } from '@/features/analyses/format'
import { SeverityMark } from '@/features/analyses/marks'
import { SEVERITY_LABEL } from '@/features/analyses/severity'
import CodeLine from '@/features/code/CodeLine'
import { evidenceLines } from '@/features/code/evidence'
import { codeLocationUrl, languageOf } from '@/features/code/language'
import { categoryName } from '@/features/analyses/metrics'
import { useCopy } from '@/features/inspect/useCopy'
import type { Finding } from '@/types/api'
import '@/styles/code.css'

interface Props {
  finding: Finding
  repo: string
  headSha: string
}

/*
 * Kod kanitinin editor yuzeyi. Backend yalnizca kanit satirlarini verir: tam dosya ya da diff gibi
 * gosterilmez. Satir numarasi ve "isaretli satir" yalnizca kanit, bildirilen aralikla birebir
 * ortusuyorsa yazilir.
 */
export default function CodeEvidence({ finding, repo, headSha }: Props) {
  const { copy, label, message } = useCopy()
  const lines = evidenceLines(finding.evidence)
  const numbered = lines.length === finding.lineEnd - finding.lineStart + 1
  const slash = finding.file.lastIndexOf('/') + 1
  const range = formatLines(finding.lineStart, finding.lineEnd)
  const language = languageOf(finding.file)
  const url = codeLocationUrl(repo, headSha, finding.file, finding.lineStart, finding.lineEnd)

  return (
    <figure className="editor" data-severity={finding.severity}>
      <figcaption>
        <span className="editor-file">
          <FileIcon />
          <span>
            <i>{finding.file.slice(0, slash)}</i>
            <b>{finding.file.slice(slash)}</b>
          </span>
        </span>
        <span className="editor-actions">
          <button type="button" title="Copy code" onClick={() => copy('code', finding.evidence)}>
            {label('code', 'Copy code') === 'Copied' ? <CheckIcon /> : <CopyIcon />}
            {label('code', 'Copy code')}
          </button>
          <button
            type="button"
            title="Copy path"
            onClick={() => copy('path', `${finding.file}:${finding.lineStart}`)}
          >
            <CopyIcon />
            {label('path', 'Copy path')}
          </button>
          {url && (
            <a href={url} target="_blank" rel="noreferrer" title="Open on GitHub">
              <ExternalIcon />
              Open on GitHub
            </a>
          )}
        </span>
      </figcaption>

      {/* Uzun satirlar klavye ile de kaydirilabilsin. */}
      <pre tabIndex={0} role="group" aria-label={`Code evidence, ${finding.file}, ${range}`}>
        {lines.map((line, index) => (
          <span
            className="editor-line"
            data-flagged={numbered || undefined}
            key={`${finding.id}-${index}`}
            style={{ '--order': index } as CSSProperties}
          >
            <span className="editor-number" aria-hidden="true">
              {numbered ? finding.lineStart + index : ''}
            </span>
            <CodeLine text={line} file={finding.file} />
          </span>
        ))}
        {/* Isaretli araligin altinda, editorlerdeki sorun satiri gibi. */}
        <span className="editor-problem" key={finding.id}>
          <SeverityMark severity={finding.severity} />
          <b>{SEVERITY_LABEL[finding.severity]}</b>
          <span>
            {categoryName(finding.category)} reported on {range}
          </span>
        </span>
      </pre>

      <p className="editor-status">
        <span>{language ?? 'Plain text'}</span>
        <span>
          Evidence quoted by the model. This is not the full file or the diff.
          {!numbered && ' The quoted lines do not map one to one onto the reported range.'}
        </span>
      </p>
      <span className="visually-hidden" role="status">
        {message}
      </span>
    </figure>
  )
}
