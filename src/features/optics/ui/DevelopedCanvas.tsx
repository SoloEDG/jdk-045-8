import { useEffect, useRef } from 'react'
import { paintSheet } from '../lib/develop'
import type { ExposedSheet } from '../../../shared/document'

export function DevelopedCanvas({ sheet, progress }: { sheet: ExposedSheet; progress: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (ref.current) paintSheet(sheet, ref.current, progress, false)
  }, [sheet, progress])
  return <canvas
    ref={ref}
    className="paper-art"
    aria-label={progress >= 1 ? '蓝晒成品纸负片' : '冲洗中的纸样'}
  />
}
