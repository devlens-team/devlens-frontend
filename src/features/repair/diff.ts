/* Yama sozlesmesindeki "search" ve "replace" bloklarindan satir bazli fark. */

import { evidenceLines } from '@/features/code/evidence'

export interface DiffRow {
  kind: 'same' | 'removed' | 'added'
  text: string
  /** Blok icindeki satir sirasi; dosyadaki satir numarasi degildir. */
  before: number | null
  after: number | null
}

/** En uzun ortak alt dizi; bloklar birkac satirliktir. */
export function diffLines(search: string, replace: string): DiffRow[] {
  const a = search === '' ? [] : evidenceLines(search)
  const b = replace === '' ? [] : evidenceLines(replace)
  const common = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      common[i][j] =
        a[i] === b[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1])
    }
  }
  const rows: DiffRow[] = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      rows.push({ kind: 'same', text: a[i], before: ++i, after: ++j })
    } else if (i < a.length && (j >= b.length || common[i + 1][j] >= common[i][j + 1])) {
      rows.push({ kind: 'removed', text: a[i], before: ++i, after: null })
    } else {
      rows.push({ kind: 'added', text: b[j], before: null, after: ++j })
    }
  }
  return rows
}

/** Yan yana gorunum icin: silinen ve eklenen bloklar ayni hizaya getirilir. */
export function pairRows(rows: DiffRow[]): [DiffRow | null, DiffRow | null][] {
  const pairs: [DiffRow | null, DiffRow | null][] = []
  let removed: DiffRow[] = []
  let added: DiffRow[] = []
  const flush = () => {
    for (let i = 0; i < Math.max(removed.length, added.length); i += 1) {
      pairs.push([removed[i] ?? null, added[i] ?? null])
    }
    removed = []
    added = []
  }
  for (const row of rows) {
    if (row.kind === 'removed') removed.push(row)
    else if (row.kind === 'added') added.push(row)
    else {
      flush()
      pairs.push([row, row])
    }
  }
  flush()
  return pairs
}
