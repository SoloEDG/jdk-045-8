import type { ExposureRecipe, LabelRecord, PrintRecord, SegmentRecord } from '../../../shared/document'
import { measureLabel, measureTrail, shutterSegments, paperKept, SCENE } from '../../optics/model/physics'

const key = 'pinhole-cyanotype-prints'
export const printLimit = 12

function finite(...values: (number | undefined)[]) { return values.every(v => typeof v === 'number' && Number.isFinite(v)) }

function validRecipe(recipe: any): recipe is ExposureRecipe {
  const plate = recipe?.plate, shutter = recipe?.shutter
  return !!plate && !!shutter &&
    finite(plate.aperture, plate.distance, plate.offsetX, plate.offsetY, plate.tilt) &&
    finite(shutter.open, shutter.span, shutter.fillDelay, shutter.fillDuration, shutter.fillStrength) &&
    plate.aperture > 0 && plate.distance > 0
}

function validLabels(labels: unknown): labels is LabelRecord[] {
  return Array.isArray(labels) && labels.every(l => l && typeof l.id === 'string' && typeof l.text === 'string' &&
    Array.isArray(l.center) && l.center.length === 2 && finite(...l.center))
}

function validSegments(segments: unknown): segments is SegmentRecord[] {
  return Array.isArray(segments) && segments.every(s => s && typeof s.visible === 'boolean' && finite(s.angle, s.from, s.to))
}

function validRecord(record: any): record is PrintRecord {
  return record && typeof record.id === 'string' && typeof record.title === 'string' &&
    typeof record.date === 'string' && typeof record.image === 'string' &&
    record.image.startsWith('data:image/png;base64,') &&
    validRecipe(record.recipe) && validLabels(record.labels) && validSegments(record.segments) &&
    finite(record.clearance, record.paperKept)
}

export function loadPrints(): PrintRecord[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(saved) ? saved.filter(validRecord).slice(0, printLimit) : []
  } catch { return [] }
}

export function writePrints(records: PrintRecord[]) {
  localStorage.setItem(key, JSON.stringify(records))
}

export function recipeReport(recipe: ExposureRecipe) {
  const near = measureLabel(SCENE.labels[0], { plate: recipe.plate, shutter: recipe.shutter })
  const far = measureLabel(SCENE.labels[1], { plate: recipe.plate, shutter: recipe.shutter })
  const segments = shutterSegments(recipe.shutter)
  const trail = measureTrail({ plate: recipe.plate, shutter: recipe.shutter })
  const kept = paperKept({ plate: recipe.plate, shutter: recipe.shutter })
  return { near, far, segments, trail, kept }
}

export function recordsFromReport(report: ReturnType<typeof recipeReport>): { labels: LabelRecord[]; segments: SegmentRecord[]; clearance: number; paperKept: number } {
  return {
    labels: [report.near, report.far].map(m => ({
      id: m.label.objectId, text: m.label.text,
      center: [m.point.u, m.point.v],
      width: m.width, height: m.height, clarity: m.clarity, blue: m.plaqueDensity,
      margin: m.margin, corner: m.corner, cropped: !m.onPaper || !m.inField,
    })) as LabelRecord[],
    segments: report.segments.segments.map(s => ({ visible: s.visible, angle: s.angle, from: s.from, to: s.to })),
    clearance: Math.min(report.near.margin, report.far.margin),
    paperKept: report.kept,
  }
}
