// Ateliers partagés, accessibles aux membres après formation (source : lespacemaker.com/fr/formations).
// Photos : celles de la page des formations, servies depuis le site de LESPACEMAKER.
// Les ateliers privés loués se dessinent dans l'éditeur, à l'intérieur des zones « Ateliers ».

const UP = 'https://www.lespacemaker.com/wp-content/uploads/'
const FORMATIONS = 'https://www.lespacemaker.com/fr/formations/'

export interface SharedWorkshop {
  zoneId: string
  name: string
  type: string
  description: string
  photos: string[]
}

export const SHARED_WORKSHOPS: SharedWorkshop[] = [
  {
    zoneId: 'rdc-103',
    name: 'Atelier bois',
    type: 'Ébénisterie',
    description:
      "Atelier partagé de menuiserie et d'ébénisterie : machines de coupe, CNC, tour à bois, dégauchisseuse, planeur, toupie, Domino Festool et scie plongeante. Accès autonome pour les membres après la formation 101 Bois (ou sa reconnaissance des acquis). Contact : bois@lespacemaker.com",
    photos: ['2021/12/101-Bois-1024x512.png', '2021/12/102-CNC-1024x512.png', '2021/12/102-Tour-a-bois-1024x512.png', '2021/12/102-Bois-1024x512.png'],
  },
  {
    zoneId: 'rdc-105',
    name: 'Atelier métal',
    type: 'Métallurgie',
    description:
      'Atelier partagé de travail du métal : machines de coupe, soudure MIG, fraiseuse et tour à métal. Accès après la formation 101 Métal (ou sa reconnaissance des acquis). Contact : metal@lespacemaker.com',
    photos: ['2021/12/101-Metal-1024x512.png', '2021/12/102-MIG-1024x512.png', '2025/02/102-Metal-Milling-1024x512.png', '2025/02/102-Metal-Lathe-Tour-1024x512.png'],
  },
  {
    zoneId: 'rdc-105b',
    name: 'Forge',
    type: 'Forge',
    description: "Forge à induction partagée. Accès après la formation 101 Forge (ou sa reconnaissance des acquis). Contact : forge@lespacemaker.com",
    photos: ['2023/10/101-Forge-1024x512.png', '2023/10/101-RAC-Forge-1024x512.png'],
  },
  {
    zoneId: 'etage2b-210b',
    name: 'Atelier textile',
    type: 'Couture',
    description: "Espace de couture partagé avec machines à coudre domestiques. Accès après la formation 101 Couture. Contact : couture@lespacemaker.com",
    photos: ['2021/12/Couture-1024x512.png'],
  },
  {
    zoneId: 'etage2b-210a',
    name: 'Atelier cuir',
    type: 'Maroquinerie',
    description:
      "Outils manuels et machines pour le travail du cuir. Formation 101 pour les outils manuels, puis 102 pour les machines. Contact : cuir@lespacemaker.com",
    photos: ['2025/02/Cuir-1024x512.png', '2026/02/102-Cuir-1024x512.png'],
  },
  {
    zoneId: 'etage2b-200b',
    name: 'Atelier sérigraphie',
    type: 'Sérigraphie',
    description:
      "Sérigraphie sur papier et sur textile, jusqu'à l'impression en plusieurs couleurs, avec sa salle d'eau. Accès après une formation 101 (papier ou textile) ou la reconnaissance des acquis. Contact : serigraphie@lespacemaker.com",
    photos: ['2021/12/Serigraphie-Papier-1024x512.png', '2021/12/Serigraphie-textile-1024x512.png', '2025/04/Serigraphie-couleur-1024x512.png'],
  },
  {
    zoneId: 'etage2b-212',
    name: 'Atelier céramique',
    type: 'Céramique',
    description:
      "Façonnage, salle de glaçure et salle des fours. Accès après la formation 101 Céramique (ou sa reconnaissance des acquis). Contact : ceramique@lespacemaker.com",
    photos: ['2021/12/101-ceramique-1024x512.png', '2021/12/101-RAC-ceramique-1024x512.png'],
  },
  {
    zoneId: 'etage2c-252',
    name: 'Atelier 3D et électronique',
    type: 'Fabrication numérique',
    description:
      "Impression 3D (dont multi-matériel), découpe et gravure laser, dessin vectoriel et modélisation 3D, et un espace d'électronique et de soudure. Formations 101 Impression 3D, Laser et Électronique. Contact : 3d@lespacemaker.com, electronique@lespacemaker.com",
    photos: ['2021/12/101-3D-1024x512.png', '2021/12/Decoupe-Laser-1024x512.png', '2025/02/102-3D-Prusa-XL-mulimateriel-1024x512.png', '2021/12/101-electronique-1024x512.png'],
  },
].map((w) => ({ ...w, photos: w.photos.map((p) => UP + p) }))

export const SHARED_WEBSITE = FORMATIONS
export const workshopId = (zoneId: string) => `atelier-${zoneId}`
