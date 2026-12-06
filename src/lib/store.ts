import { useSyncExternalStore } from 'react'
import type { MapData, Wall, Zone } from '../types'
import { withContours } from '../data/building'

/**
 * Données de la carte partagées entre la vue publique et l'éditeur, avec annuler / rétablir.
 * En mode démo (sans Supabase), les modifications sont gardées dans ce navigateur (brouillon).
 */
const DRAFT_KEY = 'lsm-brouillon-v1'

type Editable = Pick<MapData, 'zones' | 'walls'>

let data: MapData | null = null
let past: Editable[] = []
let future: Editable[] = []
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function initStore(d: MapData) {
  data = d
  if (d.source === 'demo') {
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (raw) {
        const draft = JSON.parse(raw) as Editable
        if (Array.isArray(draft.zones) && Array.isArray(draft.walls)) data = withContours({ ...d, ...draft })
      }
    } catch {
      /* brouillon illisible : on repart des données de démo */
    }
  }
  past = []
  future = []
  emit()
}

function persist() {
  if (!data || data.source !== 'demo') return
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ zones: data.zones, walls: data.walls }))
  } catch {
    /* stockage indisponible */
  }
}

function snapshot(): Editable {
  return { zones: data!.zones, walls: data!.walls }
}

/** Applique une modification. `merge` regroupe une suite de petits changements (glisser un point) en une seule étape d'annulation. */
export function edit(fn: (d: Editable) => Partial<Editable>, merge = false) {
  if (!data) return
  if (!merge) {
    past.push(snapshot())
    if (past.length > 100) past.shift()
    future = []
  }
  data = { ...data, ...fn(snapshot()) }
  persist()
  emit()
}

export function beginGesture() {
  if (!data) return
  past.push(snapshot())
  future = []
}

export function undo() {
  if (!data || !past.length) return
  future.push(snapshot())
  data = { ...data, ...past.pop()! }
  persist()
  emit()
}

export function redo() {
  if (!data || !future.length) return
  past.push(snapshot())
  data = { ...data, ...future.pop()! }
  persist()
  emit()
}

export function resetDraft(original: MapData) {
  try {
    localStorage.removeItem(DRAFT_KEY)
  } catch {
    /* rien */
  }
  past.push(snapshot())
  data = { ...original }
  emit()
}

/** Remplace un étage (nouveau plan, calage) : pas d'annulation, c'est enregistré à part. */
export function setFloor(f: MapData['floors'][number]) {
  if (!data) return
  data = { ...data, floors: data.floors.map((x) => (x.id === f.id ? f : x)) }
  emit()
}

export const canUndo = () => past.length > 0
export const canRedo = () => future.length > 0

/** Abonnement hors React (synchronisation avec Supabase). */
export function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const getData = () => data

export function useMapData() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => data,
  )
}

// --------------------------------------------------------------- petites opérations
let counter = 0
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`

export const updateZone = (id: string, patch: Partial<Zone>, merge = false) =>
  edit((d) => ({ zones: d.zones.map((z) => (z.id === id ? { ...z, ...patch } : z)) }), merge)
export const updateWall = (id: string, patch: Partial<Wall>, merge = false) =>
  edit((d) => ({ walls: d.walls.map((w) => (w.id === id ? { ...w, ...patch } : w)) }), merge)
export const addWall = (w: Wall) => edit((d) => ({ walls: [...d.walls, w] }))
export const addZone = (z: Zone) => edit((d) => ({ zones: [...d.zones, z] }))
export const removeWall = (id: string) => edit((d) => ({ walls: d.walls.filter((w) => w.id !== id) }))
export const removeZone = (id: string) => edit((d) => ({ zones: d.zones.filter((z) => z.id !== id) }))
