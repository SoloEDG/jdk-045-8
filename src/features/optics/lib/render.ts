import type { ExposedSheet, ExposureRecipe, LabelRecord, SegmentRecord, TraceRecord, PointRecord } from '../../../shared/document'
import {
  PAPER_WIDTH, PAPER_HEIGHT, SCENE, EXPOSURE_GAIN,
  project, blurAt, irradianceFactor, densityOf, shutterSeconds, fillFog,
  measureLabel, measureTrail, shutterSegments, markerRing, paperKept,
} from '../model/physics'

export const SHEET_SCALE = 3 // px per mm on the exposed sheet canvas

export function hoistLabels(recipe: ExposureRecipe): LabelRecord[] {
  return SCENE.labels.map(label => {
    const m = measureLabel(label, { plate: recipe.plate, shutter: recipe.shutter })
    return {
      id: label.objectId,
      text: label.text,
      center: [m.point.u, m.point.v] as [number, number],
      width: m.width,
      height: m.height,
      clarity: m.clarity,
      blue: m.plaqueDensity,
      margin: m.margin,
      corner: m.corner,
      cropped: !m.onPaper || !m.inField,
    }
  })
}

export function hoistSegments(recipe: ExposureRecipe): SegmentRecord[] {
  const seg = shutterSegments(recipe.shutter)
  return seg.segments.map(s => ({ visible: s.visible, angle: s.angle, from: s.from, to: s.to }))
}

export function hoistTrace(recipe: ExposureRecipe): TraceRecord {
  const ring = markerRing({ plate: recipe.plate, shutter: recipe.shutter }, 480)
  const path = ring.map(r => [r.u, r.v] as [number, number])
  const visible: [number, number][][] = []
  let current: [number, number][] = []
  for (const r of ring) {
    if (r.visible) current.push([r.u, r.v])
    else if (current.length) { visible.push(current); current = [] }
  }
  if (current.length) visible.push(current)
  if (visible.length > 1) {
    const first = visible[0], last = visible[visible.length - 1]
    if (Math.hypot(first[0][0] - last[last.length - 1][0], first[0][1] - last[last.length - 1][1]) < 2) {
      visible[0] = [...last, ...first]
      visible.pop()
    }
  }
  return { path, visible }
}

export function hoistPoints(recipe: ExposureRecipe): PointRecord[] {
  const trail = measureTrail({ plate: recipe.plate, shutter: recipe.shutter })
  return trail.samples.map(s => ({
    u: s.u, v: s.v, visible: s.visible, clarity: s.clarity,
    exposure: densityOf(trail.backgroundExposure + s.dose),
  }))
}

