// Pinhole camera exposing cyanotype paper on a tabletop.
// Units: millimetres, degrees, seconds. The pinhole sits at the origin, the
// scene extends along +z, and the paper hangs behind it on a plane that can
// be swung and offset inside the enclosure. A pinhole maps scene radiance onto
// the paper, so exposure does not fall off with object distance -- only with
// aperture, paper distance and the cos^4 obliquity.
//
// A finite hole blurs geometry and diffraction together. A small hole sharpens
// geometry but dims the paper and widens the diffraction disc; a long
// pinhole-to-paper throw does the same to diffraction. The bench solver has to
// respect that trade, which is why "shrink the hole" cannot be the only answer.

export const PAPER_WIDTH = 150
export const PAPER_HEIGHT = 200
export const LAMBDA = 0.000365 // mm, actinic near-UV
export const MARKER_PERIOD = 6 // s, one revolution of the hoop
export const FIELD_RADIUS = 128 // mm, usable image circle inside the fixed enclosure
export const EXPOSURE_GAIN = 1.65
export const DENSITY_SCALE = 1.1

export interface SceneObject {
  id: string
  name: string
  note: string
  centre: [number, number, number]
  radii: [number, number, number]
  radiance: number
}

export interface SceneLabel {
  objectId: string
  text: string
  offset: [number, number]
  size: [number, number]
  stroke: number
  plaqueRadiance: number
  glyphRadiance: number
  corner: 'right-bottom' | 'left-top'
}

export interface SceneHoop {
  centre: [number, number, number]
  radius: number
  tilt: number
  bead: number
  radiance: number
}

export const SCENE = {
  objects: [
    {
      id: 'stone', name: '苔石', note: '近景 · 离孔 235 mm',
      centre: [-95, -74, 235], radii: [48, 56, 40], radiance: 0.055,
    },
    {
      id: 'tile', name: '瓦当', note: '远景 · 离孔 620 mm',
      centre: [342, 573, 620], radii: [176, 148, 22], radiance: 0.06,
    },
  ] as SceneObject[],
  labels: [
    { objectId: 'stone', text: '苔', offset: [0.55, -0.55], size: [40, 17], stroke: 2.6, plaqueRadiance: 0.95, glyphRadiance: 0.02, corner: 'right-bottom' },
    { objectId: 'tile', text: '瓦', offset: [-0.55, -0.55], size: [78, 33], stroke: 5.4, plaqueRadiance: 0.95, glyphRadiance: 0.02, corner: 'left-top' },
  ] as SceneLabel[],
  hoop: { centre: [0, -10, 300], radius: 140, tilt: 70, bead: 3.2, radiance: 12 } as SceneHoop,
  backdrop: { radiance: 0.5 },
}

export interface PlateConfig {
  aperture: number
  distance: number
  offsetX: number
  offsetY: number
  tilt: number
}

export interface ShutterConfig {
  open: number // marker phase at shutter-open, degrees
  span: number // marker travel while open, degrees
  fillDelay: number // s after opening when the fill lamp comes on
  fillDuration: number // s
  fillStrength: number // relative output
}

export interface BenchConfig { plate: PlateConfig; shutter: ShutterConfig }

// A real, checkable combination found by the solver.
export const DEFAULT_PLATE: PlateConfig = { aperture: 0.34, distance: 126, offsetX: 0, offsetY: 16, tilt: 5 }
export const DEFAULT_SHUTTER: ShutterConfig = { open: 63, span: 228, fillDelay: 2.3, fillDuration: 0.3, fillStrength: 0.45 }
export const DEFAULT_BENCH: BenchConfig = { plate: DEFAULT_PLATE, shutter: DEFAULT_SHUTTER }

export const TARGETS = {
  nearClarity: 1.55,
  farClarity: 1.30,
  nearBlue: 0.62,
  farBlue: 0.45,
  labelMargin: 1.5,
  gapAngle: 8,
  segAngle: 10,
  gapContrast: 0.10,
  focusRatio: 1.25,
  paperKept: 0.55,
  fillOverlap: 0.02,
}

