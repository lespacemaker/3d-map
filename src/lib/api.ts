import { demoData } from '../data/seed'
import type { MapData, Wall, Zone } from '../types'
import { supabase } from './supabase'

/** Les plans d'origine sont livrés avec le site (« bundled:rdc.webp ») ; les plans uploadés sont dans le bucket « plans ». */
export function planUrl(path: string) {
  if (path.startsWith('bundled:')) return `${import.meta.env.BASE_URL}plans/${path.slice(8)}`
  return supabase!.storage.from('plans').getPublicUrl(path).data.publicUrl
}

export async function loadMapData(): Promise<MapData> {
  if (!supabase) return demoData

  const [floorsRes, zonesRes, wallsRes] = await Promise.all([
    supabase.from('floors_public').select('*').order('level'),
    supabase
      .from('zones')
      .select('id, floor_id, code, label, category, x, y, polygon, stairs, workshop:workshops(id, name, type, description, website, instagram, specialties, memberships, photos:workshop_photos(id, path, caption, position))'),
    supabase.from('walls').select('*'),
  ])
  if (floorsRes.error || zonesRes.error || wallsRes.error) {
    console.error('Supabase indisponible, données de démo utilisées', floorsRes.error ?? zonesRes.error ?? wallsRes.error)
    return demoData
  }

  const photoUrl = (path: string) => (/^https?:\/\//.test(path) ? path : supabase!.storage.from('photos').getPublicUrl(path).data.publicUrl)

  const zones: Zone[] = (zonesRes.data ?? []).map((z: any) => {
    const w = Array.isArray(z.workshop) ? z.workshop[0] : z.workshop
    return {
      id: z.id,
      floorId: z.floor_id,
      code: z.code ?? undefined,
      label: z.label,
      category: z.category,
      x: z.x,
      y: z.y,
      polygon: z.polygon ?? undefined,
      stairs: z.stairs ?? undefined,
      workshop: w
        ? {
            id: w.id,
            name: w.name,
            type: w.type,
            description: w.description ?? undefined,
            website: w.website ?? undefined,
            instagram: w.instagram ?? undefined,
            specialties: w.specialties ?? [],
            memberships: w.memberships ?? [],
            photos: (w.photos ?? [])
              .sort((a: any, b: any) => a.position - b.position)
              .map((p: any) => ({ id: p.id, url: photoUrl(p.path), caption: p.caption ?? undefined })),
          }
        : undefined,
    }
  })

  return {
    floors: (floorsRes.data ?? []).map((f: any) => ({
      id: f.id,
      name: f.name,
      level: f.level,
      planUrl: planUrl(f.plan_path),
      aspect: f.plan_aspect,
      planRect: f.plan_rect ?? undefined,
      planId: f.plan_id ?? undefined,
    })),
    zones,
    walls: (wallsRes.data ?? []).map((w: any): Wall => ({ id: w.id, floorId: w.floor_id, points: w.points, ...(w.contour ? { contour: true } : {}) })),
    source: 'supabase',
  }
}
