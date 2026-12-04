import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

/** Session Supabase courante (undefined = en cours de lecture) et indicateur « lien de nouveau mot de passe ». */
export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [recovery, setRecovery] = useState(false)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((e, s) => {
      if (e === 'PASSWORD_RECOVERY') setRecovery(true)
      setSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return { session, recovery, doneRecovery: () => setRecovery(false) }
}

/** Rôle du compte connecté (undefined = en cours, null = pas de profil). */
export function useRole(session: Session | null | undefined) {
  const [role, setRole] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    if (!supabase || !session) {
      setRole(session === null ? null : undefined)
      return
    }
    setRole(undefined)
    supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data }) => setRole(data?.role ?? null))
  }, [session?.user.id])
  return role
}

export function Waiting({ text = 'Connexion…' }: { text?: string }) {
  return <div className="gate"><div className="gate-card">{text}</div></div>
}

export function Login({ title, note, onExit }: { title: string; note?: string; onExit: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    const redirect = location.origin + location.pathname + location.hash
    if (mode === 'forgot') {
      const res = await supabase!.auth.resetPasswordForEmail(email, { redirectTo: redirect })
      setBusy(false)
      setMsg(res.error ? traduire(res.error.message) : 'Courriel envoyé : clique sur le lien reçu pour choisir un nouveau mot de passe.')
      return
    }
    const res =
      mode === 'login'
        ? await supabase!.auth.signInWithPassword({ email, password })
        : await supabase!.auth.signUp({ email, password, options: { emailRedirectTo: redirect } })
    setBusy(false)
    if (res.error) setMsg(traduire(res.error.message))
    else if (mode === 'signup' && !res.data.session) setMsg('Compte créé. Ouvre le courriel de confirmation, puis reviens te connecter ici.')
  }

  return (
    <div className="gate">
      <form className="gate-card" onSubmit={submit}>
        <h2>{title}</h2>
        <label>Courriel<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        {mode !== 'forgot' && (
          <label>Mot de passe<input type="password" required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        )}
        {msg && <p className="gate-msg">{msg}</p>}
        <button className="gate-main" disabled={busy}>
          {mode === 'login' ? 'Se connecter' : mode === 'signup' ? 'Créer mon compte' : 'Recevoir un lien'}
        </button>
        <div className="gate-row">
          <button type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMsg(null) }}>
            {mode === 'login' ? 'Première fois ? Créer un compte' : "J'ai déjà un compte"}
          </button>
          {mode === 'login' && <button type="button" onClick={() => { setMode('forgot'); setMsg(null) }}>Mot de passe oublié ?</button>}
          <button type="button" onClick={onExit}>Retour à la carte</button>
        </div>
        {note && <p className="gate-note">{note}</p>}
      </form>
    </div>
  )
}

/** Après un clic sur le lien « mot de passe oublié » : choisir le nouveau mot de passe. */
export function NewPassword({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await supabase!.auth.updateUser({ password })
    if (res.error) setMsg(traduire(res.error.message))
    else onDone()
  }
  return (
    <div className="gate">
      <form className="gate-card" onSubmit={submit}>
        <h2>Nouveau mot de passe</h2>
        <label>Mot de passe<input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {msg && <p className="gate-msg">{msg}</p>}
        <button className="gate-main">Enregistrer</button>
      </form>
    </div>
  )
}

export function traduire(m: string) {
  if (/invalid login/i.test(m)) return 'Courriel ou mot de passe incorrect.'
  if (/not confirmed/i.test(m)) return "Ton courriel n'est pas encore confirmé : ouvre le lien reçu par courriel."
  if (/already registered/i.test(m)) return 'Ce courriel a déjà un compte : connecte-toi.'
  if (/rate limit/i.test(m)) return 'Trop de courriels envoyés, réessaie dans une heure.'
  if (/same.*password/i.test(m)) return "Choisis un mot de passe différent de l'ancien."
  if (/password/i.test(m)) return 'Le mot de passe doit faire au moins 8 caractères.'
  return m
}