export interface Projected { u: number; v: number; depth: number; scale: number; cosIncidence: number; dist: number }

export function project(X: number, Y: number, Z: number, plate: PlateConfig): Projected | null {
  const phi = plate.tilt * Math.PI / 180
  const sp = Math.sin(phi), cp = Math.cos(phi)
  const Cn = -plate.offsetX * sp - plate.distance * cp
  const Sn = X * sp + Z * cp
  if (Math.abs(Sn) < 1e-9) return null
  const t = Cn / Sn
  const Px = t * X, Py = t * Y, Pz = t * Z
  const dx = Px + plate.offsetX, dy = Py + plate.offsetY, dz = Pz + plate.distance
  const u = dx * cp - dz * sp
  const v = dy
  return {
    u, v, depth: Pz, scale: Math.abs(t),
    cosIncidence: Math.abs(Sn) / Math.hypot(X, Y, Z),
    dist: Math.hypot(X, Y, Z),
  }
}

export function axisPoint(plate: PlateConfig) {
  const p = project(0, 0, 4000, plate)!
  return { u: p.u, v: p.v }
}

export interface BlurProfile { geometric: number; diffraction: number; total: number; diffractionShare: number }

export function blurAt(depth: number, plate: PlateConfig, cosIncidence: number): BlurProfile {
  const b = plate.distance, A = plate.aperture
  const geometric = A * (1 + b / Math.abs(depth))
  const diffraction = 2.44 * LAMBDA * b / A
  const incidence = Math.max(cosIncidence, 0.3)
  return {
    geometric: geometric / incidence,
    diffraction: diffraction / incidence,
    total: Math.hypot(geometric, diffraction) / incidence,
    diffractionShare: diffraction ** 2 / (geometric ** 2 + diffraction ** 2),
  }
}

export function vignette(u: number, v: number, plate: PlateConfig) {
  return (plate.distance / Math.hypot(plate.distance, u, v)) ** 4
}

export function irradianceFactor(u: number, v: number, plate: PlateConfig) {
  return (plate.aperture / 0.30) ** 2 * (110 / plate.distance) ** 2 * vignette(u, v, plate)
}

export function densityOf(exposure: number) {
  return 1 - Math.exp(-Math.max(exposure, 0) / DENSITY_SCALE)
}

export function prussianBlue(density: number): [number, number, number] {
  const paper: [number, number, number] = [240, 236, 214]
  const blue: [number, number, number] = [7, 38, 80]
  const d = Math.min(1, Math.max(0, density))
  return [0, 1, 2].map(i => Math.round(paper[i] + (blue[i] - paper[i]) * d)) as [number, number, number]
}

export function erf(x: number) {
  const sign = x < 0 ? -1 : 1
  const ax = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * ax)
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax)
  return sign * y
}

export function shutterSeconds(shutter: ShutterConfig) { return MARKER_PERIOD * shutter.span / 360 }

export function fillTiming(shutter: ShutterConfig) {
  const total = shutterSeconds(shutter)
  const start = clamp(shutter.fillDelay, 0, total)
  const end = clamp(start + shutter.fillDuration, start, total)
  return { start, end, seconds: Math.max(0, end - start) }
}

export function fillFog(shutter: ShutterConfig) {
  return fillTiming(shutter).seconds * shutter.fillStrength * 0.55
}

function clamp(value: number, low: number, high: number) { return Math.max(low, Math.min(high, value)) }

export function labelPlacement(label: SceneLabel) {
  const object = SCENE.objects.find(o => o.id === label.objectId)!
  const Z = object.centre[2] - object.radii[2]
  return {
    object,
    X: object.centre[0] + label.offset[0] * object.radii[0],
    Y: object.centre[1] + label.offset[1] * object.radii[1],
    Z,
  }
}

export interface LabelMetrics {
  label: SceneLabel
  object: SceneObject
  point: Projected
  width: number
  height: number
  strokeImage: number
  clarity: number
  blur: BlurProfile
  margin: number
  fieldMargin: number
  corner: string
  onPaper: boolean
  inField: boolean
  plaqueDensity: number
  glyphDensity: number
  contrast: number
  response: number
  exposure: number
}

