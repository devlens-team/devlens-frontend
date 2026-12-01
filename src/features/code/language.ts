const LANGUAGES: Record<string, string> = {
  py: 'Python',
  java: 'Java',
  kt: 'Kotlin',
  js: 'JavaScript',
  jsx: 'JavaScript',
  ts: 'TypeScript',
  tsx: 'TypeScript',
  go: 'Go',
  rb: 'Ruby',
  rs: 'Rust',
  php: 'PHP',
  cs: 'C#',
  c: 'C',
  h: 'C',
  cpp: 'C++',
  sql: 'SQL',
  sh: 'Shell',
  yml: 'YAML',
  yaml: 'YAML',
  json: 'JSON',
  html: 'HTML',
  css: 'CSS',
}

/** Dosya uzantisindan dil adi; bilinmiyorsa null. */
export function languageOf(path: string): string | null {
  return LANGUAGES[path.slice(path.lastIndexOf('.') + 1).toLowerCase()] ?? null
}

/**
 * Kodun GitHub'daki yeri: analiz edilen commit ve bildirilen satir araligi.
 * Adres yalnizca depo ve commit beklenen bicimdeyse uretilir.
 */
export function codeLocationUrl(
  repo: string,
  sha: string,
  file: string,
  start: number,
  end: number,
): string | null {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo) || !/^[0-9a-f]{7,64}$/.test(sha)) {
    return null
  }
  const path = file.split('/').map(encodeURIComponent).join('/')
  const range = start === end ? `L${start}` : `L${start}-L${end}`
  return `https://github.com/${repo}/blob/${sha}/${path}#${range}`
}
