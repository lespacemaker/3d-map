import { useSyncExternalStore } from 'react'
import { SHARED_ATELIERS, SPECIALTIES } from '../data/options'
import { supabase } from './supabase'

/** Listes de choix (spécialités, ateliers partagés) : lues dans Supabase, modifiables par les admins. */
export interface Options {
  specialties: string[]
  shared: { name: string; zoneId: string | null }[]
}

let current: Options = { specialties: SPECIALTIES, shared: SHARED_ATELIERS }
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const sortFr = (a: string, b: string) => a.localeCompare(b, 'fr')

export const useOptions = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )

export async function loadOptions() {
  if (!supabase) return
  const r = await supabase.from('list_options').select('kind, name, zone_id')
  if (r.error || !r.data?.length) return // table absente : on garde les listes intégrées
  current = {
    specialties: r.data.filter((o) => o.kind === 'specialty').map((o) => o.name).sort(sortFr),
    shared: r.data.filter((o) => o.kind === 'shared').map((o) => ({ name: o.name, zoneId: o.zone_id })).sort((a, b) => sortFr(a.name, b.name)),
  }
  emit()
}

const check = (r: { error: { message: string } | null }) => {
  if (r.error) throw new Error(/list_options/.test(r.error.message) ? "Lance d'abord le script listes.sql dans Supabase." : r.error.message)
}
export async function addOption(kind: 'specialty' | 'shared', name: string, zoneId?: string | null) {
  check(await supabase!.from('list_options').insert({ kind, name: name.trim(), zone_id: zoneId ?? null }))
  await loadOptions()
}
export async function removeOption(kind: 'specialty' | 'shared', name: string) {
  check(await supabase!.from('list_options').delete().eq('kind', kind).eq('name', name))
  await loadOptions()
}
export async function setOptionZone(name: string, zoneId: string | null) {
  check(await supabase!.from('list_options').update({ zone_id: zoneId }).eq('kind', 'shared').eq('name', name))
  await loadOptions()
}