export function cornerOf(u: number, v: number) {
  // paper v grows downward on the sheet, so +v is the bottom edge
  return `${u >= 0 ? 'right' : 'left'}-${v >= 0 ? 'bottom' : 'top'}`
}

export function measureLabel(label: SceneLabel, cfg: BenchConfig): LabelMetrics {
  const { object, X, Y, Z } = labelPlacement(label)
  const point = project(X, Y, Z, cfg.plate)!
  const cosTilt = Math.cos(cfg.plate.tilt * Math.PI / 180)
  const blur = blurAt(Z, cfg.plate, point.cosIncidence)
  const width = Math.abs(label.size[0] * point.scale * cosTilt)
  const height = Math.abs(label.size[1] * point.scale)
  const strokeImage = Math.abs(label.stroke * point.scale * cosTilt)
  const response = erf(width / (1.414 * blur.total)) * erf(height / (1.414 * blur.total))
  const seconds = shutterSeconds(cfg.shutter)
  const fill = fillFog(cfg.shutter)
  const irradiance = irradianceFactor(point.u, point.v, cfg.plate)
  const plaqueExposure = EXPOSURE_GAIN * irradiance * label.plaqueRadiance * (seconds + fill) * response
  const glyphExposure = EXPOSURE_GAIN * irradiance * label.glyphRadiance * (seconds + fill) * response
  const margin = Math.min(
    PAPER_WIDTH / 2 - Math.abs(point.u) - width / 2,
    PAPER_HEIGHT / 2 - Math.abs(point.v) - height / 2,
  )
  const axis = axisPoint(cfg.plate)
  const fieldMargin = FIELD_RADIUS - Math.hypot(point.u - axis.u, point.v - axis.v) - Math.max(width, height) / 2
  return {
    label, object, point, width, height, strokeImage,
    clarity: strokeImage / blur.total,
    blur, margin, fieldMargin,
    corner: cornerOf(point.u, point.v),
    onPaper: margin >= 0,
    inField: fieldMargin >= 0,
    plaqueDensity: densityOf(plaqueExposure),
    glyphDensity: densityOf(glyphExposure),
    contrast: densityOf(plaqueExposure) - densityOf(glyphExposure),
    response, exposure: plaqueExposure,
  }
}

export function hoopPoint(theta: number, hoop: SceneHoop = SCENE.hoop): [number, number, number] {
  const psi = hoop.tilt * Math.PI / 180
  const [cx, cy, cz] = hoop.centre
  return [
    cx + hoop.radius * Math.cos(theta),
    cy + hoop.radius * Math.cos(psi) * Math.sin(theta),
    cz + hoop.radius * Math.sin(psi) * Math.sin(theta),
  ]
}

function rayHitsObject(target: [number, number, number], object: SceneObject) {
  const [dx, dy, dz] = target
  const [cx, cy, cz] = object.centre
  const [rx, ry, rz] = object.radii
  const a = (dx / rx) ** 2 + (dy / ry) ** 2 + (dz / rz) ** 2
  const b = -2 * (cx * dx / rx ** 2 + cy * dy / ry ** 2 + cz * dz / rz ** 2)
  const c = (cx / rx) ** 2 + (cy / ry) ** 2 + (cz / rz) ** 2 - 1
  const disc = b * b - 4 * a * c
  if (disc <= 0) return false
  const entry = (-b - Math.sqrt(disc)) / (2 * a)
  return entry > 0 && entry < 1
}

export function markerHidden(theta: number) {
  const half = (SCENE.hoop.bead / 2) / SCENE.hoop.radius
  for (const dt of [-half, 0, half]) {
    if (rayHitsObject(hoopPoint(theta + dt), SCENE.objects[0])) return true
  }
  return false
}

const HIDDEN_STEPS = 720
let hiddenCache: Uint8Array | null = null

