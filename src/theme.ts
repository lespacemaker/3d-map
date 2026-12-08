import type { ZoneCategory } from './types'

export const CATEGORY: Record<ZoneCategory, { label: string; color: string }> = {
  atelier: { label: 'Ateliers généraux', color: '#c8102e' },
  prive: { label: 'Ateliers privés', color: '#6b3fa0' },
  commun: { label: 'Espaces communs', color: '#1f7a4d' },
  bureau: { label: 'Bureaux', color: '#d4a017' },
  corridor: { label: 'Corridors', color: '#8fa3b8' },
  escalier: { label: 'Escaliers', color: '#4a5a6b' },
  sortie: { label: 'Sorties de secours', color: '#12a150' },
  secours: { label: 'Premiers soins', color: '#00945e' },
  toilettes: { label: 'Toilettes', color: '#2f6db5' },
  conciergerie: { label: 'Conciergerie', color: '#a0642b' },
  vide: { label: 'Vide (trémie, mezzanine)', color: '#9aa7b5' },
  service: { label: 'Services', color: '#7d8597' },
}

/** Repères ponctuels affichés par un logo (le texte apparaît au survol). */
export const ICON_MARKERS: Partial<Record<ZoneCategory, { icon: string; text: string; solid?: boolean }>> = {
  secours: { icon: '✚', text: 'PREMIERS SOINS', solid: true },
  toilettes: { icon: '🚻', text: 'TOILETTES' },
  conciergerie: { icon: '🧹', text: 'CONCIERGERIE' },
}
/** Catégories sans fiche d'atelier ni étiquette de local. */
export const POINT_CATEGORIES: ZoneCategory[] = ['sortie', 'secours', 'toilettes', 'conciergerie']

/** Taille du plan dans la scène 3D (largeur en unités) et écart entre étages en vue « Tous ». */
export const PLAN_WIDTH = 30
export const FLOOR_GAP = 9
