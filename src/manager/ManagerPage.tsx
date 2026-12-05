import { useEffect, useState } from 'react'
import { IDP, supabase } from '../lib/supabase'
import { Login, NewPassword, useRole, useSession, Waiting } from '../auth/auth'
import MultiSelect from '../components/MultiSelect'
import { useOptions } from '../lib/options'
import { addPhoto, loadWorkshops, removePhoto, saveWorkshop, updatePhotos, type WorkshopCard } from '../lib/workshops'

const MAX_PHOTOS = 12

/** Espace gérant (#atelier) : chaque gérant modifie la fiche et les photos des ateliers qu'on lui a confiés. */
export default function ManagerPage({ onExit }: { onExit: () => void }) {
  const { session, recovery, doneRecovery } = useSession()
  const role = useRole(session)
  const [list, setList] = useState<WorkshopCard[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [current, setCurrent] = useState<string | null>(null)

  const reload = async () => {
    if (!session) return
    try {
      const l = await loadWorkshops(session.user.id, role === 'admin')
      setList(l)
      setCurrent((c) => (c && l.some((w) => w.id === c) ? c : l[0]?.id ?? null))
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }
  useEffect(() => {
    if (session && role !== undefined) reload()
  }, [session?.user.id, role])

  if (!supabase) return <Waiting text="L'espace atelier n'est pas disponible avec les données de démo." />
  if (recovery && session) return <NewPassword onDone={doneRecovery} />
  if (session === undefined || (session && role === undefined)) return <Waiting />
  if (!session)
    return (
      <Login
        title="🎨 Espace atelier"
        note={IDP.provider ? `Connecte-toi avec ton compte ${IDP.name} : si son courriel est celui donné aux organisateurs, ton atelier y est relié automatiquement.` : "Crée ton compte avec le courriel que tu as donné aux organisateurs : ton atelier y sera relié automatiquement."}
        onExit={onExit}
      />
    )

  const w = list?.find((x) => x.id === current)
  return (
    <div className="mw">
      <header className="mw-top">
        <div>
          <div className="mw-title">🎨 Espace atelier</div>
          <div className="mw-sub">{session.user.email}{role === 'admin' && ' · organisateur (tous les ateliers)'}</div>
        </div>
        <div className="mw-actions">
          {role === 'admin' && <a href="#organisateur">✏️ Éditeur du plan</a>}
          <button onClick={onExit}>Voir la carte</button>
          <button onClick={() => supabase!.auth.signOut()}>Se déconnecter</button>
        </div>
      </header>
      <main className="mw-main">
        {err && <p className="gate-msg">{err}</p>}
        {!list && !err && <p>Chargement…</p>}
        {list && list.length === 0 && (
          <div className="mw-empty">
            <h2>Aucun atelier relié à ton compte</h2>
            <p>
              Les organisateurs doivent ajouter ton courriel (<strong>{session.user.email}</strong>) à la fiche de ton atelier.
              Dès que c'est fait, recharge cette page.
            </p>
          </div>
        )}
        {list && list.length > 1 && (
          <select className="mw-pick" value={current ?? ''} onChange={(e) => setCurrent(e.target.value)}>
            {list.map((x) => <option key={x.id} value={x.id}>{x.name}{x.place ? ` — ${x.place}` : ''}</option>)}
          </select>
        )}
        {w && <CardEditor key={w.id} card={w} onChanged={reload} />}
      </main>
    </div>
  )
}

function CardEditor({ card, onChanged }: { card: WorkshopCard; onChanged: () => Promise<void> }) {
  const [f, setF] = useState(card)
  const opts = useOptions()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => setF((old) => ({ ...old, photos: card.photos.map((p) => old.photos.find((o) => o.id === p.id) ?? p) })), [card.photos])

  const set = (patch: Partial<WorkshopCard>) => setF({ ...f, ...patch })
  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
      setMsg({ ok: true, text: ok })
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : String(e) })
    }
    setBusy(false)
  }
  const save = () =>
    run(async () => {
      await saveWorkshop(f)
      await updatePhotos(f.photos.map((p, i) => ({ id: p.id, caption: p.caption, position: i })))
      await onChanged()
    }, '✓ Fiche enregistrée. Elle apparaît sur la carte au prochain chargement.')

  const upload = (files: FileList | null) => {
    if (!files?.length) return
    const room = MAX_PHOTOS - f.photos.length
    const list = Array.from(files).slice(0, Math.max(0, room))
    run(async () => {
      for (const [i, file] of list.entries()) await addPhoto(card.id, file, f.photos.length + i)
      await onChanged()
    }, list.length < files.length ? `Photos ajoutées (maximum ${MAX_PHOTOS}).` : '✓ Photos ajoutées.')
  }
  const move = (i: number, d: number) => {
    const p = [...f.photos]
    const [x] = p.splice(i, 1)
    p.splice(i + d, 0, x)
    set({ photos: p })
  }

  return (
    <form className="mw-card" onSubmit={(e) => { e.preventDefault(); save() }}>
      {card.place && <div className="mw-place">📍 {card.place}</div>}
      <label>Nom de l'atelier<input required value={f.name} onChange={(e) => set({ name: e.target.value })} /></label>
      <div className="mw-grid">
        <MultiSelect label="Spécialités" options={opts.specialties} value={f.specialties} placeholder="Ajouter une spécialité…" onChange={(v) => set({ specialties: v })} />
        <MultiSelect label="Fait partie des ateliers" options={opts.shared.map((a) => a.name)} value={f.memberships} placeholder="Ajouter un atelier…" onChange={(v) => set({ memberships: v })} />
      </div>
      <label>Présentation<textarea rows={5} value={f.description} placeholder="Ce que vous fabriquez, vos cours, vos heures d'ouverture…" onChange={(e) => set({ description: e.target.value })} /></label>
      <div className="mw-grid">
        <label>Site web<input value={f.website} placeholder="www.monatelier.com" onChange={(e) => set({ website: e.target.value })} /></label>
        <label>Instagram<input value={f.instagram} placeholder="@monatelier" onChange={(e) => set({ instagram: e.target.value })} /></label>
      </div>

      <h3>Photos ({f.photos.length}/{MAX_PHOTOS})</h3>
      <div className="mw-photos">
        {f.photos.map((p, i) => (
          <figure key={p.id}>
            <img src={p.url} alt={p.caption || f.name} loading="lazy" />
            <input value={p.caption} placeholder="Légende" onChange={(e) => set({ photos: f.photos.map((x) => (x.id === p.id ? { ...x, caption: e.target.value } : x)) })} />
            <div className="mw-photo-tools">
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Avancer">←</button>
              <button type="button" disabled={i === f.photos.length - 1} onClick={() => move(i, 1)} aria-label="Reculer">→</button>
              <button type="button" disabled={busy} onClick={() => run(async () => { await removePhoto(p); await onChanged() }, 'Photo supprimée.')} aria-label="Supprimer">🗑</button>
            </div>
          </figure>
        ))}
        {f.photos.length < MAX_PHOTOS && (
          <label className="ed-file mw-add">
            {busy ? 'Envoi…' : '＋ Ajouter des photos'}
            <input type="file" accept="image/*" multiple disabled={busy} onChange={(e) => { upload(e.target.files); e.target.value = '' }} />
          </label>
        )}
      </div>
      <p className="ed-muted">La première photo sert de vignette. Les photos sont réduites automatiquement avant l'envoi.</p>

      {msg && <p className={msg.ok ? 'mw-ok' : 'gate-msg'}>{msg.text}</p>}
      <button className="gate-main" disabled={busy}>Enregistrer la fiche</button>
    </form>
  )
}
