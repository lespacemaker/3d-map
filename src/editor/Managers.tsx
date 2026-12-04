import { useEffect, useState } from 'react'
import { grantAccess, listAccess, revokeAccess, type Access } from '../lib/workshops'

/** Qui peut modifier la fiche de cet atelier (espace #atelier). */
export default function Managers({ workshopId }: { workshopId: string }) {
  const [rows, setRows] = useState<Access[] | null>(null)
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = () =>
    listAccess()
      .then((a) => setRows(a.filter((r) => r.workshopId === workshopId)))
      .catch((e) => setMsg(e.message))
  useEffect(() => {
    setRows(null)
    setMsg(null)
    load()
  }, [workshopId])

  const add = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setMsg('Courriel invalide.')
    setBusy(true)
    setMsg(null)
    try {
      const r = await grantAccess(workshopId, email)
      setMsg(r === 'invité' ? "Pas encore de compte : l'accès s'activera quand cette personne s'inscrira dans « Mon atelier »." : 'Accès donné.')
      setEmail('')
      await load()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e))
    }
    setBusy(false)
  }
  const remove = async (mail: string) => {
    setBusy(true)
    try {
      await revokeAccess(workshopId, mail)
      await load()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e))
    }
    setBusy(false)
  }

  return (
    <div className="ed-managers">
      <h3>Gérants de l'atelier</h3>
      {rows === null && !msg && <p className="ed-muted">Chargement…</p>}
      {rows?.length === 0 && <p className="ed-muted">Personne pour l'instant.</p>}
      {rows?.map((r) => (
        <div key={r.email} className="ed-manager">
          <span>{r.email}{r.pending && <em> · invitation</em>}</span>
          <button type="button" disabled={busy} onClick={() => remove(r.email)} aria-label={`Retirer ${r.email}`}>×</button>
        </div>
      ))}
      <div className="ed-manager-add">
        <input type="email" value={email} placeholder="courriel du gérant" onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())} />
        <button type="button" disabled={busy || !email} onClick={add}>Ajouter</button>
      </div>
      {msg && <p className="ed-muted">{msg}</p>}
      <p className="ed-muted">Le gérant se connecte via « 🎨 Mon atelier » pour ajouter ses photos et sa présentation.</p>
    </div>
  )
}
