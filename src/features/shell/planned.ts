/* Planli ekranlarin kullaniciya gorunen metni. Gelistirme notlari docs/TEKNIK-NOTLAR.md icindedir. */

export const PLANNED = {
  validation: {
    title: 'Validation',
    summary: 'Sandbox runs that test a suggested patch before anyone approves it.',
    empty: 'No validation runs yet',
    detail:
      'Sandbox validation is not available yet. Runs and their test results will appear here.',
  },
  experiments: {
    title: 'Model experiments',
    summary: 'Comparison of review models on the same labelled changes.',
    empty: 'No experiments yet',
    detail: 'Model experiments are not available yet. Results will appear here once they exist.',
  },
} as const

export type PlannedKey = keyof typeof PLANNED
