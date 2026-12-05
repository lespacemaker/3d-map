import { useState } from 'react'
import { supabase } from '../lib/supabase'

/** Bouton « Un commentaire ? » : envoie un retour dans Supabase (table feedback, lue par les admins). */
export default function Feedback({ context, raised }: { context: string; raised?: boolean }) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [trap, setTrap] = useState('') // champ invisible : les robots le remplissent
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (trap) return setState('sent')
    if (!supabase) return setState('error')
    setState('sending')
    const r = await supabase.from('feedback').insert({ message: message.trim(), email: email.trim() || null, context: context.slice(0, 300) })
    if (r.error) return setState('error')
    setState('sent')
    setMessage('')
    setEmail('')
  }

  return (
    <>
      <button className={`feedback-btn${raised ? ' above-legend' : ''}`} onClick={() => { setOpen(true); setState('idle') }}>💬 Un commentaire ?</button>
      {open && (
        <div className="feedback-back" onClick={() => setOpen(false)}>
          <form className="gate-card feedback-card" onClick={(e) => e.stopPropagation()} onSubmit={send}>
            <button type="button" className="panel-close" aria-label="Fermer" onClick={() => setOpen(false)}>×</button>
            <h2>💬 Ton avis</h2>
            {state === 'sent' ? (
              <>
                <p>Merci ! Ton message a bien été envoyé à l'équipe. 🎄</p>
                <button type="button" className="gate-main" onClick={() => setOpen(false)}>Fermer</button>
              </>
            ) : (
              <>
                <p className="gate-note">Une erreur sur la carte, un atelier manquant, une idée ? Dis-le-nous.</p>
                <label>Message<textarea required minLength={3} maxLength={2000} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} /></label>
                <label>Courriel (facultatif, pour te répondre)<input type="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
                <input className="feedback-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} />
                {state === 'error' && <p className="gate-msg">L'envoi n'a pas marché. Réessaie, ou écris à info@lespacemaker.com.</p>}
                <button className="gate-main" disabled={state === 'sending' || message.trim().length < 3}>{state === 'sending' ? 'Envoi…' : 'Envoyer'}</button>
              </>
            )}
          </form>
        </div>
      )}
    </>
  )
}
