export type ZoneCategory = 'atelier' | 'prive' | 'commun' | 'bureau' | 'corridor' | 'escalier' | 'sortie' | 'secours' | 'toilettes' | 'conciergerie' | 'vide' | 'service'

export interface Floor {
  id: string
  name: string
  /** Ordre d'empilement (0 = rez-de-chaussée) */
  level: number
  /** URL de l'image du plan actif pour cet étage */
  planUrl: string
  /** Ratio largeur / hauteur de l'image du plan */
  aspect: number
  /** Rectangle couvert par l'image dans le cadrage commun [x0, y0, x1, y1] (0..1) */
  planRect?: [number, number, number, number]
  /** Version de plan active (Supabase) */
  planId?: string
}

export interface Photo {
  id: string
  url: string
  caption?: string
}

export interface Workshop {
  id: string
  name: string
  type: string
  description?: string
  website?: string
  instagram?: string
  /** Spécialités choisies dans la liste fermée */
  specialties?: string[]
  /** Ateliers partagés dont fait partie cet atelier (Bois, Métal…) */
  memberships?: string[]
  photos: Photo[]
}

export interface StairsInfo {
  dir: 'up' | 'down'
  flip?: boolean
  across?: boolean
}

export interface Zone {
  id: string
  floorId: string
  /** Numéro du local sur le plan d'architecte (ex. 103) */
  code?: string
  label: string
  category: ZoneCategory
  /** Position du repère, en coordonnées normalisées du plan (0..1) */
  x: number
  y: number
  /** Contour optionnel, en coordonnées normalisées du plan */
  polygon?: [number, number][]
  /** Escalier : sens (monte ou descend), bas de l'escalier à l'autre bout, marches dans la largeur */
  stairs?: StairsInfo
  workshop?: Workshop
}

/** Mur intérieur : une ligne brisée, en coordonnées normalisées du plan. */
export interface Wall {
  id: string
  floorId: string
  points: [number, number][]
  /** Mur extérieur du bâtiment : contour fermé de la dalle (le dernier point rejoint le premier) */
  contour?: boolean
}

export interface MapData {
  floors: Floor[]
  zones: Zone[]
  walls: Wall[]
  source: 'demo' | 'supabase'
}
