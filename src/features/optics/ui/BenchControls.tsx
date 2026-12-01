import type { PlateConfig, ShutterConfig, BenchConfig } from '../model/physics'
import { MARKER_PERIOD } from '../model/physics'

interface Props {
  config: BenchConfig
  locked: boolean
  patchPlate: (patch: Partial<PlateConfig>) => void
  patchShutter: (patch: Partial<ShutterConfig>) => void
}

const ROWS = [
  { key: 'aperture', label: '孔口径', min: 0.15, max: 0.55, step: 0.01, unit: 'mm', fmt: (v: number) => v.toFixed(2) },
  { key: 'distance', label: '孔–纸距', min: 90, max: 170, step: 2, unit: 'mm', fmt: (v: number) => Math.round(v).toString() },
  { key: 'offsetX', label: '偏心 X', min: -50, max: 50, step: 2, unit: 'mm', fmt: (v: number) => Math.round(v).toString() },
  { key: 'offsetY', label: '偏心 Y', min: -50, max: 50, step: 2, unit: 'mm', fmt: (v: number) => Math.round(v).toString() },
  { key: 'tilt', label: '斜放角', min: -20, max: 20, step: 1, unit: '°', fmt: (v: number) => Math.round(v).toString() },
] as const

export function PlateControls({ config, locked, patchPlate }: Pick<Props, 'config' | 'locked' | 'patchPlate'>) {
  return <fieldset className="control-group" disabled={locked}>
    <legend>孔板 · 纸位</legend>
    {ROWS.map(row => {
      const value = config.plate[row.key]
      return <label className="range-row" key={row.key}>
        <span>{row.label}</span>
        <output>{row.fmt(value)}{row.unit}</output>
        <input type="range" aria-label={row.label} min={row.min} max={row.max} step={row.step} value={value}
          onChange={event => patchPlate({ [row.key]: Number(event.target.value) })} />
      </label>
    })}
  </fieldset>
}

export function ShutterControls({ config, locked, patchShutter }: Pick<Props, 'config' | 'locked' | 'patchShutter'>) {
  const seconds = MARKER_PERIOD * config.shutter.span / 360
  return <fieldset className="control-group" disabled={locked}>
    <legend>快门窗 · 补光</legend>
    <label className="range-row">
      <span>开启相位</span><output>{Math.round(config.shutter.open)}°</output>
      <input type="range" aria-label="开启相位" min={0} max={359} step={1} value={config.shutter.open}
        onChange={event => patchShutter({ open: Number(event.target.value) })} />
    </label>
    <label className="range-row">
      <span>开启跨度</span><output>{Math.round(config.shutter.span)}° / {seconds.toFixed(1)} s</output>
      <input type="range" aria-label="开启跨度" min={20} max={330} step={2} value={config.shutter.span}
        onChange={event => patchShutter({ span: Number(event.target.value) })} />
    </label>
    <label className="range-row">
      <span>补光延时</span><output>{config.shutter.fillDelay.toFixed(2)} s</output>
      <input type="range" aria-label="补光延时" min={0} max={4} step={0.05} value={config.shutter.fillDelay}
        onChange={event => patchShutter({ fillDelay: Number(event.target.value) })} />
    </label>
    <label className="range-row">
      <span>补光时长</span><output>{config.shutter.fillDuration.toFixed(2)} s</output>
      <input type="range" aria-label="补光时长" min={0} max={3} step={0.05} value={config.shutter.fillDuration}
        onChange={event => patchShutter({ fillDuration: Number(event.target.value) })} />
    </label>
    <label className="range-row">
      <span>补光强度</span><output>{Math.round(config.shutter.fillStrength * 100)}%</output>
      <input type="range" aria-label="补光强度" min={0} max={1.5} step={0.01} value={config.shutter.fillStrength}
        onChange={event => patchShutter({ fillStrength: Number(event.target.value) })} />
    </label>
  </fieldset>
}
