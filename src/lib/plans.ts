import { FRAME_D, FRAME_W } from '../data/building'
import { planUrl } from './api'
import { supabase } from './supabase'

export type Rect = [number, number, number, number]

export interface PlanVersion {
  id: string
  floorId: string
  url: string
  aspect: number
  rect: Rect
  note?: string
  isActive: boolean
  uploadedAt: string
}

/** Rectangle par défaut pour une image : centrée, la plus grande possible dans le cadrage commun. */
export function fitRect(aspect: number): Rect {
  let w = 1
  let h = FRAME_W / aspect / FRAME_D
  if (h > 1) {
    h = 1
    w = (FRAME_D * aspect) / FRAME_W
  }
  return [(1 - w) / 2, (1 - h) / 2, (1 + w) / 2, (1 + h) / 2]
}

export function readAspect(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      resolve(img.naturalWidth / img.naturalHeight)
      URL.revokeObjectURL(img.src)
    }
    img.onerror = () => reject(new Error("Image illisible (formats acceptés : PNG, JPEG, WebP)."))
    img.src = URL.createObjectURL(file)
  })
}

export async function listVersions(floorId: string): Promise<PlanVersion[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('plan_versions')
    .select('id, floor_id, path, aspect, rect, note, is_active, uploaded_at')
    .eq('floor_id', floorId)
    .order('uploaded_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data ?? []).map((v: any) => ({
    id: v.id,
    floorId: v.floor_id,
    url: planUrl(v.path),
    aspect: v.aspect,
    rect: v.rect ?? [0, 0, 1, 1],
    note: v.note ?? undefined,
    isActive: v.is_active,
    uploadedAt: v.uploaded_at,
  }))
}

/** Envoie l'image dans le bucket « plans » et crée une version (pas encore active). */
export async function uploadPlan(floorId: string, file: File, note: string): Promise<PlanVersion> {
  if (!supabase) throw new Error('Supabase non configuré')
  const aspect = await readAspect(file)
  const ext = (file.name.split('.').pop() || 'png').toLowerCase()
  const path = `${floorId}/${Date.now()}.${ext}`
  const up = await supabase.storage.from('plans').upload(path, file, { contentType: file.type, upsert: false })
  if (up.error) throw new Error(up.error.message)
  const rect = fitRect(aspect)
  const { data: user } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('plan_versions')
    .insert({ floor_id: floorId, path, aspect, rect, note: note || null, is_active: false, uploaded_by: user.user?.id })
    .select('id, uploaded_at')
    .single()
  if (error) throw new Error(error.message)
  return { id: data.id, floorId, url: planUrl(path), aspect, rect, note, isActive: false, uploadedAt: data.uploaded_at }
}

export async function activatePlan(id: string) {
  const { error } = await supabase!.rpc('activate_plan', { v: id })
  if (error) throw new Error(error.message)
}

export async function saveRect(id: string, rect: Rect) {
  const { error } = await supabase!.from('plan_versions').update({ rect }).eq('id', id)
  if (error) throw new Error(error.message)
}
