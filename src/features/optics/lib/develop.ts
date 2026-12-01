import type { ExposedSheet } from '../../../shared/document'
import { densityOf, prussianBlue, FIELD_RADIUS } from '../model/physics'

// Render the sheet as a developed cyanotype. `progress` 0..1 sweeps oxidation
// in from the top edge so the rinse reads as a real wash.
export function paintSheet(sheet: ExposedSheet, canvas: HTMLCanvasElement, progress: number, showField = false) {
  const ctx = canvas.getContext('2d')!
  const { width, height, exposure } = sheet
  canvas.width = width
  canvas.height = height
  const image = ctx.createImageData(width, height)
  const ppm = width / 150
  const axisU = sheet.width / 2, axisV = sheet.height / 2
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x
      const d = densityOf(exposure[i])
      // wash: oxidise from the top down
      const spread = Math.min(1, Math.max(0, progress * 1.5 - (y / height) * 0.55))
      const grain = ((Math.imul(i + 733, 1597334677) >>> 24) % 7 - 3) * 0.35
      const wetMix = 0.18 * (1 - spread)
      let colour = prussianBlue(d + grain * 0.012)
      const wet: [number, number, number] = [116, 116, 74]
      colour = colour.map((c, k) => Math.round(c + (wet[k] - c) * wetMix)) as [number, number, number]
      // field edge: the enclosure only passes the image circle
      const du = (x / ppm - 75) - (axisU / ppm - 75)
      const dv = (y / ppm - 100) - (axisV / ppm - 100)
      const onField = Math.hypot(du, dv) <= FIELD_RADIUS
      if (!onField && showField) {
        colour = [204, 199, 182]
      }
      image.data[i * 4] = colour[0]
      image.data[i * 4 + 1] = colour[1]
      image.data[i * 4 + 2] = colour[2]
      image.data[i * 4 + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
}

export function sheetImage(sheet: ExposedSheet) {
  const canvas = document.createElement('canvas')
  paintSheet(sheet, canvas, 1, false)
  return canvas.toDataURL('image/png')
}
