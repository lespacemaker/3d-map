import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** null tant que Supabase n'est pas configuré : la carte tourne alors sur les données de démo. */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null
