import { useEffect, useRef } from 'react'
import { PAPER_WIDTH, PAPER_HEIGHT, FIELD_RADIUS, SCENE } from '../model/physics'
import type { BenchConfig } from '../model/physics'
import type { RingPoint } from './viewTypes'

interface Props {
  config: BenchConfig
  ring: RingPoint[]
}

const SCALE = 2.4 // px/mm
const VIEW = 360

export function BenchDiagram({ config, ring }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current!
    const ctx = el.getContext('2d')!
    const w = el.width, h = el.height
    ctx.clearRect(0, 0, w, h)
    // paper plane, tilted into the view
    const phi = config.plate.tilt * Math.PI / 180
    const cx = w / 2 + 4, cy = h / 2 + 12
    const halfW = PAPER_WIDTH / 2 * SCALE * Math.cos(phi)
    const halfH = PAPER_HEIGHT / 2 * SCALE
    ctx.save()
    ctx.translate(cx, cy)
    ctx.strokeStyle = '#d6d2c4'
    ctx.fillStyle = '#f6f4ea'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.rect(-halfW, -halfH, halfW * 2, halfH * 2)
    ctx.fill()
    ctx.stroke()
    // usable field circle
    ctx.strokeStyle = '#c9c4b2'
    ctx.setLineDash([3, 4])
    ctx.beginPath()
    ctx.ellipse(0, 0, FIELD_RADIUS * SCALE, FIELD_RADIUS * SCALE, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    // marker ring image, clipped to field
    ctx.lineWidth = 1.4
    for (const pt of ring) {
      const px = pt.u * SCALE * Math.cos(phi)
      const py = pt.v * SCALE
      ctx.fillStyle = pt.visible ? '#2e6b84' : '#c2a08b'
      ctx.beginPath()
      ctx.arc(px, py, 1.7, 0, Math.PI * 2)
      ctx.fill()
    }
    // hidden arc shown red
    ctx.restore()

    // scene sketch: near stone, far tile, hoop
    const origin = { x: 30, y: h - 40 }
    const depthScale = 0.42
    ctx.strokeStyle = '#9aa3a1'
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(origin.x, origin.y); ctx.lineTo(w - 14, origin.y); ctx.stroke()
    const drawBody = (X: number, Z: number, rx: number, rz: number, colour: string, name: string) => {
      const x = origin.x + X * depthScale
      const y = origin.y - 60 - (Z / 240) * 26
      ctx.fillStyle = colour
      ctx.beginPath()
      ctx.ellipse(x, y, rx, rz, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#44504f'
      ctx.font = '9px "IBM Plex Mono", monospace'
      ctx.fillText(name, x - 8, y - rz - 4)
    }
    drawBody(SCENE.objects[0].centre[0], SCENE.objects[0].centre[2], 9, 13, '#7f9b93', SCENE.objects[0].name)
    drawBody(SCENE.objects[1].centre[0], 620, 13, 10, '#93a6ad', SCENE.objects[1].name)
    // hoop
    ctx.strokeStyle = '#4b7382'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.ellipse(origin.x + 2, origin.y - 106, 22, 8, 0.2, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#4b7382'
    ctx.beginPath(); ctx.arc(origin.x + 22, origin.y - 104, 2, 0, Math.PI * 2); ctx.fill()
    // pinhole plate
    ctx.fillStyle = '#20333a'
    ctx.fillRect(origin.x - 1, origin.y - 40, 3, 28)
    ctx.fillStyle = '#fff'
    ctx.beginPath(); ctx.arc(origin.x + 0.5, origin.y - 31, 1.2, 0, Math.PI * 2); ctx.fill()

    ctx.fillStyle = '#5b6768'
    ctx.font = '9px "IBM Plex Mono", monospace'
    ctx.fillText('孔位', origin.x - 8, origin.y + 12)
    ctx.fillText('纸面 (侧视)', w - 74, origin.y + 12)
  }, [config, ring])

  return <canvas ref={canvas} width={VIEW} height={VIEW} className="bench-diagram" aria-label="孔板、纸位与运动示意" />
}

