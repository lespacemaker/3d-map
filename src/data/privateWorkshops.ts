// Ateliers privés loués, relevés sur le plan « Espaces réservés : 2nd » ;
// noms et techniques : liste des locations (décembre 2026). Cases libres : « Disponible à la location ».
// Contours en coordonnées normalisées du cadrage commun des plans (0..1).
import type { Pt } from './building.ts'

export interface PrivateWorkshop {
  floorId: string
  code: string
  name: string
  type: string
  polygon: Pt[]
}

export const PRIVATE_WORKSHOPS: PrivateWorkshop[] = [
  { floorId: 'etage2b', code: 'A001', name: 'Antoine Gauthier', type: 'Art visuel', polygon: [[0.7028, 0.3929], [0.7441, 0.3929], [0.7441, 0.4504], [0.7028, 0.4504]] },
  { floorId: 'etage2b', code: 'A002', name: 'Isabelle Cardin + Anne-Sophie', type: 'Céramique', polygon: [[0.7499, 0.3929], [0.7917, 0.3929], [0.7917, 0.4504], [0.7499, 0.4504]] },
  { floorId: 'etage2b', code: 'A003', name: 'Samantha Vila', type: 'Art visuel et sérigraphie', polygon: [[0.7961, 0.3929], [0.8374, 0.3929], [0.8374, 0.4504], [0.7961, 0.4504]] },
  { floorId: 'etage2b', code: 'A004', name: 'Alaric, Geoffroy & Camille', type: 'Prototypage', polygon: [[0.7028, 0.4849], [0.7441, 0.4849], [0.7441, 0.5424], [0.7028, 0.5424]] },
  { floorId: 'etage2b', code: 'A005', name: 'Silvano Mercado', type: 'Art visuel', polygon: [[0.7486, 0.4849], [0.7917, 0.4849], [0.7917, 0.5105], [0.7486, 0.5105]] },
  { floorId: 'etage2b', code: 'A006', name: 'Silvano Mercado', type: 'Art visuel', polygon: [[0.7943, 0.4849], [0.8374, 0.4849], [0.8374, 0.5105], [0.7943, 0.5105]] },
  { floorId: 'etage2b', code: 'A007', name: 'Magali Huchet', type: 'Ébénisterie', polygon: [[0.7943, 0.5168], [0.8374, 0.5168], [0.8374, 0.6082], [0.7943, 0.6082]] },
  { floorId: 'etage2b', code: 'A008', name: 'Anne Devautour', type: 'Sculpture', polygon: [[0.7486, 0.5168], [0.7908, 0.5168], [0.7908, 0.6082], [0.7486, 0.6082]] },
  { floorId: 'etage2b', code: 'A009', name: 'Fabien Collet', type: 'Stop Motion', polygon: [[0.7028, 0.5526], [0.7441, 0.5526], [0.7441, 0.6082], [0.7028, 0.6082]] },
  { floorId: 'etage2b', code: 'A010', name: 'Ben Merle', type: 'Ébénisterie', polygon: [[0.7028, 0.7839], [0.7374, 0.7839], [0.7374, 0.8542], [0.7028, 0.8542]] },
  { floorId: 'etage2b', code: 'A011', name: 'Pierre Lusignan + Loic', type: 'Lutherie', polygon: [[0.7383, 0.7839], [0.7686, 0.7839], [0.7686, 0.8542], [0.7383, 0.8542]] },
  { floorId: 'etage2b', code: 'A012', name: 'Rich Schaaf', type: 'Ébénisterie', polygon: [[0.7739, 0.7839], [0.8063, 0.7839], [0.8063, 0.8446], [0.7739, 0.8446]] },
  { floorId: 'etage2b', code: 'A013', name: 'Louis Dorval', type: 'Ébénisterie', polygon: [[0.8317, 0.6497], [0.8583, 0.6497], [0.8583, 0.7072], [0.8317, 0.7072]] },
  { floorId: 'etage2b', code: 'A014', name: 'Daniel Leather', type: 'Ébénisterie', polygon: [[0.8601, 0.6497], [0.8868, 0.6497], [0.8868, 0.7072], [0.8601, 0.7072]] },
  { floorId: 'etage2b', code: 'A015', name: 'Kirsten Weisenburger', type: 'Rédaction', polygon: [[0.8886, 0.6497], [0.9152, 0.6497], [0.9152, 0.7072], [0.8886, 0.7072]] },
  { floorId: 'etage2b', code: 'A016', name: 'Jody McIntyre', type: 'Conception', polygon: [[0.8317, 0.7149], [0.8583, 0.7149], [0.8583, 0.7609], [0.8317, 0.7609]] },
  { floorId: 'etage2b', code: 'A017', name: 'Disponible à la location', type: 'Atelier à louer', polygon: [[0.8601, 0.7149], [0.8868, 0.7149], [0.8868, 0.7609], [0.8601, 0.7609]] },
  { floorId: 'etage2b', code: 'A018', name: 'Sara Beujékian', type: 'Bijouterie et Céramique', polygon: [[0.8886, 0.7149], [0.9152, 0.7149], [0.9152, 0.7609], [0.8886, 0.7609]] },
  { floorId: 'etage2b', code: 'B001', name: 'Sébastien Gaudette', type: 'Art visuel', polygon: [[0.4210, 0.4804], [0.4654, 0.4804], [0.4654, 0.5398], [0.4210, 0.5398]] },
  { floorId: 'etage2b', code: 'B002', name: 'Carlos', type: 'Ébénisterie', polygon: [[0.4677, 0.4804], [0.4921, 0.4804], [0.4921, 0.5398], [0.4677, 0.5398]] },
  { floorId: 'etage2b', code: 'B003', name: 'Gabriel Daveluy Fletcher', type: 'Ébénisterie', polygon: [[0.4952, 0.4804], [0.5188, 0.4804], [0.5188, 0.5398], [0.4952, 0.5398]] },
  { floorId: 'etage2b', code: 'B004', name: 'Jerome MTL Abramo', type: 'Ébénisterie et CNC', polygon: [[0.4686, 0.5462], [0.5188, 0.5462], [0.5188, 0.6063], [0.4686, 0.6063]] },
  { floorId: 'etage2b', code: 'B005', name: 'Cameron Samios', type: 'Moulage', polygon: [[0.4210, 0.5462], [0.4654, 0.5462], [0.4654, 0.6063], [0.4210, 0.6063]] },
  { floorId: 'etage2b', code: 'B006', name: 'Guillaume Duval', type: 'Prototypage', polygon: [[0.6197, 0.4312], [0.6450, 0.4312], [0.6450, 0.5207], [0.6197, 0.5207]] },
  { floorId: 'etage2b', code: 'B007', name: 'Vincent Roy', type: 'Dessin et Conception', polygon: [[0.5930, 0.4312], [0.6174, 0.4312], [0.6174, 0.5207], [0.5930, 0.5207]] },
  { floorId: 'etage2b', code: 'B008', name: 'Allan Brown', type: 'Ébénisterie', polygon: [[0.5428, 0.4312], [0.5899, 0.4312], [0.5899, 0.4900], [0.5428, 0.4900]] },
  { floorId: 'etage2b', code: 'B009', name: 'Cédric Néret', type: 'Ébénisterie et Tournage', polygon: [[0.5441, 0.4951], [0.5899, 0.4951], [0.5899, 0.5507], [0.5441, 0.5507]] },
  { floorId: 'etage2b', code: 'B010', name: 'Patrick Yeon', type: 'Ébénisterie', polygon: [[0.5441, 0.5571], [0.5899, 0.5571], [0.5899, 0.6082], [0.5441, 0.6082]] },
  { floorId: 'etage2b', code: 'B011', name: 'Lucas Abouchaar', type: 'Ébénisterie', polygon: [[0.5943, 0.5271], [0.6432, 0.5271], [0.6432, 0.6082], [0.5943, 0.6082]] },
  { floorId: 'etage2b', code: 'B012', name: 'Lala Mestre', type: 'Ébénisterie et Vitrail et Dessin', polygon: [[0.6450, 0.5271], [0.6921, 0.5271], [0.6921, 0.6082], [0.6450, 0.6082]] },
  { floorId: 'etage2b', code: 'B013', name: 'Sophie Morin', type: 'Céramique', polygon: [[0.4094, 0.6638], [0.4361, 0.6638], [0.4361, 0.7123], [0.4094, 0.7123]] },
  { floorId: 'etage2b', code: 'B014', name: 'Malou Laplace, Margaux Le Fevre', type: 'Céramique', polygon: [[0.4374, 0.6638], [0.4628, 0.6638], [0.4628, 0.7123], [0.4374, 0.7123]] },
  { floorId: 'etage2b', code: 'B015', name: 'Catherine Thibaut, Marianne Lef', type: 'Céramique', polygon: [[0.4641, 0.6638], [0.5174, 0.6638], [0.5174, 0.7123], [0.4641, 0.7123]] },
  { floorId: 'etage2b', code: 'B016', name: 'Frederic Dupuis', type: 'Art visuel', polygon: [[0.6539, 0.6446], [0.6930, 0.6446], [0.6930, 0.7072], [0.6539, 0.7072]] },
  { floorId: 'etage2b', code: 'B017', name: 'Baptiste Le Gars', type: 'Cuir', polygon: [[0.5899, 0.6485], [0.6521, 0.6485], [0.6521, 0.7040], [0.5899, 0.7040]] },
  { floorId: 'etage2b', code: 'B018', name: 'Charles Valcourt', type: 'Ébénisterie', polygon: [[0.5428, 0.6446], [0.5886, 0.6446], [0.5886, 0.7072], [0.5428, 0.7072]] },
  { floorId: 'etage2b', code: 'B019', name: 'Marc-André Marsolais', type: 'Ébénisterie', polygon: [[0.5441, 0.7123], [0.5854, 0.7123], [0.5854, 0.7698], [0.5441, 0.7698]] },
  { floorId: 'etage2b', code: 'B020', name: 'Julie McKenzie', type: 'Cuir', polygon: [[0.5908, 0.7123], [0.6286, 0.7123], [0.6286, 0.7698], [0.5908, 0.7698]] },
  { floorId: 'etage2b', code: 'B021', name: 'Espace projet', type: 'Location temporaire', polygon: [[0.6317, 0.7123], [0.6930, 0.7123], [0.6930, 0.7698], [0.6317, 0.7698]] },
  { floorId: 'etage2c', code: 'C001', name: 'Dorothée Bouliane', type: 'Verre', polygon: [[0.1432, 0.4082], [0.1797, 0.3923], [0.1930, 0.4389], [0.1543, 0.4517]] },
  { floorId: 'etage2c', code: 'C002', name: 'Richard Lussier', type: 'Usinage', polygon: [[0.1632, 0.4945], [0.2286, 0.4645], [0.2286, 0.5251], [0.1632, 0.5251]] },
  { floorId: 'etage2c', code: 'C003', name: 'Luc Turcotte', type: 'Prototypage', polygon: [[0.2299, 0.4638], [0.2552, 0.4517], [0.2552, 0.5251], [0.2299, 0.5251]] },
  { floorId: 'etage2c', code: 'C004', name: 'François Xavier Mignault', type: 'Verre Néon', polygon: [[0.2566, 0.4517], [0.2863, 0.4376], [0.2863, 0.5616], [0.2566, 0.5616]] },
  { floorId: 'etage2c', code: 'C005', name: 'Espace projet', type: 'Location temporaire', polygon: [[0.2574, 0.5648], [0.2863, 0.5648], [0.2863, 0.6465], [0.2574, 0.6465]] },
  { floorId: 'etage2c', code: 'C006', name: 'Espace projet', type: 'Location temporaire', polygon: [[0.2317, 0.5648], [0.2557, 0.5648], [0.2557, 0.6465], [0.2317, 0.6465]] },
  { floorId: 'etage2c', code: 'C007', name: 'François Bujold', type: 'Prototypage et Impression 3D', polygon: [[0.1961, 0.6082], [0.2308, 0.6082], [0.2308, 0.6446], [0.1961, 0.6446]] },
  { floorId: 'etage2c', code: 'C008', name: 'Arnaud Carignan', type: 'Couture et Cuir', polygon: [[0.1641, 0.6082], [0.1943, 0.6082], [0.1943, 0.6446], [0.1641, 0.6446]] },
  { floorId: 'etage2c', code: 'C009', name: 'Craig Therrien', type: 'Art visuel', polygon: [[0.1641, 0.5680], [0.2308, 0.5680], [0.2308, 0.6018], [0.1641, 0.6018]] },
  { floorId: 'etage2c', code: 'C010', name: 'Olivier Heaps', type: 'Ébénisterie et Métalurgie et CNC', polygon: [[0.1641, 0.5271], [0.2308, 0.5271], [0.2308, 0.5616], [0.1641, 0.5616]] },
  { floorId: 'etage2c', code: 'C011', name: 'Espace projet', type: 'Location temporaire', polygon: [[0.2263, 0.6817], [0.2552, 0.6817], [0.2552, 0.7264], [0.2263, 0.7264]] },
  { floorId: 'etage2c', code: 'C012', name: 'Espace projet', type: 'Location temporaire', polygon: [[0.1952, 0.6817], [0.2246, 0.6817], [0.2246, 0.7264], [0.1952, 0.7264]] },
  { floorId: 'etage2c', code: 'C013', name: 'Espace projet', type: 'Location temporaire', polygon: [[0.1641, 0.6817], [0.1934, 0.6817], [0.1934, 0.7264], [0.1641, 0.7264]] },
]

const FIX: Record<string, string> = { 'métalurgie': 'Métallurgie', 'stop motion': 'Stop motion', 'verre néon': 'Verre néon', 'sérigraphie': 'Sérigraphie' }
/** « Ébénisterie et CNC » → ['Ébénisterie', 'CNC'] ; les espaces projet et cases libres n'ont pas de spécialité. */
export const specialtiesOf = (type: string) =>
  /location|louer/i.test(type)
    ? []
    : type.split(/ et |, /).map((t) => t.trim()).filter(Boolean).map((t) => FIX[t.toLowerCase()] ?? t.charAt(0).toUpperCase() + t.slice(1))

export const privateZoneId = (w: PrivateWorkshop) => `${w.floorId}-${w.code.toLowerCase()}`