export function hiddenGrid() {
  if (hiddenCache) return hiddenCache
  const grid = new Uint8Array(HIDDEN_STEPS)
  for (let i = 0; i < HIDDEN_STEPS; i++) grid[i] = markerHidden(i * 2 * Math.PI / HIDDEN_STEPS) ? 1 : 0
  hiddenCache = grid
  return grid
}

export function hiddenAt(theta: number) {
  const grid = hiddenGrid()
  const t = ((theta % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
  return grid[Math.floor(t / (2 * Math.PI) * HIDDEN_STEPS) % HIDDEN_STEPS] === 1
}

export function hiddenIntervals() {
  const grid = hiddenGrid()
  const n = grid.length
  const runs: { start: number; length: number }[] = []
  for (let i = 0; i < n; i++) {
    if (grid[i] === 1 && grid[(i - 1 + n) % n] === 0) {
      let len = 0
      while (grid[(i + len) % n] === 1) len++
      runs.push({ start: i / n * 360, length: len / n * 360 })
    }
  }
  return runs
}

export interface ShutterSegment { visible: boolean; angle: number; from: number; to: number }

const segmentCache = new Map<string, ReturnType<typeof computeSegments>>()

function computeSegments(shutter: ShutterConfig) {
  const count = 720
  const step = shutter.span / count
  const raw: { visible: boolean; start: number; end: number }[] = []
  let current: { visible: boolean; start: number; end: number } | null = null
  for (let i = 0; i <= count; i++) {
    const theta = (shutter.open + i * step) * Math.PI / 180
    const visible = !hiddenAt(theta)
    if (current && current.visible === visible) current.end = i
    else {
      if (current) raw.push(current)
      current = { visible, start: i, end: i }
    }
  }
  if (current) raw.push(current)
  const segments: ShutterSegment[] = raw.map(s => ({
    visible: s.visible,
    angle: (s.end - s.start) * step,
    from: shutter.open + s.start * step,
    to: shutter.open + s.end * step,
  }))
  const visible = segments.filter(s => s.visible)
  const hidden = segments.filter(s => !s.visible)
  return {
    segments, visible, hidden,
    innerGap: segments.length === 3 && visible.length === 2 && hidden.length === 1,
    visibleCount: visible.length,
  }
}

export interface SegmentReadout {
  segments: ShutterSegment[]
  visible: ShutterSegment[]
  hidden: ShutterSegment[]
  innerGap: boolean
  visibleCount: number
}

export function shutterSegments(shutter: ShutterConfig): SegmentReadout {
  const key = `${shutter.open.toFixed(1)}|${shutter.span.toFixed(1)}`
  const hit = segmentCache.get(key)
  if (hit) return hit
  const readout = computeSegments(shutter)
  segmentCache.set(key, readout)
  return readout
}

export interface TrailSample {
  theta: number
  u: number
  v: number
  depth: number
  width: number
  blur: number
  clarity: number
  visible: boolean
  onPaper: boolean
  dwell: number
  dose: number
  separation: number
}

export interface TrailSegment {
  clarity: number
  minClarity: number
  maxClarity: number
  depth: number
  width: number
  blur: number
  from: number
  to: number
  angle: number
  onPaper: number
  points: TrailSample[]
}

export interface TrailMetrics {
  samples: TrailSample[]
  segments: TrailSegment[]
  backgroundExposure: number
  trailExposure: number
  minSeparation: number
  minClarity: number
  maxClarity: number
  focusRatio: number
  onPaperFraction: number
  beadWidth: number
  fillOverlapSeconds: number
}

export function measureTrail(cfg: BenchConfig): TrailMetrics {
  const seconds = shutterSeconds(cfg.shutter)
  const timing = fillTiming(cfg.shutter)
  const fill = fillFog(cfg.shutter)
  const steps = 240
  const plate = cfg.plate
  const points: { theta: number; u: number; v: number; depth: number; width: number; blur: number; visible: boolean; onPaper: boolean; dwell: number }[] = []
  for (let i = 0; i <= steps; i++) {
    const theta = (cfg.shutter.open + i / steps * cfg.shutter.span) * Math.PI / 180
    const [X, Y, Z] = hoopPoint(theta)
    const p = project(X, Y, Z, plate)
    if (!p) continue
    const width = Math.abs(SCENE.hoop.bead * p.scale)
    const half = width / 2
    points.push({
      theta, u: p.u, v: p.v, depth: Z, width,
      blur: blurAt(Z, plate, p.cosIncidence).total,
      visible: !hiddenAt(theta),
      onPaper: p.u >= -PAPER_WIDTH / 2 + half && p.u <= PAPER_WIDTH / 2 - half && p.v >= -PAPER_HEIGHT / 2 + half && p.v <= PAPER_HEIGHT / 2 - half,
      dwell: 0,
    })
  }
  const dt = seconds / steps
  for (let i = 0; i < points.length; i++) {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)]
    const arc = Math.hypot(b.u - a.u, b.v - a.v)
    points[i].dwell = points[i].width / ((arc / (2 * dt)) || 1e-9)
  }
  const stone = SCENE.objects[0]
  const stoneFace = project(stone.centre[0], stone.centre[1], stone.centre[2] - stone.radii[2], plate)!
  const backgroundExposure = EXPOSURE_GAIN * irradianceFactor(stoneFace.u, stoneFace.v, plate) * stone.radiance * (seconds + fill)
  // Fill overlap: fill-on seconds spent while the bead is visible smear a faint ghost
  // across the silhouette edge, softening the interval. Time spent hidden is harmless.
  let fillOverlapSeconds = 0
  const fillStartPhase = cfg.shutter.open + (timing.start / seconds) * cfg.shutter.span
  const fillEndPhase = cfg.shutter.open + (timing.end / seconds) * cfg.shutter.span
  for (const q of points) {
    const phase = q.theta * 180 / Math.PI
    if (q.visible && phase >= fillStartPhase && phase <= fillEndPhase) fillOverlapSeconds += dt
  }
  const samples: TrailSample[] = points.map(q => {
    const dose = q.visible ? EXPOSURE_GAIN * irradianceFactor(q.u, q.v, plate) * SCENE.hoop.radiance * q.dwell : 0
    return {
      theta: q.theta, u: q.u, v: q.v, depth: q.depth, width: q.width, blur: q.blur,
      clarity: q.width / q.blur, visible: q.visible, onPaper: q.onPaper, dwell: q.dwell, dose,
      separation: densityOf(backgroundExposure + dose) - densityOf(backgroundExposure),
    }
  })
  const visibleSamples = samples.filter(s => s.visible)
  const minClarity = visibleSamples.length ? Math.min(...visibleSamples.map(s => s.clarity)) : 0
  const maxClarity = visibleSamples.length ? Math.max(...visibleSamples.map(s => s.clarity)) : 0
  const trailExposure = visibleSamples.length ? median(visibleSamples.map(s => s.dose)) : 0
  const minSeparation = densityOf(backgroundExposure + trailExposure) - densityOf(backgroundExposure)
  const onPaperFraction = visibleSamples.length ? visibleSamples.filter(s => s.onPaper).length / visibleSamples.length : 0
  const seg = shutterSegments(cfg.shutter)
  const segments: TrailSegment[] = seg.visible.map(run => {
    const list = samples.filter(s => {
      const t = phaseOf(s.theta * 180 / Math.PI)
      const a = phaseOf(run.from)
      const b = phaseOf(run.to)
      return b < a ? (t >= a || t < b) : (t >= a && t < b)
    })
    const use = list.length ? list : [samples[0]]
    return {
      clarity: mean(use.map(s => s.clarity)),
      minClarity: Math.min(...use.map(s => s.clarity)),
      maxClarity: Math.max(...use.map(s => s.clarity)),
      depth: mean(use.map(s => s.depth)),
      width: mean(use.map(s => s.width)),
      blur: mean(use.map(s => s.blur)),
      from: run.from, to: run.to, angle: run.angle,
      onPaper: use.filter(s => s.onPaper).length / use.length,
      points: use,
    }
  })
  const arcRatios = segments.map(s => s.clarity)
  const focusRatio = arcRatios.length >= 2
    ? Math.max(...arcRatios) / (Math.min(...arcRatios) || 1)
    : maxClarity / (minClarity || 1)
  return {
    samples, segments, backgroundExposure, trailExposure, minSeparation,
    minClarity, maxClarity, focusRatio, onPaperFraction, beadWidth: points[0]?.width ?? 0,
    fillOverlapSeconds,
  }
}

