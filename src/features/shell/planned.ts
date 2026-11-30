/* Planli ekranlarin kapsami: Figma taslagindaki islevler ve AI sozlesmesi (bkz. ozellik haritasi). */

export const PLANNED = {
  patches: {
    title: 'Patches',
    summary: 'Suggested fixes for findings, and what happened to each of them.',
    shows: [
      'Every suggested patch with its finding, pull request and file',
      'Before and after comparison, split or unified',
      'Whether the patch was generated, validated, approved, rejected or became stale',
      'History of patches that reached a branch',
    ],
    needs: [
      'The patch endpoint in the AI service, defined in the contract',
      'Backend storage and endpoints for patches',
      'A check that the patch still matches the current commit',
    ],
  },
  validation: {
    title: 'Validation',
    summary: 'Sandbox runs that test a suggested patch before anyone approves it.',
    shows: [
      'Whether the patch applies, parses and passes the tests',
      'Test results and execution logs of each run',
      'The sandbox image and its limits',
    ],
    needs: [
      'Test generation and a result format in the AI contract',
      'An isolated runner and backend endpoints for its results',
      'Suggested patches to validate',
    ],
  },
  experiments: {
    title: 'Experiments',
    summary: 'Comparison of review models on the same labelled changes.',
    shows: [
      'Precision, recall and F1 score for each model',
      'Latency and token use side by side',
      'The dataset, prompt version and context level of each experiment',
    ],
    needs: [
      'A local model provider next to the hosted one',
      'A labelled dataset and an endpoint for experiment results',
    ],
  },
} as const

export type PlannedKey = keyof typeof PLANNED
