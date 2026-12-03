import type { ZoneCategory } from './types'

export const CATEGORY: Record<ZoneCategory, { label: string; color: string }> = {
  atelier: { label: 'Ateliers', color: '#c8102e' },
  commun: { label: 'Espaces communs', color: '#1f7a4d' },
  bureau: { label: 'Bureaux', color: '#d4a017' },
  service: { label: 'Services', color: '#7d8597' },
}

/** Taille du plan dans la scène 3D (largeur en unités) et écart entre étages en vue « Tous ». */
export const PLAN_WIDTH = 30
export const FLOOR_GAP = 9
