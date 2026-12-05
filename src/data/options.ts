// Listes fermées pour les fiches d'atelier.

/** Spécialités : celles de la liste des locations (décembre 2026). */
export const SPECIALTIES = [
  'Art visuel', 'Bijouterie', 'CNC', 'Céramique', 'Conception', 'Couture', 'Cuir', 'Dessin', 'Ébénisterie',
  'Impression 3D', 'Lutherie', 'Métallurgie', 'Moulage', 'Prototypage', 'Rédaction', 'Sculpture', 'Sérigraphie',
  'Stop motion', 'Tournage', 'Usinage', 'Verre', 'Verre néon', 'Vitrail',
].sort((a, b) => a.localeCompare(b, 'fr'))

/** Ateliers partagés (page Formations) et le local où ils se trouvent sur la carte. */
export const SHARED_ATELIERS: { name: string; zoneId: string | null }[] = [
  { name: 'Bois', zoneId: 'rdc-103' },
  { name: 'Métal', zoneId: 'rdc-105' },
  { name: '3D', zoneId: 'etage2c-252' },
  { name: 'Textile', zoneId: 'etage2b-210b' },
  { name: 'Cuir', zoneId: 'etage2b-210a' },
  { name: 'Sérigraphie', zoneId: 'etage2b-200b' },
  { name: 'Électronique', zoneId: 'etage2c-252' },
  { name: 'Céramique', zoneId: 'etage2b-212' },
  { name: 'Forge', zoneId: 'rdc-105b' },
]
export const SHARED_ATELIER_NAMES = SHARED_ATELIERS.map((a) => a.name)

/** Texte court affiché comme « type » (recherche, bandeau de la fiche). */
export const typeFrom = (specialties: string[] | undefined, fallback: string) =>
  specialties && specialties.length ? specialties.join(', ') : fallback
