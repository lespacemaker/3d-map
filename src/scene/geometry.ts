import polygonClipping from 'polygon-clipping'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { FRAME_D, FRAME_W, toWorld, type Pt } from '../data/building'

/** Forme 2D (plan XY) à partir de points du plan ; à poser à plat avec rotation.x = -PI/2. */
export function shapeFrom(pts: Pt[]) {
  const s = new THREE.Shape()
  pts.forEach((p, i) => {
    const [x, z] = toWorld(p)
    if (i) s.lineTo(x, -z)
    else s.moveTo(x, -z)
  })
  return s
}

/**
 * Contour moins des zones « vide » (trémies) : renvoie les morceaux restants, avec leurs trous.
 * Gère les vides qui débordent sur plusieurs locaux ou sur le bord du bâtiment.
 */
export function shapesMinus(pts: Pt[], voids: Pt[][]): THREE.Shape[] {
  if (!voids.length) return [shapeFrom(pts)]
  try {
    const ring = (r: Pt[]) => r.map(([x, y]) => [x, y] as [number, number])
    const res = polygonClipping.difference([ring(pts)], ...voids.map((v) => [ring(v)]))
    return res.map(([outer, ...holes]) => {
      const s = shapeFrom(outer.slice(0, -1) as Pt[])
      holes.forEach((h) => s.holes.push(shapeFrom(h.slice(0, -1) as Pt[])))
      return s
    })
  } catch {
    return [shapeFrom(pts)]
  }
}

/** Shape en coordonnées monde déjà converties (x, z). */
export function shapeWorld(pts: [number, number][]) {
  const s = new THREE.Shape()
  pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)))
  return s
}

/** Recalcule les UV d'une géométrie posée à plat pour qu'elle affiche le plan d'étage au bon endroit. */
export function planUV(g: THREE.BufferGeometry) {
  const p = g.attributes.position
  const uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const z = -p.getY(i)
    uv[i * 2] = x / FRAME_W + 0.49
    uv[i * 2 + 1] = 1 - (z / FRAME_D + 0.6475)
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return g
}

/** Murs fins le long d'un ou plusieurs contours, fusionnés en une seule géométrie. */
export function wallsGeometry(rings: Pt[][], height: number, thickness: number, closed = true) {
  const parts: THREE.BufferGeometry[] = []
  for (const ring of rings) {
    const n = closed ? ring.length : ring.length - 1
    for (let i = 0; i < n; i++) {
      if (!closed && ring.length < 2) break
      const [ax, az] = toWorld(ring[i])
      const [bx, bz] = toWorld(ring[(i + 1) % ring.length])
      const len = Math.hypot(bx - ax, bz - az)
      if (len < 0.05) continue
      const g = new THREE.BoxGeometry(len + thickness, height, thickness)
      g.rotateY(-Math.atan2(bz - az, bx - ax))
      g.translate((ax + bx) / 2, height / 2, (az + bz) / 2)
      parts.push(g)
    }
  }
  const merged = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  return merged
}

/** Points espacés régulièrement le long d'un contour (guirlandes). */
export function pointsAlong(ring: [number, number][], spacing: number, closed = true) {
  const out: [number, number][] = []
  const n = closed ? ring.length : ring.length - 1
  for (let i = 0; i < n; i++) {
    const [ax, az] = ring[i]
    const [bx, bz] = ring[(i + 1) % ring.length]
    const len = Math.hypot(bx - ax, bz - az)
    const k = Math.max(1, Math.floor(len / spacing))
    for (let j = 0; j < k; j++) out.push([ax + ((bx - ax) * j) / k, az + ((bz - az) * j) / k])
  }
  return out
}

export function polygonArea(pts: Pt[]) {
  let a = 0
  for (let i = 0; i < pts.length; i++) {
    const [x0, z0] = toWorld(pts[i])
    const [x1, z1] = toWorld(pts[(i + 1) % pts.length])
    a += x0 * z1 - x1 * z0
  }
  return Math.abs(a / 2)
}

/** Texture dessinée sur un canvas. */
export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!, w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
