/*
 * AI sozlesmesindeki Patch yanitinin karsiligi (devlens-ai/contracts/devlens.schema.json).
 * Backend henuz bu veriyi sunmuyor; uc nokta geldiginde alan adlari onun yanitina gore kontrol edilir.
 */

export interface PatchEdit {
  path: string
  /** Dosyada tam bir kez eslesen eski blok. */
  search: string
  replace: string
}

export interface PatchNewFile {
  path: string
  content: string
}

export interface Patch {
  findingId: string
  /** Yamanin uretildigi commit; PR basi degistiyse yama uygulanmaz. */
  sourceSha: string
  status: 'ok' | 'no_patch'
  reason?: string
  edits: PatchEdit[]
  newFiles: PatchNewFile[]
  explanation: string
  model: string
}
