/*
 * Kod kanitlari icin kucuk bir renklendirici. Kanit birkac satirlik bir alintidir; tam bir
 * ayristirici degil, yorum, metin, sayi, anahtar sozcuk ve cagri ayrimi yeter.
 */

export interface Token {
  kind: 'plain' | 'comment' | 'string' | 'number' | 'keyword' | 'call'
  text: string
}

const HASH_COMMENTS = new Set(['py', 'rb', 'sh', 'yml', 'yaml', 'toml', 'pl'])

const KEYWORDS =
  'and|as|assert|async|await|break|case|catch|class|const|continue|def|default|del|do|elif|else|' +
  'enum|except|export|extends|false|False|final|finally|fn|for|from|func|function|go|if|' +
  'implements|import|in|instanceof|interface|is|lambda|let|new|nil|None|not|null|or|package|' +
  'pass|private|protected|public|raise|return|static|struct|super|switch|this|throw|throws|' +
  'true|True|try|type|typeof|var|void|while|with|yield|self|SELECT|FROM|WHERE|INSERT|UPDATE|DELETE'

export function highlight(line: string, path: string): Token[] {
  const extension = path.slice(path.lastIndexOf('.') + 1).toLowerCase()
  const comment = HASH_COMMENTS.has(extension) ? '#' : '//'
  const pattern = new RegExp(
    `(${comment}.*$)|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)` +
      `|\\b(${KEYWORDS})\\b|\\b(\\d+(?:\\.\\d+)?)\\b|\\b([A-Za-z_]\\w*)(?=\\()`,
    'g',
  )
  const kinds = ['comment', 'string', 'keyword', 'number', 'call'] as const
  const tokens: Token[] = []
  let end = 0
  for (const match of line.matchAll(pattern)) {
    if (match.index > end) tokens.push({ kind: 'plain', text: line.slice(end, match.index) })
    tokens.push({ kind: kinds[match.slice(1).findIndex(Boolean)], text: match[0] })
    end = match.index + match[0].length
  }
  if (end < line.length) tokens.push({ kind: 'plain', text: line.slice(end) })
  return tokens
}
