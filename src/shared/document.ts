// The exposure recipe is the whole bench state needed to reproduce a print:
// the pinhole plate, the paper plane, the shutter window and the fill lamp.
export interface PlateConfig {
  aperture: number // mm
  distance: number // mm, pinhole to paper centre
  offsetX: number // mm, lateral pinhole offset across the plate
  offsetY: number
  tilt: number // degrees, plate swung about the vertical axis
}

export interface ShutterConfig {
  open: number // marker phase (degrees) at shutter-open
  span: number // marker travel (degrees) while the shutter is open
  fillDelay: number // s after opening when the fill lamp comes on
  fillDuration: number // s
  fillStrength: number // relative lamp output
}

export interface ExposureRecipe {
  plate: PlateConfig
  shutter: ShutterConfig
}

export interface ExposedSheet extends ExposureRecipe {
  width: number
  height: number
  exposure: Float32Array // accumulated dose per pixel on the paper
  trace: TraceRecord // where the marker actually travelled, and what blocked it
  labels: LabelRecord[]
  segments: SegmentRecord[]
  points: PointRecord[]
}

export interface PointRecord {
  u: number
  v: number
  visible: boolean
  clarity: number
  exposure: number
}

export interface SegmentRecord {
  visible: boolean
  angle: number
  from: number
  to: number
}

export interface LabelRecord {
  id: string
  text: string
  center: [number, number]
  width: number
  height: number
  clarity: number
  blue: number
  margin: number
  corner: string
  cropped: boolean
}

export interface TraceRecord {
  path: [number, number][]
  visible: [number, number][][]
}

export interface PrintRecord {
  id: string
  title: string
  date: string
  image: string
  recipe: ExposureRecipe
  labels: LabelRecord[]
  segments: SegmentRecord[]
  clearance: number
  paperKept: number
}