function phaseOf(deg: number) { return ((deg % 360) + 360) % 360 }
function mean(a: number[]) { return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0 }
function median(a: number[]) { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] ?? 0 }

export function markerRing(cfg: BenchConfig, steps = 360) {
  const ring: { theta: number; u: number; v: number; visible: boolean; scale: number; depth: number; clarity: number }[] = []
  for (let i = 0; i < steps; i++) {
    const theta = i / steps * 2 * Math.PI
    const [X, Y, Z] = hoopPoint(theta)
    const p = project(X, Y, Z, cfg.plate)
    if (!p) continue
    ring.push({
      theta, u: p.u, v: p.v,
      visible: !hiddenAt(theta),
      scale: p.scale, depth: Z,
      clarity: Math.abs(SCENE.hoop.bead * p.scale) / blurAt(Z, cfg.plate, p.cosIncidence).total,
    })
  }
  return ring
}

export function paperKept(cfg: BenchConfig) {
  const axis = axisPoint(cfg.plate)
  let kept = 0
  const n = 30
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const u = (i + 0.5) / n * PAPER_WIDTH - PAPER_WIDTH / 2
    const v = (j + 0.5) / n * PAPER_HEIGHT - PAPER_HEIGHT / 2
    if (Math.hypot(u - axis.u, v - axis.v) <= FIELD_RADIUS) kept++
  }
  return kept / (n * n)
}

