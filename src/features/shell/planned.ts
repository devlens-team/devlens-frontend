/* Planli ekranlarin kullaniciya gorunen metni. Gelistirme notlari docs/TEKNIK-NOTLAR.md icindedir. */

export const PLANNED = {
  validation: {
    title: 'Validation',
    summary: 'Sandbox runs that test a suggested patch before anyone approves it.',
    empty: 'No validation runs yet',
    detail:
      'Sandbox validation is not available yet. Runs and their test results will appear here.',
  },
} as const

export type PlannedKey = keyof typeof PLANNED
