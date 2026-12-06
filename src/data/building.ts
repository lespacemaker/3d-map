/**
 * Géométrie du bâtiment, relevée sur le jeu de plans d'architecte (directive 11, mai 2026).
 * Toutes les coordonnées sont normalisées (0..1) sur le cadrage commun des plans d'étage
 * (public/plans/*.webp) : x vers l'est, y vers le sud.
 */
export type Pt = [number, number]

/** Taille réelle du cadrage des plans, en mètres (1/8" = 1'-0", cadrage de 2952 × 2052 px). */
export const FRAME_W = 68.2
export const FRAME_D = 47.4
/** Centre du bâtiment dans le cadrage. */
const CX = 0.49
const CY = 0.6475

/** Coordonnées normalisées du plan → mètres dans la scène (x est, z sud). */
export const toWorld = ([x, y]: Pt): [number, number] => [(x - CX) * FRAME_W, (y - CY) * FRAME_D]

export interface FloorGeometry {
  /** Hauteur du plancher, en mètres */
  elevation: number
  /** Hauteur sous plafond utilisée pour les volumes */
  height: number
  /** Contours de plancher (plusieurs si l'étage est en morceaux, ex. mezzanine) */
  footprints: Pt[][]
  /** Version du relevé : à augmenter quand le contour par défaut change, pour remplacer un contour enregistré avant */
  contourVersion?: number
}

export const FLOOR_GEOMETRY: Record<string, FloorGeometry> = {
  rdc: {
    elevation: 0,
    height: 3.6,
    // un seul contour : partie ouest (aile en biais) et partie est réunies
    contourVersion: 2,
    footprints: [[[0.055, 0.44], [0.345, 0.293], [0.345, 0.39], [0.595, 0.39], [0.595, 0.315], [0.93, 0.315], [0.93, 0.905], [0.055, 0.905]]],
  },
  etage2b: {
    elevation: 3.6,
    height: 3.6,
    // un seul contour : partie ouest (aile en biais) et partie est réunies
    contourVersion: 2,
    footprints: [[[0.055, 0.44], [0.345, 0.293], [0.345, 0.39], [0.595, 0.39], [0.595, 0.315], [0.93, 0.315], [0.93, 0.905], [0.055, 0.905]]],
  },
  etage2c: {
    elevation: 7.2,
    height: 3.6,
    footprints: [[[0.055, 0.44], [0.345, 0.3], [0.345, 0.905], [0.055, 0.905]]],
  },
}

const r = (x0: number, y0: number, x1: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]

/** Contours des locaux, par étage et par numéro de local. */
export const ROOM_SHAPES: Record<string, Record<string, Pt[]>> = {
  rdc: {
    '110': [[0.05, 0.355], [0.3, 0.302], [0.3, 0.53], [0.32, 0.53], [0.32, 0.655], [0.255, 0.655], [0.255, 0.77], [0.05, 0.77]],
    '111': r(0.05, 0.77, 0.14, 0.905),
    '112': r(0.14, 0.77, 0.185, 0.905),
    '114': r(0.185, 0.77, 0.225, 0.86),
    '115': r(0.255, 0.655, 0.34, 0.735),
    '113': r(0.255, 0.735, 0.315, 0.86),
    '116': r(0.315, 0.735, 0.34, 0.775),
    '108': r(0.345, 0.39, 0.425, 0.525),
    '107': r(0.425, 0.39, 0.595, 0.525),
    '108a': r(0.345, 0.525, 0.375, 0.575),
    '105': [[0.375, 0.525], [0.595, 0.525], [0.595, 0.68], [0.505, 0.68], [0.505, 0.77], [0.45, 0.77], [0.45, 0.905], [0.345, 0.905], [0.345, 0.575], [0.375, 0.575]],
    '105b': r(0.505, 0.68, 0.595, 0.77),
    '105a': r(0.45, 0.77, 0.595, 0.905),
    '103': r(0.595, 0.39, 0.79, 0.78),
    '103b': r(0.595, 0.78, 0.79, 0.905),
    '104a': r(0.595, 0.315, 0.645, 0.39),
    '104': r(0.645, 0.315, 0.93, 0.39),
    '101d': [[0.79, 0.39], [0.93, 0.39], [0.93, 0.46], [0.855, 0.46], [0.855, 0.555], [0.79, 0.555]],
    '102': r(0.855, 0.46, 0.92, 0.555),
    '101c': r(0.79, 0.555, 0.92, 0.62),
    '101a': [[0.79, 0.62], [0.92, 0.62], [0.92, 0.84], [0.885, 0.84], [0.885, 0.75], [0.79, 0.75]],
    '101b': r(0.79, 0.75, 0.885, 0.875),
    '100': r(0.885, 0.84, 0.92, 0.875),
    '101e': r(0.79, 0.875, 0.835, 0.905),
  },
  etage2b: {
    '130': [[0.06, 0.445], [0.27, 0.398], [0.27, 0.905], [0.06, 0.905]],
    '131': r(0.27, 0.62, 0.32, 0.665),
    '132': r(0.27, 0.665, 0.32, 0.73),
    '214': r(0.345, 0.39, 0.38, 0.425),
    '215': r(0.38, 0.39, 0.405, 0.47),
    '216': r(0.38, 0.47, 0.405, 0.52),
    '217': [[0.405, 0.39], [0.43, 0.39], [0.43, 0.645], [0.345, 0.645], [0.345, 0.52], [0.405, 0.52]],
    '210C': r(0.43, 0.39, 0.48, 0.47),
    '210D': r(0.48, 0.39, 0.535, 0.47),
    '213': r(0.6, 0.39, 0.68, 0.53),
    '210': [[0.43, 0.47], [0.535, 0.47], [0.535, 0.39], [0.6, 0.39], [0.6, 0.53], [0.68, 0.53], [0.68, 0.645], [0.43, 0.645]],
    '212A': r(0.345, 0.655, 0.4, 0.765),
    '212B': r(0.345, 0.765, 0.4, 0.81),
    '211': r(0.345, 0.81, 0.4, 0.905),
    '212': r(0.4, 0.655, 0.535, 0.905),
    '210a': r(0.535, 0.655, 0.61, 0.905),
    '210b': r(0.61, 0.655, 0.68, 0.905),
    '201': r(0.68, 0.65, 0.73, 0.7),
    '201a': r(0.68, 0.7, 0.73, 0.775),
    '202': r(0.73, 0.65, 0.795, 0.74),
    '202a': r(0.73, 0.74, 0.795, 0.775),
    '203': r(0.795, 0.65, 0.835, 0.775),
    '200c': r(0.68, 0.775, 0.845, 0.905),
    '200a': r(0.81, 0.39, 0.93, 0.52),
    '200b': r(0.81, 0.52, 0.93, 0.645),
    '204': r(0.845, 0.77, 0.93, 0.855),
    '206': r(0.875, 0.855, 0.93, 0.905),
    '208': r(0.595, 0.315, 0.82, 0.39),
    '209': r(0.82, 0.315, 0.93, 0.39),
  },
  etage2c: {
    '254': [[0.055, 0.43], [0.13, 0.396], [0.13, 0.545], [0.055, 0.545]],
    '255': [[0.13, 0.396], [0.165, 0.381], [0.165, 0.545], [0.13, 0.545]],
    '250B': [[0.2, 0.365], [0.3, 0.32], [0.3, 0.445], [0.2, 0.445]],
    '250': [[0.165, 0.381], [0.2, 0.365], [0.2, 0.445], [0.3, 0.445], [0.3, 0.645], [0.25, 0.645], [0.25, 0.745], [0.165, 0.745]],
    '252': r(0.055, 0.695, 0.165, 0.905),
    '253': r(0.25, 0.645, 0.305, 0.745),
    '250A': r(0.305, 0.645, 0.345, 0.76),
    '251': r(0.165, 0.745, 0.305, 0.86),
    '256': r(0.3, 0.86, 0.345, 0.905),
  },
}

