/** Kanit metni satirlara; sondaki bos satirlar atilir. */
export function evidenceLines(evidence: string): string[] {
  return evidence.replace(/\r/g, '').replace(/\n+$/, '').split('\n')
}
