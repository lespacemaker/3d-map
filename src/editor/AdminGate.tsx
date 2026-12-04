import { useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

/** Réserve l'éditeur aux administrateurs (le premier compte créé devient admin). */
export default function AdminGate({ children, onExit, enabled }: { children: ReactNode; onExit: () => void; enabled: boolean }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [role, setRole] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!supabase || !session) {
      setRole(session === null ? null : undefined)
      return
    }
    supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data }) => setRole(data?.role ?? null))
  }, [session])

  if (!supabase || !enabled) return <>{children}</>
  if (session === undefined || (session && role === undefined)) return <div className="gate"><div className="gate-card">Connexion…</div></div>
  if (!session) return <Login onExit={onExit} />
  if (role !== 'admin') {
    return (
      <div className="gate">
        <div className="gate-card">
          <h2>Accès organisateur</h2>
          <p>Ton compte ({session.user.email}) n'est pas administrateur. Un admin peut te donner ce rôle.</p>
          <div className="gate-row">
            <button onClick={() => supabase!.auth.signOut()}>Se déconnecter</button>
            <button onClick={onExit}>Retour à la carte</button>
          </div>
        </div>
      </div>
    )
  }
  return <>{children}</>
}

function Login({ onExit }: { onExit: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    const res =
      mode === 'login'
        ? await supabase!.auth.signInWithPassword({ email, password })
        : await supabase!.auth.signUp({ email, password, options: { emailRedirectTo: location.href } })
    setBusy(false)
    if (res.error) setMsg(traduire(res.error.message))
    else if (mode === 'signup' && !res.data.session) setMsg('Compte créé. Ouvre le courriel de confirmation, puis reviens te connecter ici.')
  }

  return (
    <div className="gate">
      <form className="gate-card" onSubmit={submit}>
        <h2>🎄 Accès organisateur</h2>
        <label>Courriel<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Mot de passe<input type="password" required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {msg && <p className="gate-msg">{msg}</p>}
        <button className="gate-main" disabled={busy}>{mode === 'login' ? 'Se connecter' : 'Créer mon compte'}</button>
        <div className="gate-row">
          <button type="button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
            {mode === 'login' ? 'Première fois ? Créer un compte' : "J'ai déjà un compte"}
          </button>
          <button type="button" onClick={onExit}>Retour à la carte</button>
        </div>
        <p className="gate-note">Le tout premier compte créé devient administrateur.</p>
      </form>
    </div>
  )
}

function traduire(m: string) {
  if (/invalid login/i.test(m)) return 'Courriel ou mot de passe incorrect.'
  if (/not confirmed/i.test(m)) return "Ton courriel n'est pas encore confirmé : ouvre le lien reçu par courriel."
  if (/already registered/i.test(m)) return 'Ce courriel a déjà un compte : connecte-toi.'
  if (/password/i.test(m)) return 'Le mot de passe doit faire au moins 8 caractères.'
  return m
}
