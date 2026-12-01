export interface RingPoint {
  theta: number
  u: number
  v: number
  visible: boolean
  scale: number
  depth: number
  clarity: number
}

export interface LabelReadout {
  id: string
  name: string
  text: string
  center: [number, number]
  width: number
  height: number
  clarity: number
  blue: number
  margin: number
  corner: string
  blur: number
  cropped: boolean
}
