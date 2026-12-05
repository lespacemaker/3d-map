import type { ReactNode } from 'react'
import { IDP, supabase } from '../lib/supabase'
import { Login, NewPassword, useRole, useSession, Waiting } from '../auth/auth'

/** Réserve l'éditeur aux administrateurs (le premier compte créé devient admin). */
type Children = ReactNode | ((userId: string | null) => ReactNode)

export default function AdminGate({ children, onExit, enabled }: { children: Children; onExit: () => void; enabled: boolean }) {
  const render = (uid: string | null) => (typeof children === 'function' ? children(uid) : children)
  const { session, recovery, doneRecovery } = useSession()
  const role = useRole(session)

  if (!supabase || !enabled) return <>{render(null)}</>
  if (recovery && session) return <NewPassword onDone={doneRecovery} />
  if (session === undefined || (session && role === undefined)) return <Waiting />
  if (!session) return <Login title="🎄 Accès organisateur" note={IDP.provider ? `Connecte-toi avec ton compte ${IDP.name}. Il faut avoir été invité·e par un organisateur.` : "Le tout premier compte créé devient administrateur."} onExit={onExit} />
  if (role !== 'admin') {
    return (
      <div className="gate">
        <div className="gate-card">
          <h2>Accès organisateur</h2>
          <p>Ton compte ({session.user.email}) n'est pas organisateur. Pour modifier la fiche de ton atelier, passe par l'espace atelier.</p>
          <a className="gate-main gate-link" href="#atelier">Aller à mon atelier</a>
          <div className="gate-row">
            <button onClick={() => supabase!.auth.signOut()}>Se déconnecter</button>
            <button onClick={onExit}>Retour à la carte</button>
          </div>
        </div>
      </div>
    )
  }
  return <>{render(session.user.id)}</>
}
