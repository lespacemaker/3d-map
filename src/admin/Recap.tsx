import { useEffect, useMemo, useState } from 'react'
import { IDP, supabase } from '../lib/supabase'
import { addOption, removeOption, setOptionZone, useOptions } from '../lib/options'
import { grantAccess, listAccess, loadWorkshops, revokeAccess, type Access, type WorkshopCard } from '../lib/workshops'

interface Login { id: string; providers: string[]; last_sign_in_at: string | null }
interface Profile { id: string; email: string; role: 'admin' | 'manager'; created_at: string }

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Récapitulatif organisateur (#recap) : ateliers, gérants, inscription, comptes et rôles. */
export default function Recap({ userId }: { userId: string }) {
  const [rows, setRows] = useState<WorkshopCard[] | null>(null)
  const [access, setAccess] = useState<Access[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<'all' | 'none' | 'pending' | 'ok'>('all')
  const [tab, setTab] = useState<'ateliers' | 'comptes' | 'retours' | 'listes'>('ateliers')

  const load = async () => {
    try {
      const [w, a, p] = await Promise.all([
        loadWorkshops(userId, true),
        listAccess(),
        supabase!.from('profiles').select('id, email, role, created_at').order('created_at'),
      ])
      if (p.error) throw new Error(p.error.message)
      setRows(w.sort((x, y) => (x.code || 'zzz' + x.name).localeCompare(y.code || 'zzz' + y.name, 'fr')))
      setAccess(a)
      setProfiles(p.data as Profile[])
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e))
    }
  }
  useEffect(() => { load() }, [])

  const byWorkshop = useMemo(() => {
    const m = new Map<string, Access[]>()
    for (const a of access) m.set(a.workshopId, [...(m.get(a.workshopId) ?? []), a])
    return m
  }, [access])
  const status = (w: WorkshopCard) => {
    const a = byWorkshop.get(w.id) ?? []
    return a.some((x) => !x.pending) ? 'ok' : a.length ? 'pending' : 'none'
  }
  const shown = (rows ?? []).filter((w) => {
    if (filter !== 'all' && status(w) !== filter) return false
    const n = norm(q.trim())
    return !n || [w.code, w.name, w.place, w.specialties.join(' '), ...(byWorkshop.get(w.id) ?? []).map((a) => a.email)].some((v) => v && norm(v).includes(n))
  })
  const count = (s: string) => (rows ?? []).filter((w) => status(w) === s).length

  const exportCsv = () => {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`
    const lines = [['Local', 'Emplacement', 'Atelier', 'Spécialités', 'Ateliers partagés', 'Gérants inscrits', 'Invitations en attente', 'Photos', 'Présentation'].map(esc).join(',')]
    for (const w of rows ?? []) {
      const a = byWorkshop.get(w.id) ?? []
      lines.push([w.code, w.place, w.name, w.specialties.join(' · '), w.memberships.join(' · '),
        a.filter((x) => !x.pending).map((x) => x.email).join(' '), a.filter((x) => x.pending).map((x) => x.email).join(' '),
        String(w.photos.length), w.description ? 'oui' : 'non'].map(esc).join(','))
    }
    const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'ateliers-lespacemaker.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="mw">
      <header className="mw-top">
        <div>
          <div className="mw-title">📋 Récapitulatif</div>
          <div className="mw-sub">Ateliers, gérants et comptes</div>
        </div>
        <div className="mw-actions">
          <a href="#organisateur">✏️ Éditeur du plan</a>
          <a href="#atelier">🎨 Fiches des ateliers</a>
          <a href="#">Voir la carte</a>
        </div>
      </header>
      <main className="mw-main rc-main">
        {err && <p className="gate-msg">{err}</p>}
        <div className="rc-tabs">
          <button className={tab === 'ateliers' ? 'on' : ''} onClick={() => setTab('ateliers')}>Ateliers ({rows?.length ?? '…'})</button>
          <button className={tab === 'comptes' ? 'on' : ''} onClick={() => setTab('comptes')}>Comptes et admins ({profiles.length})</button>
          <button className={tab === 'listes' ? 'on' : ''} onClick={() => setTab('listes')}>Listes de choix</button>
          <button className={tab === 'retours' ? 'on' : ''} onClick={() => setTab('retours')}>Retours</button>
        </div>

        {tab === 'ateliers' && (
          <>
            <div className="rc-bar">
              <input type="search" placeholder="Chercher un atelier, un local, un courriel…" value={q} onChange={(e) => setQ(e.target.value)} />
              <div className="rc-filters">
                {([['all', 'Tous', rows?.length ?? 0], ['ok', 'Gérant inscrit', count('ok')], ['pending', 'Invitation en attente', count('pending')], ['none', 'Sans gérant', count('none')]] as const).map(([k, l, n]) => (
                  <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l} · {n}</button>
                ))}
              </div>
              <button className="rc-export" onClick={exportCsv} disabled={!rows}>Exporter (CSV)</button>
            </div>
            {!rows && !err && <p>Chargement…</p>}
            {rows && (
              <div className="rc-scroll">
                <table className="rc-table">
                  <thead>
                    <tr><th>Local</th><th>Atelier</th><th>Spécialités</th><th>Gérants</th><th>Fiche</th></tr>
                  </thead>
                  <tbody>
                    {shown.map((w) => <Row key={w.id} w={w} access={byWorkshop.get(w.id) ?? []} onChanged={load} />)}
                  </tbody>
                </table>
                {shown.length === 0 && <p className="ed-muted">Aucun atelier ne correspond.</p>}
              </div>
            )}
          </>
        )}

        {tab === 'retours' && <Feedbacks />}
        {tab === 'listes' && <Lists />}
        {tab === 'comptes' && <Accounts profiles={profiles} me={userId} access={access} rows={rows ?? []} onChanged={load} />}
      </main>
    </div>
  )
}

function Row({ w, access, onChanged }: { w: WorkshopCard; access: Access[]; onChanged: () => Promise<void> }) {
  const [adding, setAdding] = useState(false)
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const add = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setMsg('Courriel invalide.')
    try {
      await grantAccess(w.id, email)
      setEmail('')
      setAdding(false)
      setMsg(null)
      await onChanged()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e))
    }
  }
  const remove = async (mail: string) => {
    try {
      await revokeAccess(w.id, mail)
      await onChanged()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e))
    }
  }
  return (
    <tr>
      <td><strong>{w.code || '—'}</strong><div className="rc-place">{w.place.split(' · ').slice(-1)[0]}</div></td>
      <td>{w.name}</td>
      <td className="rc-small">{w.specialties.join(', ') || w.type}</td>
      <td>
        {access.length === 0 && <span className="rc-badge rc-none">Aucun</span>}
        {access.map((a) => (
          <div key={a.email} className="rc-person">
            <span className={`rc-badge ${a.pending ? 'rc-pending' : 'rc-ok'}`}>{a.pending ? 'Invité' : 'Inscrit'}</span>
            <span className="rc-email">{a.email}</span>
            <button aria-label={`Retirer ${a.email}`} onClick={() => remove(a.email)}>×</button>
          </div>
        ))}
        {adding ? (
          <div className="rc-add">
            <input type="email" autoFocus placeholder="courriel" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
            <button onClick={add}>OK</button>
            <button onClick={() => { setAdding(false); setMsg(null) }}>Annuler</button>
          </div>
        ) : (
          <button className="rc-link" onClick={() => setAdding(true)}>+ gérant</button>
        )}
        {msg && <div className="rc-msg">{msg}</div>}
      </td>
      <td className="rc-small">
        {w.photos.length} photo{w.photos.length > 1 ? 's' : ''}
        <br />
        {w.description ? 'Présentation ✓' : <span className="rc-muted">Pas de présentation</span>}
      </td>
    </tr>
  )
}

function Accounts({ profiles, me, access, rows, onChanged }: { profiles: Profile[]; me: string; access: Access[]; rows: WorkshopCard[]; onChanged: () => Promise<void> }) {
  const [msg, setMsg] = useState<string | null>(null)
  const admins = profiles.filter((p) => p.role === 'admin').length
  const setRole = async (p: Profile, role: Profile['role']) => {
    if (role === 'manager' && admins <= 1) return setMsg('Il faut garder au moins un admin.')
    const r = await supabase!.from('profiles').update({ role }).eq('id', p.id).select('id')
    if (r.error || !r.data?.length) return setMsg(r.error?.message ?? 'Changement refusé.')
    setMsg(null)
    await onChanged()
  }
  const [logins, setLogins] = useState<Map<string, Login> | null>(null)
  const [loginsMsg, setLoginsMsg] = useState<string | null>(null)
  useEffect(() => {
    if (!IDP.provider) return
    supabase!.rpc('account_logins').then((r) => {
      if (r.error) return setLoginsMsg(/account_logins/.test(r.error.message) ? "Lance le script migrations/0014_authentik.sql dans Supabase pour voir quels comptes sont liés à " + IDP.name + '.' : r.error.message)
      setLogins(new Map((r.data as Login[]).map((l) => [l.id, l])))
    })
  }, [profiles])
  const linked = (p: Profile) => !!logins?.get(p.id)?.providers.some((x) => x === IDP.provider || x === IDP.provider.replace(/^custom:/, ''))
  const unlinked = logins ? profiles.filter((p) => !linked(p)) : []
  const names = (email: string) =>
    access.filter((a) => !a.pending && a.email.toLowerCase() === email.toLowerCase()).map((a) => rows.find((w) => w.id === a.workshopId)?.name ?? a.workshopId)
  return (
    <div className="rc-scroll">
      <InviteAdmin onChanged={onChanged} />
      {msg && <p className="gate-msg">{msg}</p>}
      {loginsMsg && <p className="rc-note">{loginsMsg}</p>}
      {logins && (
        <p className="rc-note">
          {unlinked.length === 0
            ? `Tous les comptes sont liés à ${IDP.name}.`
            : `${profiles.length - unlinked.length} compte${profiles.length - unlinked.length > 1 ? 's' : ''} sur ${profiles.length} lié${profiles.length - unlinked.length > 1 ? 's' : ''} à ${IDP.name}. ` +
              `Les autres ne se sont pas encore connectés avec ${IDP.name}, ou leur courriel ${IDP.name} est différent : il faut le même courriel des deux côtés.`}
        </p>
      )}
      <table className="rc-table">
        <thead><tr><th>Courriel</th><th>Rôle</th><th>Ateliers gérés</th>{logins && <th>{IDP.name}</th>}<th>Inscrit le</th></tr></thead>
        <tbody>
          {profiles.map((p) => (
            <tr key={p.id}>
              <td>{p.email}{p.id === me && <em className="rc-muted"> (toi)</em>}</td>
              <td>
                <select value={p.role} onChange={(e) => setRole(p, e.target.value as Profile['role'])}>
                  <option value="admin">Admin</option>
                  <option value="manager">Gérant</option>
                </select>
              </td>
              <td className="rc-small">{names(p.email).join(', ') || <span className="rc-muted">—</span>}</td>
              {logins && (
                <td>{linked(p) ? <span className="rc-badge rc-ok">Lié</span> : <span className="rc-badge rc-pending">Pas encore</span>}</td>
              )}
              <td className="rc-small">{new Date(p.created_at).toLocaleDateString('fr-CA')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const SITE = () => location.origin + location.pathname

function InviteAdmin({ onChanged }: { onChanged: () => Promise<void> }) {
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState<{ email: string; created_at: string }[]>([])
  const [msg, setMsg] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const loadPending = async () => {
    const r = await supabase!.from('admin_invites').select('email, created_at').order('created_at')
    if (r.error) setMsg(/admin_invites/.test(r.error.message) ? "Lance d'abord le script admins.sql dans Supabase." : r.error.message)
    else setPending(r.data)
  }
  useEffect(() => { loadPending() }, [])

  const message = (mail: string) =>
    `Bonjour ! Je t'ai ajouté·e comme organisateur·rice de la carte des ateliers LESPACEMAKER.\n` +
    (IDP.provider
      ? `Va sur ${SITE()}#organisateur et clique sur « Se connecter avec ${IDP.name} », avec le compte ${IDP.name} de l'adresse ${mail}.\n` +
        `Tu auras accès à l'éditeur et au récapitulatif (${SITE()}#recap).`
      : `Va sur ${SITE()}#organisateur, clique sur « Première fois ? Créer un compte » et utilise cette adresse : ${mail}\n` +
        `Si tu as déjà un compte, connecte-toi simplement : tu as maintenant accès à l'éditeur et au récapitulatif (${SITE()}#recap).`)

  const invite = async () => {
    const mail = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(mail)) return setMsg('Courriel invalide.')
    const r = await supabase!.rpc('invite_admin', { mail })
    if (r.error) return setMsg(/invite_admin/.test(r.error.message) ? "Lance d'abord le script admins.sql dans Supabase." : r.error.message)
    setMsg(r.data === 'promu' ? `${mail} avait déjà un compte : c'est maintenant un admin.` : `Invitation enregistrée : ${mail} deviendra admin à sa première connexion.`)
    setCopied(false)
    setLast(mail)
    setEmail('')
    await Promise.all([loadPending(), onChanged()])
  }
  const [last, setLast] = useState<string | null>(null)
  const copy = async (mail: string) => {
    await navigator.clipboard.writeText(message(mail))
    setCopied(true)
  }
  const cancel = async (mail: string) => {
    const r = await supabase!.from('admin_invites').delete().eq('email', mail)
    if (r.error) return setMsg(r.error.message)
    await loadPending()
  }

  return (
    <div className="rc-invite">
      <h3>Inviter un admin</h3>
      <div className="rc-add">
        <input type="email" placeholder="courriel de la personne" value={email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && invite()} />
        <button className="rc-export" onClick={invite} disabled={!email}>Inviter</button>
      </div>
      {msg && <p className="rc-note">{msg}</p>}
      {last && (
        <div className="rc-mail">
          <pre>{message(last)}</pre>
          <button onClick={() => copy(last)}>{copied ? '✓ Copié' : 'Copier le message à envoyer'}</button>
        </div>
      )}
      {pending.length > 0 && (
        <div>
          <strong className="rc-small">Invitations en attente</strong>
          {pending.map((p) => (
            <div key={p.email} className="rc-person">
              <span className="rc-badge rc-pending">Invité admin</span>
              <span className="rc-email">{p.email}</span>
              <button className="rc-link" onClick={() => { setLast(p.email); setCopied(false) }}>message</button>
              <button aria-label={`Annuler ${p.email}`} onClick={() => cancel(p.email)}>×</button>
            </div>
          ))}
        </div>
      )}
      <p className="ed-muted">Le site n'envoie pas de courriel lui-même : copie le message et envoie-le à la personne. Tu peux aussi passer en admin un compte déjà inscrit avec le menu « Rôle » ci-dessous.</p>
    </div>
  )
}

