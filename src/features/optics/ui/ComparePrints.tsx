import type { PrintRecord } from '../../../shared/document'

export function ComparePrints({ prints }: { prints: PrintRecord[] }) {
  if (!prints.length) return null
  return <div className="comparison" aria-label="纸样对比">
    {prints.map(print => {
      const near = print.labels.find(l => l.corner.includes('bottom'))
      const far = print.labels.find(l => l.corner.includes('top'))
      const visible = print.segments.filter(s => s.visible).length
      const gap = print.segments.find(s => !s.visible)
      return <figure key={print.id}>
        <img src={print.image} alt={`${print.title}蓝晒成品`} />
        <figcaption>
          <strong>{print.title}</strong>
          <span>孔 {print.recipe.plate.aperture.toFixed(2)} mm · 距 {print.recipe.plate.distance} mm · 窗 {Math.round(print.recipe.shutter.span)}°</span>
          {near && <span>近字 {near.clarity.toFixed(2)}× / {near.blue.toFixed(2)} D</span>}
          {far && <span>远字 {far.clarity.toFixed(2)}× / {far.blue.toFixed(2)} D</span>}
          <span>{visible} 段标线 · 间隔 {gap ? `${gap.angle.toFixed(0)}°` : '无'} · 纸面保留 {Math.round(print.paperKept * 100)}%</span>
        </figcaption>
      </figure>
    })}
  </div>
}
