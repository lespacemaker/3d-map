// Ateliers privés loués, relevés sur le plan « Espaces réservés : 2nd » (décembre 2026).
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
  { floorId: 'etage2b', code: 'B001', name: 'Sébastien G', type: 'Impression', polygon: [[0.4210, 0.4804], [0.4654, 0.4804], [0.4654, 0.5398], [0.4210, 0.5398]] },
  { floorId: 'etage2b', code: 'B002', name: 'Carlos', type: 'Bois', polygon: [[0.4677, 0.4804], [0.4921, 0.4804], [0.4921, 0.5398], [0.4677, 0.5398]] },
  { floorId: 'etage2b', code: 'B003', name: 'Gabriel D', type: 'Bois', polygon: [[0.4952, 0.4804], [0.5188, 0.4804], [0.5188, 0.5398], [0.4952, 0.5398]] },
  { floorId: 'etage2b', code: 'B005', name: 'Cameron', type: 'Pin Maker', polygon: [[0.4210, 0.5462], [0.4654, 0.5462], [0.4654, 0.6063], [0.4210, 0.6063]] },
  { floorId: 'etage2b', code: 'B004', name: 'Jérôme A', type: 'CNC Bois', polygon: [[0.4686, 0.5462], [0.5188, 0.5462], [0.5188, 0.6063], [0.4686, 0.6063]] },
  { floorId: 'etage2b', code: 'B008', name: 'Allan B', type: 'Tournage bois', polygon: [[0.5428, 0.4312], [0.5899, 0.4312], [0.5899, 0.4900], [0.5428, 0.4900]] },
  { floorId: 'etage2b', code: 'B007', name: 'Marc-André M', type: 'Bois', polygon: [[0.5930, 0.4312], [0.6174, 0.4312], [0.6174, 0.5207], [0.5930, 0.5207]] },
  { floorId: 'etage2b', code: 'B006', name: 'Fadhel Midouni', type: 'Bois', polygon: [[0.6197, 0.4312], [0.6450, 0.4312], [0.6450, 0.5207], [0.6197, 0.5207]] },
  { floorId: 'etage2b', code: 'B009', name: 'Cédric N', type: 'Tournage bois', polygon: [[0.5441, 0.4951], [0.5899, 0.4951], [0.5899, 0.5507], [0.5441, 0.5507]] },
  { floorId: 'etage2b', code: 'B010', name: 'Pat Yeon', type: 'Bois', polygon: [[0.5441, 0.5571], [0.5899, 0.5571], [0.5899, 0.6082], [0.5441, 0.6082]] },
  { floorId: 'etage2b', code: 'B011', name: 'Lucas', type: 'Bois', polygon: [[0.5943, 0.5271], [0.6432, 0.5271], [0.6432, 0.6082], [0.5943, 0.6082]] },
  { floorId: 'etage2b', code: 'B012', name: 'Lala', type: 'Bois', polygon: [[0.6450, 0.5271], [0.6921, 0.5271], [0.6921, 0.6082], [0.6450, 0.6082]] },
  { floorId: 'etage2b', code: 'B013', name: 'Sophie', type: 'Céramique', polygon: [[0.4094, 0.6638], [0.4361, 0.6638], [0.4361, 0.7123], [0.4094, 0.7123]] },
  { floorId: 'etage2b', code: 'B015', name: 'Cath + Marianne', type: 'Céramique', polygon: [[0.4641, 0.6638], [0.5174, 0.6638], [0.5174, 0.7123], [0.4641, 0.7123]] },
  { floorId: 'etage2b', code: 'B017', name: 'Malou + Margaux', type: 'Céramique + Impression', polygon: [[0.5899, 0.6485], [0.6521, 0.6485], [0.6521, 0.7040], [0.5899, 0.7040]] },
  { floorId: 'etage2b', code: 'B019', name: 'Baptiste', type: 'Cuir', polygon: [[0.5441, 0.7123], [0.5854, 0.7123], [0.5854, 0.7698], [0.5441, 0.7698]] },
  { floorId: 'etage2b', code: 'B020', name: 'Julie M', type: 'Cuir', polygon: [[0.5908, 0.7123], [0.6286, 0.7123], [0.6286, 0.7698], [0.5908, 0.7698]] },
  { floorId: 'etage2b', code: 'A001', name: 'Antoine G', type: 'Art visuel', polygon: [[0.7028, 0.3929], [0.7441, 0.3929], [0.7441, 0.4504], [0.7028, 0.4504]] },
  { floorId: 'etage2b', code: 'A002', name: 'Isabelle', type: 'Céramique', polygon: [[0.7499, 0.3929], [0.7917, 0.3929], [0.7917, 0.4504], [0.7499, 0.4504]] },
  { floorId: 'etage2b', code: 'A003', name: 'Sam V', type: 'Art visuel', polygon: [[0.7961, 0.3929], [0.8374, 0.3929], [0.8374, 0.4504], [0.7961, 0.4504]] },
  { floorId: 'etage2b', code: 'A004', name: 'BerClaing', type: 'Prototypage', polygon: [[0.7028, 0.4849], [0.7441, 0.4849], [0.7441, 0.5424], [0.7028, 0.5424]] },
  { floorId: 'etage2b', code: 'A009', name: 'Fabien', type: 'Stop motion', polygon: [[0.7028, 0.5526], [0.7441, 0.5526], [0.7441, 0.6082], [0.7028, 0.6082]] },
  { floorId: 'etage2b', code: 'A005', name: 'Silvano', type: 'Arts visuels', polygon: [[0.7486, 0.4849], [0.8374, 0.4849], [0.8374, 0.5105], [0.7486, 0.5105]] },
  { floorId: 'etage2b', code: 'A008', name: 'Anne D', type: 'Impression', polygon: [[0.7486, 0.5168], [0.7908, 0.5168], [0.7908, 0.6082], [0.7486, 0.6082]] },
  { floorId: 'etage2b', code: 'A007', name: 'Magali', type: 'Bois · showroom', polygon: [[0.7943, 0.5168], [0.8374, 0.5168], [0.8374, 0.6082], [0.7943, 0.6082]] },
  { floorId: 'etage2b', code: 'A013', name: 'Adrien', type: 'Atelier', polygon: [[0.8317, 0.6497], [0.8583, 0.6497], [0.8583, 0.7072], [0.8317, 0.7072]] },
  { floorId: 'etage2b', code: 'A015', name: 'Kirsten', type: 'Atelier', polygon: [[0.8886, 0.6497], [0.9152, 0.6497], [0.9152, 0.7072], [0.8886, 0.7072]] },
  { floorId: 'etage2b', code: 'A010', name: 'Ben M', type: 'Meuble · showroom', polygon: [[0.7028, 0.7839], [0.7374, 0.7839], [0.7374, 0.8542], [0.7028, 0.8542]] },
  { floorId: 'etage2b', code: 'A011', name: 'Pierre L', type: 'Lutherie', polygon: [[0.7383, 0.7839], [0.7686, 0.7839], [0.7686, 0.8542], [0.7383, 0.8542]] },
  { floorId: 'etage2b', code: 'A012', name: 'Rich S', type: 'Bois', polygon: [[0.7739, 0.7839], [0.8063, 0.7839], [0.8063, 0.8446], [0.7739, 0.8446]] },
  { floorId: 'etage2c', code: 'C001', name: 'Doro B', type: 'Verre soufflé', polygon: [[0.1432, 0.4082], [0.1797, 0.3923], [0.1930, 0.4389], [0.1543, 0.4517]] },
  { floorId: 'etage2c', code: 'C004', name: 'François M', type: 'Verre néon', polygon: [[0.2566, 0.4517], [0.2863, 0.4376], [0.2863, 0.5616], [0.2566, 0.5616]] },
  { floorId: 'etage2c', code: 'C010', name: 'Craig Therrien', type: 'Moulage', polygon: [[0.1641, 0.5271], [0.2308, 0.5271], [0.2308, 0.5616], [0.1641, 0.5616]] },
  { floorId: 'etage2c', code: 'C009', name: 'Oliver Heaps', type: 'Bois, métal et CNC', polygon: [[0.1641, 0.5680], [0.2308, 0.5680], [0.2308, 0.6018], [0.1641, 0.6018]] },
  { floorId: 'etage2c', code: 'C008', name: 'Rich', type: 'Usinage', polygon: [[0.1641, 0.6082], [0.1943, 0.6082], [0.1943, 0.6446], [0.1641, 0.6446]] },
  { floorId: 'etage2c', code: 'C007', name: 'Charlotte G', type: 'Prototypage', polygon: [[0.1961, 0.6082], [0.2308, 0.6082], [0.2308, 0.6446], [0.1961, 0.6446]] },
]

export const privateZoneId = (w: PrivateWorkshop) => `${w.floorId}-${w.code.toLowerCase()}`
