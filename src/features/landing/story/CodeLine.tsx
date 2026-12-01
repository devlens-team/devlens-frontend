/* Tanitim ornekleri icin kucuk bir Python renklendiricisi; genel amacli degildir. */

const TOKENS =
  /(#.*$)|(f?"(?:[^"\\]|\\.)*")|\b(def|return|import|from|class|if|None|for|in)\b|\b(\d+)\b|\b([a-z_]+)(?=\()/g
const KINDS = ['comment', 'string', 'keyword', 'number', 'call']

function highlight(text: string) {
  const parts: { kind: string; text: string }[] = []
  let end = 0
  for (const match of text.matchAll(TOKENS)) {
    if (match.index > end) parts.push({ kind: 'plain', text: text.slice(end, match.index) })
    const kind = KINDS[match.slice(1).findIndex(Boolean)]
    if (kind === 'string' && match[0].startsWith('f')) {
      // f-string icindeki degisken ayrica isaretlenir: acik tam olarak orada
      for (const piece of match[0].split(/(\{[^}]*\})/)) {
        parts.push({ kind: piece.startsWith('{') ? 'inject' : 'string', text: piece })
      }
    } else {
      parts.push({ kind, text: match[0] })
    }
    end = match.index + match[0].length
  }
  if (end < text.length) parts.push({ kind: 'plain', text: text.slice(end) })
  return parts
}

interface Props {
  number: number | string
  text: string
  mark?: '+' | '-'
  className?: string
}

export default function CodeLine({ number, text, mark, className = '' }: Props) {
  return (
    <div className={`lp-codeline ${className}`} data-mark={mark}>
      <span className="lp-gutter-number">{number}</span>
      <span className="lp-gutter-mark">{mark}</span>
      <code>
        {highlight(text).map((part, index) => (
          <span key={index} className={`tk-${part.kind}`}>
            {part.text}
          </span>
        ))}
      </code>
    </div>
  )
}