/** Zones sans numéro sur le plan : blocs d'espaces réservés (sans le détail de l'occupation). */
export const EXTRA_ROOMS: { floorId: string; id: string; label: string; shape: Pt[] }[] = [
  { floorId: 'etage2b', id: 'reserves-a', label: 'Espaces réservés', shape: r(0.68, 0.39, 0.81, 0.645) },
  { floorId: 'etage2b', id: 'reserves-a2', label: 'Espaces réservés', shape: r(0.845, 0.65, 0.93, 0.77) },
]

/** Centre de gravité d'un polygone (pour placer l'étiquette). */
export function centroid(pts: Pt[]): Pt {
  let a = 0, cx = 0, cy = 0
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[(i + 1) % pts.length]
    const f = x0 * y1 - x1 * y0
    a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f
  }
  if (Math.abs(a) < 1e-9) return pts[0]
  return [cx / (3 * a), cy / (3 * a)]
}

/** Identifiant du mur extérieur n° i d'un étage (contours modifiables dans l'éditeur). */
export const contourId = (floorId: string, i: number) => {
  const v = FLOOR_GEOMETRY[floorId]?.contourVersion
  return `contour-${floorId}${v ? `-v${v}` : ''}-${i}`
}

/** Ajoute les murs extérieurs par défaut (relevés ci-dessus) qui ne sont pas encore dans les données. */
export function withContours<T extends { walls: { id: string; floorId: string; points: Pt[]; contour?: boolean }[] }>(d: T): T {
  // les contours qui ne font plus partie du relevé (ex. ancien 2e morceau du rez, fusionné) sont ignorés
  const ids = new Set(Object.entries(FLOOR_GEOMETRY).flatMap(([f, g]) => g.footprints.map((_, i) => contourId(f, i))))
  const walls = d.walls.filter((w) => !w.contour || ids.has(w.id))
  if (walls.length !== d.walls.length) d = { ...d, walls }
  const have = new Set(d.walls.map((w) => w.id))
  const extra = Object.entries(FLOOR_GEOMETRY).flatMap(([floorId, g]) =>
    g.footprints.map((points, i) => ({ id: contourId(floorId, i), floorId, points, contour: true }))
      .filter((w) => !have.has(w.id)))
  return extra.length ? { ...d, walls: [...d.walls, ...extra] } : d
}

/** Contours de dalle d'un étage : murs extérieurs modifiés dans l'éditeur, sinon le relevé par défaut. */
export function footprintsOf(floorId: string, walls: { floorId: string; points: Pt[]; contour?: boolean }[]): Pt[][] {
  const mine = walls.filter((w) => w.contour && w.floorId === floorId && w.points.length >= 3).map((w) => w.points)
  return mine.length ? mine : FLOOR_GEOMETRY[floorId]?.footprints ?? []
}
