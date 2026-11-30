/*
 * Review Streams'in tek geometri kaynagi. Veri dugumleri (HTML), ince cizgiler (SVG) ve isik
 * (shader) ayni akis denklemini kullanir; shader tarafi streamShader.ts icindeki laneY'dir.
 */

import type { AnalysisSummary } from '@/types/api'
import type { PullRequestRuns } from './model'

export const MAX_LANES = 4
const MAX_NODES = 18
/** Iki tarih etiketinin merkezleri arasinda en az bu kadar yer olmali. */
const DATE_ROOM = 54
/** Isik sahnenin altinda, calisma guvertelerinin arkasinda bu kadar daha surer. */
const DEPTH = 460
const NARROW_DEPTH = 90

export interface Lane {
  pullRequest: PullRequestRuns
  /** Akisin sol uctaki ve mercege vardigi yukseklik. */
  from: number
  to: number
  phase: number
}

export interface Node {
  run: AnalysisSummary
  lane: number
  x: number
  y: number
  size: number
  /** Mercekteki sayiya dahil. */
  counted: boolean
}

export interface Scene {
  width: number
  /** Veri sahnesinin yuksekligi. */
  height: number
  /** Isik tuvalinin sahnenin altina tasan kismi. */
  depth: number
  narrow: boolean
  lens: { x: number; y: number; radius: number }
  /** Dugumlerin basladigi yer. */
  start: number
  /** Akislarin birlesmeye basladigi ve mercege vardigi yer. */
  bendFrom: number
  bendTo: number
  wave: number
  lanes: Lane[]
  nodes: Node[]
  days: { label: string; x: number; line: number | null }[]
  hiddenLanes: number
  hiddenRuns: number
}

const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

export function laneY(scene: Pick<Scene, 'bendFrom' | 'bendTo' | 'wave'>, lane: Lane, x: number) {
  const bend = smooth(scene.bendFrom, scene.bendTo, x)
  const sway = Math.sin(x * 0.011 + lane.phase) * scene.wave * (1 - bend)
  return lane.from + (lane.to - lane.from) * bend + sway
}

const dayOf = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/** narrow: yazi sutunu akislarin ustundedir (overview.css kapsayici sorgusu belirler). */
export function buildScene(
  pullRequests: PullRequestRuns[],
  width: number,
  height: number,
  narrow: boolean,
): Scene {
  const radius = narrow
    ? Math.min(height * 0.31, width * 0.21)
    : Math.min(height * 0.29, width * 0.095, 118)
  // Genis ekranda mercegin saginda onem derecesi yorungesi icin yer kalir.
  const lens = {
    x: narrow ? width - radius - 18 : width - radius - 196,
    y: height * (narrow ? 0.5 : 0.46),
    radius,
  }
  const start = narrow ? 30 : 362
  const bendTo = lens.x - radius * 0.72
  const bendFrom = start + (bendTo - start) * 0.5

  const shown = pullRequests.slice(0, MAX_LANES)
  const lanes: Lane[] = shown.map((pullRequest, index) => {
    const [top, range] = narrow ? [0.2, 0.48] : [0.19, 0.55]
    const spread = shown.length === 1 ? 0.48 : top + (range * index) / (shown.length - 1)
    const from = height * spread
    return { pullRequest, from, to: lens.y + (from - lens.y) * 0.12, phase: index * 2.3 + 0.8 }
  })
  const shape = { bendFrom, bendTo, wave: narrow ? 6 : 11 }

  // Analizler butun akislarda ortak zaman sirasiyla, soldan saga ve esit aralikla dizilir.
  const all = lanes
    .flatMap((lane, index) => lane.pullRequest.runs.map((run) => ({ run, lane: index })))
    .sort((a, b) => a.run.createdAt.localeCompare(b.run.createdAt))
  const drawn = all.slice(-MAX_NODES)
  const end = bendFrom + (bendTo - bendFrom) * 0.66
  const first = start + 14
  const gap = drawn.length > 1 ? (end - first) / (drawn.length - 1) : 0

  const nodes: Node[] = drawn.map(({ run, lane }, index) => {
    const x = drawn.length === 1 ? end : first + gap * index
    const base = run.status === 'FAILED' ? 19 : 19 + Math.min(run.findingCount, 6) * 2.8
    const room = gap > 0 ? Math.max(14, gap * 1.02) : base
    return {
      run,
      lane,
      x,
      y: laneY(shape, lanes[lane], x),
      size: Math.min(base, narrow ? Math.max(15, room) : room),
      counted: lanes[lane].pullRequest.latestCompleted?.id === run.id,
    }
  })

  const days: Scene['days'] = []
  let groupStart = 0
  for (let index = 1; index <= nodes.length; index++) {
    const label = dayOf(nodes[groupStart].run.createdAt)
    if (index < nodes.length && dayOf(nodes[index].run.createdAt) === label) continue
    days.push({
      label,
      x: (nodes[groupStart].x + nodes[index - 1].x) / 2,
      line: groupStart === 0 ? null : (nodes[groupStart - 1].x + nodes[groupStart].x) / 2,
    })
    groupStart = index
  }
  // Sigmayan tarihler yazilmaz; en yeni gunlerden geriye dogru yer ayrilir.
  let free = Infinity
  const labelled = days
    .toReversed()
    .filter((day) => {
      if (day.x > free - DATE_ROOM) return false
      free = day.x
      return true
    })
    .toReversed()

  return {
    width,
    height,
    depth: narrow ? NARROW_DEPTH : DEPTH,
    narrow,
    lens,
    start,
    ...shape,
    lanes,
    nodes,
    days: labelled,
    hiddenLanes: pullRequests.length - shown.length,
    hiddenRuns: all.length - drawn.length,
  }
}
