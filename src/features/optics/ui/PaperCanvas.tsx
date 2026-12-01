import { useEffect, useRef } from 'react'
import type { ExposedSheet } from '../../../shared/document'
import { paintSheet } from '../lib/develop'
import { PAPER_WIDTH, PAPER_HEIGHT } from '../model/physics'
import type { BenchConfig, ShutterSegment } from '../model/physics'
import type { RingPoint, LabelReadout } from './viewTypes'

interface Props {
  sheet: ExposedSheet | null
  config: BenchConfig
  ring: RingPoint[]
  labels: LabelReadout[]
  segments: ShutterSegment[]
  progress: number
  developed: boolean
  showTrace: boolean
  showCrops: boolean
  selectedLabel: string | null
  onSelectLabel: (id: string) => void
}

const S = 3 // px per mm

export function PaperCanvas(props: Props) {
  const { sheet, ring, labels, segments, progress, developed, showTrace, showCrops, selectedLabel, onSelectLabel } = props
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const w = PAPER_WIDTH * S, h = PAPER_HEIGHT * S
    canvas.width = w; canvas.height = h
    if (sheet) paintSheet(sheet, canvas, developed ? progress : 0.08, !developed)
    else {
      ctx.fillStyle = '#1d4360'
      ctx.fillRect(0, 0, w, h)
      const d = ctx.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, w * 0.9)
      d.addColorStop(0, '#24506f90'); d.addColorStop(1, '#153449')
      ctx.fillStyle = d
      ctx.fillRect(0, 0, w, h)
    }
    const toX = (u: number) => (u + PAPER_WIDTH / 2) * S
    const toY = (v: number) => (v + PAPER_HEIGHT / 2) * S

    // coordinate ticks
    if (!developed) {
      ctx.fillStyle = '#ffffff22'
      for (let u = -60; u <= 60; u += 20) ctx.fillRect(toX(u), 0, 1, h)
      for (let v = -90; v <= 90; v += 20) ctx.fillRect(0, toY(v), w, 1)
    }

    // marker ring (full loop), dimmed where hidden
    if (showTrace) {
      ctx.lineWidth = 1.1
      for (const pt of ring) {
        const x = toX(pt.u), y = toY(pt.v)
        if (x < 0 || x > w || y < 0 || y > h) continue
        ctx.fillStyle = pt.visible ? '#ffd9a8' : '#e08a6a'
        ctx.beginPath(); ctx.arc(x, y, pt.visible ? 2 : 1.4, 0, Math.PI * 2); ctx.fill()
      }
    }

    // segment arcs: highlight the two visible pieces and the gap
    if (!developed) {
      for (const seg of segments) {
        if (!seg.visible) continue
        ctx.strokeStyle = '#ffbe7c'
        ctx.lineWidth = 2
        ctx.beginPath()
        let began = false
        for (const pt of ring) {
          const phase = ((pt.theta * 180 / Math.PI % 360) + 360) % 360
          const inSeg = wrapIn(phase, seg.from, seg.to)
          const x = toX(pt.u), y = toY(pt.v)
          if (inSeg && pt.visible) {
            if (!began) { ctx.moveTo(x, y); began = true } else ctx.lineTo(x, y)
          } else if (began) { began = false }
        }
        ctx.stroke()
      }
    }

    // label callouts
    for (const label of labels) {
      const x = toX(label.center[0]), y = toY(label.center[1])
      const rw = label.width * S, rh = label.height * S
      ctx.strokeStyle = selectedLabel === label.id ? '#ffbd7a' : '#ffffffaa'
      ctx.lineWidth = selectedLabel === label.id ? 2 : 1
      ctx.setLineDash([4, 3])
      ctx.strokeRect(x - rw / 2 - 3, y - rh / 2 - 3, rw + 6, rh + 6)
      ctx.setLineDash([])
      if (showCrops) {
        ctx.fillStyle = '#0d2836cc'
        ctx.fillRect(x - rw / 2 - 3, y - rh / 2 - 4, Math.max(rw + 6, 46), 12)
        ctx.fillStyle = label.margin >= 0 ? '#cde6c4' : '#ffb59a'
        ctx.font = '9px "IBM Plex Mono", monospace'
        ctx.textAlign = 'left'
        ctx.fillText(`${label.text} ${label.clarity.toFixed(1)}× / ${label.blue.toFixed(2)}D`, x - rw / 2 - 1, y - rh / 2 + 4)
      }
    }
  }, [sheet, ring, labels, segments, progress, developed, showTrace, showCrops, selectedLabel])

  return <canvas
    ref={ref}
    className="paper-art plate-canvas"
    aria-label={developed ? '显影后的蓝晒纸样' : '接触印相纸面'}
    onClick={event => {
      const bounds = event.currentTarget.getBoundingClientRect()
      const u = (event.clientX - bounds.left) / bounds.width * PAPER_WIDTH - PAPER_WIDTH / 2
      const v = (event.clientY - bounds.top) / bounds.height * PAPER_HEIGHT - PAPER_HEIGHT / 2
      let best: { id: string; d: number } | null = null
      for (const label of labels) {
        const d = Math.hypot(u - label.center[0], v - label.center[1])
        if (d < 18 && (!best || d < best.d)) best = { id: label.id, d }
      }
      if (best) onSelectLabel(best.id)
    }}
  />
}

function wrapIn(phase: number, from: number, to: number) {
  const a = ((from % 360) + 360) % 360
  const b = ((to % 360) + 360) % 360
  return b < a ? phase >= a || phase < b : phase >= a && phase < b
}