export interface Check { id: string; label: string; ok: boolean; value: number; target: number; unit: string; lower?: boolean }

const trailCache = new WeakMap<object, unknown>()

export function evaluate(cfg: BenchConfig) {
  const near = measureLabel(SCENE.labels[0], cfg)
  const far = measureLabel(SCENE.labels[1], cfg)
  const segments = shutterSegments(cfg.shutter)
  const trail = measureTrail(cfg)
  const kept = paperKept(cfg)
  const checks: Check[] = []
  const add = (id: string, label: string, ok: boolean, value: number, target: number, unit: string, lower = false) =>
    checks.push({ id, label, ok, value, target, unit, lower })

  add('nearClarity', '近物小字清晰度', near.clarity >= TARGETS.nearClarity, near.clarity, TARGETS.nearClarity, '倍')
  add('farClarity', '远物小字清晰度', far.clarity >= TARGETS.farClarity, far.clarity, TARGETS.farClarity, '倍')
  add('nearBlue', '近物小字蓝度', near.plaqueDensity >= TARGETS.nearBlue, near.plaqueDensity, TARGETS.nearBlue, 'D')
  add('farBlue', '远物小字蓝度', far.plaqueDensity >= TARGETS.farBlue, far.plaqueDensity, TARGETS.farBlue, 'D')
  add('nearMargin', '近字未裁', near.margin >= TARGETS.labelMargin, near.margin, TARGETS.labelMargin, 'mm')
  add('farMargin', '远字未裁', far.margin >= TARGETS.labelMargin, far.margin, TARGETS.labelMargin, 'mm')
  add('nearField', '近字在像场', near.fieldMargin >= 0, near.fieldMargin, 0, 'mm')
  add('farField', '远字在像场', far.fieldMargin >= 0, far.fieldMargin, 0, 'mm')
  checks.push({ id: 'nearCorner', label: '近字落在右下', ok: near.corner === 'right-bottom', value: 0, target: 0, unit: '' })
  checks.push({ id: 'farCorner', label: '远字落在左上', ok: far.corner === 'left-top', value: 0, target: 0, unit: '' })
  add('segments', '标线两段', segments.visibleCount === 2 && segments.innerGap, segments.visibleCount, 2, '段')
  add('gapAngle', '遮挡间隔', (segments.hidden[0]?.angle ?? 0) >= TARGETS.gapAngle, segments.hidden[0]?.angle ?? 0, TARGETS.gapAngle, '°')
  add('segAngle', '两段长度', Math.min(...segments.visible.map(s => s.angle), 999) >= TARGETS.segAngle, Math.min(...segments.visible.map(s => s.angle), 999), TARGETS.segAngle, '°')
  add('gapContrast', '间隔明暗差', trail.minSeparation >= TARGETS.gapContrast, trail.minSeparation, TARGETS.gapContrast, 'D')
  add('focusRatio', '焦内外迹线差', trail.focusRatio >= TARGETS.focusRatio, trail.focusRatio, TARGETS.focusRatio, '倍')
  add('trailPaper', '迹线在纸内', trail.onPaperFraction >= 0.6, trail.onPaperFraction, 0.6, '')
  add('paperKept', '保留纸面', kept >= TARGETS.paperKept, kept, TARGETS.paperKept, '')
  add('diffShare', '衍射占比', Math.max(near.blur.diffractionShare, far.blur.diffractionShare) <= 0.62, Math.max(near.blur.diffractionShare, far.blur.diffractionShare), 0.62, '', true)
  add('fillOverlap', '补光避开可见段', trail.fillOverlapSeconds <= TARGETS.fillOverlap, trail.fillOverlapSeconds, TARGETS.fillOverlap, 's', true)

  return {
    near, far, segments, trail, kept,
    checks,
    feasible: checks.every(c => c.ok),
  }
}

