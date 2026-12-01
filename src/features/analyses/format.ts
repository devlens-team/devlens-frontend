export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
}

export function shortSha(sha: string): string {
  return sha.slice(0, 7)
}

export function formatLines(start: number, end: number): string {
  return start === end ? `line ${start}` : `lines ${start}–${end}`
}

export function formatSeconds(value: number): string {
  return value < 1 ? 'under 1 s' : `${Math.round(value)} s`
}
