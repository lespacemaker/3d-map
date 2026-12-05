import { supabase } from './supabase'
import { typeFrom } from '../data/options'

/** Fiche d'atelier telle que le gérant la modifie (lecture et écriture directes dans Supabase). */
export interface WorkshopCard {
  id: string
  name: string
  type: string
  description: string
  website: string
  instagram: string
  specialties: string[]
  memberships: string[]
  place: string
  code: string
  photos: { id: string; path: string; url: string; caption: string; position: number }[]
}

const photoUrl = (path: string) => (/^https?:\/\//.test(path) ? path : supabase!.storage.from('photos').getPublicUrl(path).data.publicUrl)
const FLOOR_NAMES: Record<string, string> = { rdc: 'Rez', etage2b: '2e · Mezzanine', etage2c: 'Phase C' }

/** Les ateliers que ce compte gère ; un admin les voit tous. */
export async function loadWorkshops(uid: string, all: boolean): Promise<WorkshopCard[]> {
  let ids: string[] | null = null
  if (!all) {
    const r = await supabase!.from('workshop_managers').select('workshop_id').eq('user_id', uid)
    if (r.error) throw new Error(r.error.message)
    ids = r.data.map((m) => m.workshop_id)
    if (!ids.length) return []
  }
  let q = supabase!
    .from('workshops')
    .select('id, name, type, description, website, instagram, specialties, memberships, zone:zones(label, code, floor_id), photos:workshop_photos(id, path, caption, position)')
    .order('name')
  if (ids) q = q.in('id', ids)
  const r = await q
  if (r.error) throw new Error(r.error.message)
  return r.data.map((w: any) => {
    const z = Array.isArray(w.zone) ? w.zone[0] : w.zone
    return {
      id: w.id,
      name: w.name,
      type: w.type ?? '',
      description: w.description ?? '',
      website: w.website ?? '',
      instagram: w.instagram ?? '',
      specialties: w.specialties ?? [],
      memberships: w.memberships ?? [],
      code: z?.code ?? '',
      place: z ? [z.code && `Local ${z.code}`, z.label, FLOOR_NAMES[z.floor_id] ?? z.floor_id].filter(Boolean).join(' · ') : '',
      photos: (w.photos ?? [])
        .sort((a: any, b: any) => a.position - b.position)
        .map((p: any) => ({ id: p.id, path: p.path, url: photoUrl(p.path), caption: p.caption ?? '', position: p.position })),
    }
  })
}

const clean = (s: string) => s.trim() || null

export async function saveWorkshop(w: WorkshopCard) {
  const website = w.website.trim() && !/^https?:\/\//i.test(w.website.trim()) ? `https://${w.website.trim()}` : w.website
  const r = await supabase!
    .from('workshops')
    .update({ name: w.name.trim() || 'Atelier', type: typeFrom(w.specialties, w.type.trim() || 'Atelier'), specialties: w.specialties, memberships: w.memberships, description: clean(w.description), website: clean(website), instagram: clean(w.instagram), updated_at: new Date().toISOString() })
    .eq('id', w.id)
    .select('id')
  if (r.error) throw new Error(r.error.message)
  if (!r.data.length) throw new Error("Enregistrement refusé : ce compte n'a pas accès à cet atelier.")
}

/** Réduit la photo (1600 px max) avant l'envoi, pour rester léger sur l'offre gratuite. */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => {
    throw new Error('Image illisible (formats acceptés : JPEG, PNG, WebP).')
  })
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * s)
  c.height = Math.round(bmp.height * s)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  const as = (type: string) => new Promise<Blob | null>((ok) => c.toBlob(ok, type, 0.85))
  const webp = await as('image/webp')
  if (webp && webp.type === 'image/webp') return webp
  return (await as('image/jpeg'))!
}

export async function addPhoto(workshopId: string, file: File, position: number) {
  const blob = await shrink(file)
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `${workshopId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`
  const up = await supabase!.storage.from('photos').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' })
  if (up.error) throw new Error(up.error.message)
  const r = await supabase!.from('workshop_photos').insert({ workshop_id: workshopId, path, position })
  if (r.error) {
    await supabase!.storage.from('photos').remove([path])
    throw new Error(r.error.message)
  }
}

export async function removePhoto(p: { id: string; path: string }) {
  const r = await supabase!.from('workshop_photos').delete().eq('id', p.id)
  if (r.error) throw new Error(r.error.message)
  if (!/^https?:\/\//.test(p.path)) await supabase!.storage.from('photos').remove([p.path])
}

export async function updatePhotos(photos: { id: string; caption: string; position: number }[]) {
  for (const p of photos) {
    const r = await supabase!.from('workshop_photos').update({ caption: clean(p.caption), position: p.position }).eq('id', p.id)
    if (r.error) throw new Error(r.error.message)
  }
}

/* ---------- accès des gérants (admin) */
export interface Access { workshopId: string; email: string; pending: boolean }

export async function listAccess(): Promise<Access[]> {
  const r = await supabase!.rpc('workshop_access')
  if (r.error) throw new Error(r.error.message)
  return (r.data ?? []).map((a: any) => ({ workshopId: a.workshop_id, email: a.email, pending: a.pending }))
}
export async function grantAccess(workshopId: string, email: string): Promise<string> {
  const r = await supabase!.rpc('grant_workshop', { w: workshopId, mail: email })
  if (r.error) throw new Error(r.error.message)
  return r.data as string
}
export async function revokeAccess(workshopId: string, email: string) {
  const r = await supabase!.rpc('revoke_workshop', { w: workshopId, mail: email })
  if (r.error) throw new Error(r.error.message)
}