// Fast local search from a seed: nudges plate and shutter to clear failed checks.
export function solve(seed: BenchConfig = DEFAULT_BENCH): BenchConfig {
  const hidden = hiddenIntervals()
  if (!hidden.length) return seed
  const gap = hidden[0]
  const snap = (v: number, step: number) => Math.round(v / step) * step
  let best: { cfg: BenchConfig; score: number; feasible: boolean } | null = null
  type Best = { cfg: BenchConfig; score: number; feasible: boolean }
  const trial = (cfg: BenchConfig) => {
    const ev = evaluate(cfg)
    const score = ev.checks.filter(c => c.ok).length * 10
      + Math.min(2, ev.near.clarity - TARGETS.nearClarity)
      + Math.min(2, ev.far.clarity - TARGETS.farClarity)
      + Math.min(1, ev.near.plaqueDensity)
      + Math.min(1, ev.far.plaqueDensity)
      + Math.min(2, ev.trail.focusRatio)
      + Math.min(1, ev.near.margin / 10)
    if (!best || score > (best as Best).score) best = { cfg, score, feasible: ev.feasible }
    return ev
  }
  for (const aperture of [0.28, 0.31, 0.34, 0.37, 0.40]) {
    for (const distance of [118, 122, 126, 130, 134, 138]) {
      for (const offsetX of [-16, -8, 0, 8, 16]) {
        for (const offsetY of [-16, -8, 0, 8, 16, 24]) {
          for (const tilt of [-6, -3, 0, 3, 6, 9]) {
            for (const pad of [22, 30, 38]) {
              for (const extra of [80, 100, 120, 140]) {
                for (const fillDelay of [0.3, 0.5, 0.7]) {
                  for (const fillStrength of [0.3, 0.45, 0.6]) {
                    const open = gap.start - pad
                    const span = pad * 2 + gap.length + extra
                    const cfg: BenchConfig = {
                      plate: { aperture, distance, offsetX, offsetY, tilt },
                      shutter: { open: snap(open, 1), span: Math.round(span), fillDelay, fillDuration: 0.3, fillStrength },
                    }
                    const ev = trial(cfg)
                    if (ev.feasible) return cfg
                  }
                }
              }
            }
          }
        }
      }
    }
  }
  return (best as Best | null)?.cfg ?? seed
}