// Build a per-pixel dose map for the paper: the two still-lifes, their plaques
// and glyphs, and the bead streak, each stamped with the local pinhole PSF.
export function expose(recipe: ExposureRecipe): ExposedSheet {
  const width = PAPER_WIDTH * SHEET_SCALE
  const height = PAPER_HEIGHT * SHEET_SCALE
  const exposure = new Float32Array(width * height)
  const plate = recipe.plate
  const shutter = recipe.shutter
  const seconds = shutterSeconds(shutter)
  const fill = fillFog(shutter)

  // unexposed paper carries a faint veiling dose across the whole sheet
  const veil = 0.015 * (seconds + fill)
  exposure.fill(veil)

  const stamp = (u: number, v: number, sigma: number, peak: number, mask: (du: number, dv: number) => number = () => 1) => {
    const px = (u + PAPER_WIDTH / 2) * SHEET_SCALE
    const py = (v + PAPER_HEIGHT / 2) * SHEET_SCALE
    const rad = Math.max(1, sigma * SHEET_SCALE * 3)
    const x0 = Math.max(0, Math.floor(px - rad)), x1 = Math.min(width - 1, Math.ceil(px + rad))
    const y0 = Math.max(0, Math.floor(py - rad)), y1 = Math.min(height - 1, Math.ceil(py + rad))
    const norm = 1 / (sigma * sigma * 2)
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const du = (x + 0.5 - px) / SHEET_SCALE
      const dv = (y + 0.5 - py) / SHEET_SCALE
      const weight = mask(du, dv)
      if (weight <= 0) continue
      const g = Math.exp(-(du * du + dv * dv) * norm)
      exposure[y * width + x] += peak * g * weight
    }
  }

  // object silhouettes: soft bodies carrying the object's own reflectance
  for (const object of SCENE.objects) {
    const centre = project(object.centre[0], object.centre[1], object.centre[2], plate)!
    const rx = Math.max(1, object.radii[0] * centre.scale)
    const ry = Math.max(1, object.radii[1] * centre.scale)
    const body = EXPOSURE_GAIN * irradianceFactor(centre.u, centre.v, plate) * object.radiance * (seconds + fill)
    stamp(centre.u, centre.v, Math.max(1, blurAt(object.centre[2], plate, centre.cosIncidence).total), body, (du, dv) => {
      const r = (du / rx) ** 2 + (dv / ry) ** 2
      return r <= 1 ? 1 - r * 0.35 : 0
    })
  }

  // face plaques: bright card with a dark glyph, both softened by the pinhole
  for (const label of SCENE.labels) {
    const m = measureLabel(label, { plate, shutter })
    const sigma = Math.max(0.45, m.blur.total)
    const glyphRatio = label.glyphRadiance / label.plaqueRadiance
    const gw = m.width * 0.50, gh = m.height * 0.40
    stamp(m.point.u, m.point.v, sigma, m.exposure, (du, dv) =>
      Math.abs(du) <= m.width / 2 && Math.abs(dv) <= m.height / 2 ? 1 : 0)
    stamp(m.point.u, m.point.v, sigma, m.exposure * glyphRatio * 0.35, (du, dv) => {
      if (Math.abs(du) > m.width / 2 || Math.abs(dv) > m.height / 2) return 0
      const horizontal = Math.abs(dv) <= gh * 0.18 && Math.abs(du) <= gw * 0.5
      const vertical = Math.abs(du) <= gw * 0.14 && Math.abs(dv) <= gh * 0.5
      return horizontal || vertical ? 1 : 0
    })
  }

  // bead streak
  const trail = measureTrail({ plate, shutter })
  for (const s of trail.samples) {
    if (!s.visible || !s.onPaper) continue
    const peak = EXPOSURE_GAIN * irradianceFactor(s.u, s.v, plate) * SCENE.hoop.radiance * s.dwell
    stamp(s.u, s.v, Math.max(0.5, s.blur * 0.85), peak)
  }

  // ghost bridge from fill light landing while the bead was visible at the
  // silhouette mouth: a faint, blurrier smear that eats into the clear interval
  if (trail.fillOverlapSeconds > 0.01) {
    const ghost = trail.fillOverlapSeconds / seconds
    for (const sample of trail.samples) {
      if (sample.visible) continue
      const nearEdge = trail.samples.find(s => s.visible && Math.hypot(s.u - sample.u, s.v - sample.v) < 4)
      if (!nearEdge) continue
      const peak = EXPOSURE_GAIN * irradianceFactor(nearEdge.u, nearEdge.v, plate) * SCENE.hoop.radiance * nearEdge.dwell * ghost * 0.4
      stamp(sample.u, sample.v, Math.max(1.4, sample.blur * 2), peak)
    }
  }

  return {
    plate, shutter, width, height,
    exposure,
    trace: hoistTrace(recipe),
    labels: hoistLabels(recipe),
    segments: hoistSegments(recipe),
    points: hoistPoints(recipe),
  }
}

export function totalSeconds(recipe: ExposureRecipe) {
  return shutterSeconds(recipe.shutter)
}

export function benchReport(recipe: ExposureRecipe) {
  return {
    near: measureLabel(SCENE.labels[0], { plate: recipe.plate, shutter: recipe.shutter }),
    far: measureLabel(SCENE.labels[1], { plate: recipe.plate, shutter: recipe.shutter }),
    segments: shutterSegments(recipe.shutter),
    trail: measureTrail({ plate: recipe.plate, shutter: recipe.shutter }),
    kept: paperKept({ plate: recipe.plate, shutter: recipe.shutter }),
  }
}
