import { useSyncExternalStore } from 'react'
import type { MapData, Wall, Zone } from '../types'
import { getData, subscribe } from './store'
import { supabase } from './supabase'

/**
 * Envoie à Supabase les changements faits dans l'éditeur : on compare l'état courant au dernier état
 * enregistré et on n'écrit que les locaux, ateliers et murs qui ont changé. Il faut être admin (RLS).
 */
export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error'

let status: SyncStatus = 'idle'
let lastError = ''
const statusListeners = new Set<() => void>()
const setStatus = (s: SyncStatus, err = '') => {
  status = s
  lastError = err
  statusListeners.forEach((l) => l())
}
export const useSyncStatus = () =>
  useSyncExternalStore(
    (l) => {
      statusListeners.add(l)
      return () => statusListeners.delete(l)
    },
    () => (status === 'error' ? `error:${lastError}` : status),
  )

const zoneRow = (z: Zone) => ({ id: z.id, floor_id: z.floorId, code: z.code ?? null, label: z.label, category: z.category, x: z.x, y: z.y, polygon: z.polygon ?? null, stairs: z.stairs ?? null })
const workshopRow = (z: Zone) => {
  const w = z.workshop!
  return { id: w.id, zone_id: z.id, name: w.name, type: w.type || 'Atelier', description: w.description ?? null, website: w.website ?? null, instagram: w.instagram ?? null, specialties: w.specialties ?? [], memberships: w.memberships ?? [] }
}
const wallRow = (w: Wall) => ({ id: w.id, floor_id: w.floorId, points: w.points })
// colonne « contour » envoyée seulement pour les murs extérieurs : les autres murs s'enregistrent même sans la migration 0016
const contourRow = (w: Wall) => ({ ...wallRow(w), contour: true })

let started = false
let synced: Pick<MapData, 'zones' | 'walls'> | null = null
let timer = 0
let running = false
let again = false

export function startSync(initial: MapData) {
  if (started || !supabase || initial.source !== 'supabase') return
  started = true
  synced = { zones: initial.zones, walls: initial.walls }
  subscribe(() => {
    const d = getData()
    if (!d || !synced || (d.zones === synced.zones && d.walls === synced.walls)) return
    clearTimeout(timer)
    timer = window.setTimeout(flush, 700)
  })
}

async function flush() {
  if (running) {
    again = true
    return
  }
  const d = getData()
  if (!d || !synced || !supabase) return
  running = true
  setStatus('saving')
  try {
    const before = new Map(synced.zones.map((z) => [z.id, z]))
    const now = new Map(d.zones.map((z) => [z.id, z]))
    const zUp = d.zones.filter((z) => JSON.stringify(zoneRow(z)) !== JSON.stringify(before.get(z.id) && zoneRow(before.get(z.id)!)))
    const zDel = synced.zones.filter((z) => !now.has(z.id)).map((z) => z.id)
    const wsUp = d.zones.filter((z) => z.workshop && JSON.stringify(workshopRow(z)) !== JSON.stringify(before.get(z.id)?.workshop && workshopRow(before.get(z.id)!)))
    const wsDel = synced.zones
      .filter((z) => z.workshop && (!now.get(z.id)?.workshop || now.get(z.id)!.workshop!.id !== z.workshop.id))
      .map((z) => z.workshop!.id)
    const wBefore = new Map(synced.walls.map((w) => [w.id, w]))
    const wNow = new Set(d.walls.map((w) => w.id))
    const wUp = d.walls.filter((w) => wBefore.get(w.id) !== w)
    const wDel = synced.walls.filter((w) => !wNow.has(w.id)).map((w) => w.id)

    const check = (r: { error: { message: string } | null }) => {
      if (r.error) throw new Error(r.error.message)
    }
    if (wsDel.length) check(await supabase.from('workshops').delete().in('id', wsDel))
    if (zDel.length) check(await supabase.from('zones').delete().in('id', zDel))
    if (wDel.length) check(await supabase.from('walls').delete().in('id', wDel))
    if (zUp.length) check(await supabase.from('zones').upsert(zUp.map(zoneRow)))
    if (wsUp.length) check(await supabase.from('workshops').upsert(wsUp.map(workshopRow)))
    const inner = wUp.filter((w) => !w.contour), outer = wUp.filter((w) => w.contour)
    if (inner.length) check(await supabase.from('walls').upsert(inner.map(wallRow)))
    if (outer.length) check(await supabase.from('walls').upsert(outer.map(contourRow)))
    synced = { zones: d.zones, walls: d.walls }
    setStatus('saved')
  } catch (e) {
    setStatus('error', e instanceof Error ? e.message : String(e))
  } finally {
    running = false
    if (again) {
      again = false
      flush()
    }
  }
}
