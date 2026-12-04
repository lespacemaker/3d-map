import { useEffect, useState } from 'react'
import type { Floor } from '../types'
import { activatePlan, fitRect, listVersions, readAspect, saveRect, uploadPlan, type PlanVersion, type Rect } from '../lib/plans'
import { setFloor } from '../lib/store'
import { supabase } from '../lib/supabase'

interface Props {
  floor: Floor
  /** Calage en cours, affiché en direct dans l'éditeur */
  rect: Rect
  onRect: (r: Rect) => void
}

/** Plan de l'étage : envoyer un nouveau plan, le caler sur les murs, revenir à une ancienne version. */
export default function PlanPanel({ floor, rect, onRect }: Props) {
  const [versions, setVersions] = useState<PlanVersion[]>([])
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const live = !!supabase && !!floor.planId

  const refresh = () => live && listVersions(floor.id).then(setVersions, (e) => setMsg(e.message))
  useEffect(() => { refresh() }, [floor.id, live]) // eslint-disable-line react-hooks/exhaustive-deps

  const apply = (v: { id?: string; url: string; aspect: number; rect: Rect }) =>
    setFloor({ ...floor, planUrl: v.url, aspect: v.aspect, planRect: v.rect, planId: v.id ?? floor.planId })

  const onFile = async (file?: File) => {
    if (!file) return
    setBusy(true)
    setMsg(null)
    try {
      if (live) {
        const v = await uploadPlan(floor.id, file, note)
        await activatePlan(v.id)
        apply(v)
        setNote('')
        setMsg('Nouveau plan en ligne. Cale-le sur les murs avec les réglages ci-dessous.')
        refresh()
      } else {
        // mode démo : aperçu local seulement
        const aspect = await readAspect(file)
        apply({ url: URL.createObjectURL(file), aspect, rect: fitRect(aspect) })
        setMsg("Aperçu seulement (mode démo) : le plan n'est pas enregistré.")
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  // réglages de calage : position du centre et largeur, hauteur liée au format de l'image
  const w = rect[2] - rect[0]
  const h = rect[3] - rect[1]
  const cx = (rect[0] + rect[2]) / 2
  const cy = (rect[1] + rect[3]) / 2
  const setCal = (ncx: number, ncy: number, nw: number) => {
    const nh = (h / w) * nw
    onRect([ncx - nw / 2, ncy - nh / 2, ncx + nw / 2, ncy + nh / 2])
  }
  const dirty = JSON.stringify(rect) !== JSON.stringify(floor.planRect ?? [0, 0, 1, 1])

  const saveCal = async () => {
    setBusy(true)
    try {
      if (live) await saveRect(floor.planId!, rect)
      setFloor({ ...floor, planRect: rect })
      setMsg(live ? 'Calage enregistré.' : 'Calage appliqué (aperçu).')
      refresh()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="ed-plan">
      <h3>Plan de l'étage</h3>
      <label className="ed-file">
        <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={(e) => onFile(e.target.files?.[0])} />
        {busy ? 'Envoi…' : '⬆ Envoyer un nouveau plan'}
      </label>
      {live && <input className="ed-note" placeholder="Note (ex. directive 12, janvier 2027)" value={note} onChange={(e) => setNote(e.target.value)} />}
      <p className="ed-muted">Image PNG, JPEG ou WebP. Pour un PDF, exporte d'abord la page en image.</p>

      <div className="ed-cal">
        <label>Gauche / droite<input type="range" min={-0.3} max={1.3} step={0.001} value={cx} onChange={(e) => setCal(+e.target.value, cy, w)} /></label>
        <label>Haut / bas<input type="range" min={-0.3} max={1.3} step={0.001} value={cy} onChange={(e) => setCal(cx, +e.target.value, w)} /></label>
        <label>Taille<input type="range" min={0.3} max={2} step={0.001} value={w} onChange={(e) => setCal(cx, cy, +e.target.value)} /></label>
        {dirty && (
          <div className="ed-confirm">
            <button className="ed-small" disabled={busy} onClick={saveCal}>Enregistrer le calage</button>
            <button className="ed-small" onClick={() => onRect(floor.planRect ?? [0, 0, 1, 1])}>Annuler</button>
          </div>
        )}
      </div>

      {versions.length > 0 && (
        <>
          <h3>Historique</h3>
          <ul className="ed-versions">
            {versions.map((v) => (
              <li key={v.id}>
                <span>{new Date(v.uploadedAt).toLocaleDateString('fr-CA')}{v.note ? ` · ${v.note}` : ''}</span>
                {v.isActive ? (
                  <strong>en ligne</strong>
                ) : (
                  <button className="ed-small" disabled={busy} onClick={async () => { setBusy(true); try { await activatePlan(v.id); apply(v); refresh() } catch (e) { setMsg(String(e)) } finally { setBusy(false) } }}>
                    Remettre
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {msg && <p className="gate-msg">{msg}</p>}
    </div>
  )
}