interface FeedbackRow { id: string; message: string; email: string | null; context: string | null; done: boolean; created_at: string }

function Feedbacks() {
  const [rows, setRows] = useState<FeedbackRow[] | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [showDone, setShowDone] = useState(false)
  const load = async () => {
    const r = await supabase!.from('feedback').select('*').order('created_at', { ascending: false })
    if (r.error) setMsg(/feedback/.test(r.error.message) ? "Lance d'abord le script retours.sql dans Supabase." : r.error.message)
    else setRows(r.data as FeedbackRow[])
  }
  useEffect(() => { load() }, [])
  const toggle = async (f: FeedbackRow) => {
    const r = await supabase!.from('feedback').update({ done: !f.done }).eq('id', f.id)
    if (r.error) return setMsg(r.error.message)
    load()
  }
  const remove = async (f: FeedbackRow) => {
    const r = await supabase!.from('feedback').delete().eq('id', f.id)
    if (r.error) return setMsg(r.error.message)
    load()
  }
  const shown = (rows ?? []).filter((f) => showDone || !f.done)
  const doneCount = (rows ?? []).filter((f) => f.done).length
  return (
    <div className="rc-scroll">
      {msg && <p className="gate-msg">{msg}</p>}
      <div className="rc-filters" style={{ padding: 8 }}>
        <button className={!showDone ? 'on' : ''} onClick={() => setShowDone(false)}>À traiter · {(rows?.length ?? 0) - doneCount}</button>
        <button className={showDone ? 'on' : ''} onClick={() => setShowDone(true)}>Tous · {rows?.length ?? 0}</button>
      </div>
      {rows && shown.length === 0 && <p className="ed-muted" style={{ padding: 8 }}>Aucun retour pour l'instant.</p>}
      {shown.map((f) => (
        <div key={f.id} className={`fb-item${f.done ? ' fb-done' : ''}`}>
          <div className="fb-meta">
            {new Date(f.created_at).toLocaleString('fr-CA', { dateStyle: 'medium', timeStyle: 'short' })}
            {f.context && <> · {f.context}</>}
            {f.email && <> · <a href={`mailto:${f.email}`}>{f.email}</a></>}
          </div>
          <p>{f.message}</p>
          <div className="fb-actions">
            <button onClick={() => toggle(f)}>{f.done ? 'Remettre à traiter' : '✓ Traité'}</button>
            <button onClick={() => remove(f)}>Supprimer</button>
          </div>
        </div>
      ))}
    </div>
  )
}

function Lists() {
  const { specialties, shared } = useOptions()
  const [zones, setZones] = useState<{ id: string; code: string | null; label: string }[]>([])
  const [spec, setSpec] = useState('')
  const [sh, setSh] = useState('')
  const [shZone, setShZone] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    supabase!.from('zones').select('id, code, label').in('category', ['atelier', 'commun']).order('code')
      .then(({ data }) => setZones(data ?? []))
  }, [])
  const run = async (fn: () => Promise<void>) => {
    setMsg(null)
    try { await fn() } catch (e) { setMsg(e instanceof Error ? e.message : String(e)) }
  }
  const zoneName = (z: { code: string | null; label: string }) => (z.code ? `${z.code} · ${z.label}` : z.label)
  return (
    <div className="rc-scroll rc-lists">
      {msg && <p className="gate-msg">{msg}</p>}
      <section>
        <h3>Spécialités ({specialties.length})</h3>
        <p className="ed-muted">Proposées dans les fiches (éditeur et « Mon atelier »). Retirer une option ne l'enlève pas des fiches qui l'ont déjà.</p>
        <div className="chips">
          {specialties.map((s) => (
            <span key={s} className="chip">{s}<button aria-label={`Retirer ${s}`} onClick={() => run(() => removeOption('specialty', s))}>×</button></span>
          ))}
        </div>
        <form className="rc-add" onSubmit={(e) => { e.preventDefault(); const v = spec.trim(); if (v) run(async () => { await addOption('specialty', v); setSpec('') }) }}>
          <input placeholder="Nouvelle spécialité" maxLength={60} value={spec} onChange={(e) => setSpec(e.target.value)} />
          <button disabled={!spec.trim() || specialties.includes(spec.trim())}>Ajouter</button>
        </form>
      </section>
      <section>
        <h3>Ateliers partagés ({shared.length})</h3>
        <p className="ed-muted">Choix de « Fait partie des ateliers ». Le local indiqué sert de lien depuis la fiche d'un atelier.</p>
        {shared.map((a) => (
          <div key={a.name} className="rc-shared">
            <strong>{a.name}</strong>
            <select value={a.zoneId ?? ''} onChange={(e) => run(() => setOptionZone(a.name, e.target.value || null))}>
              <option value="">— aucun local —</option>
              {zones.map((z) => <option key={z.id} value={z.id}>{zoneName(z)}</option>)}
            </select>
            <button aria-label={`Retirer ${a.name}`} onClick={() => run(() => removeOption('shared', a.name))}>×</button>
          </div>
        ))}
        <form className="rc-add" onSubmit={(e) => { e.preventDefault(); const v = sh.trim(); if (v) run(async () => { await addOption('shared', v, shZone || null); setSh(''); setShZone('') }) }}>
          <input placeholder="Nouvel atelier partagé" maxLength={60} value={sh} onChange={(e) => setSh(e.target.value)} />
          <select value={shZone} onChange={(e) => setShZone(e.target.value)}>
            <option value="">— local —</option>
            {zones.map((z) => <option key={z.id} value={z.id}>{zoneName(z)}</option>)}
          </select>
          <button disabled={!sh.trim() || shared.some((a) => a.name === sh.trim())}>Ajouter</button>
        </form>
      </section>
    </div>
  )
}
