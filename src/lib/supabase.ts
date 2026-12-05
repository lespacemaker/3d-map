import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Fournisseur d'identité (Authentik) déclaré dans Supabase. Vide = pas de bouton. */
export const IDP = {
  provider: (import.meta.env.VITE_IDP_PROVIDER as string | undefined)?.trim() || '',
  name: (import.meta.env.VITE_IDP_NAME as string | undefined)?.trim() || 'Authentik',
}
/** VITE_PASSWORD_LOGIN=off masque le formulaire courriel / mot de passe (après la bascule). */
export const PASSWORD_LOGIN = import.meta.env.VITE_PASSWORD_LOGIN !== 'off'

// Retour du fournisseur d'identité : Supabase renvoie à la racine du site (le # sert aux jetons),
// on remet ensuite la page d'où la personne est partie (#organisateur, #atelier, #recap).
const RETURN_KEY = 'idp-retour'
const params = new URLSearchParams(location.hash.slice(1) + '&' + location.search.slice(1))
/** Erreur renvoyée par le fournisseur d'identité, à afficher sur l'écran de connexion. */
export const idpError = params.get('error_description') ?? params.get('error')
if (idpError) {
  const back = sessionStorage.getItem(RETURN_KEY) ?? ''
  sessionStorage.removeItem(RETURN_KEY)
  history.replaceState(null, '', location.pathname + back)
}

/** null tant que Supabase n'est pas configuré : la carte tourne alors sur les données de démo. */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null

supabase?.auth.onAuthStateChange((_e, session) => {
  const back = sessionStorage.getItem(RETURN_KEY)
  if (session && back !== null) {
    sessionStorage.removeItem(RETURN_KEY)
    setTimeout(() => { location.hash = back })
  }
})

/** Connexion par le fournisseur d'identité : on garde la page courante pour y revenir. */
export async function signInWithIdp() {
  sessionStorage.setItem(RETURN_KEY, location.hash)
  return supabase!.auth.signInWithOAuth({
    provider: IDP.provider as `custom:${string}`,
    options: { redirectTo: location.origin + location.pathname },
  })
}
