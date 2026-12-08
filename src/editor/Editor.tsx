import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { MapData, Zone, ZoneCategory } from '../types'
import { centroid, contourId, FLOOR_GEOMETRY, FRAME_D, FRAME_W, type Pt } from '../data/building'
import { CATEGORY, POINT_CATEGORIES } from '../theme'
import {
  addWall, addZone, beginGesture, canRedo, canUndo, newId, redo, removeWall, removeZone, resetDraft, undo, updateWall, updateZone,
} from '../lib/store'
import { distToSegment, polylineLength, snapPoint, toM, toNorm } from './snap'
import { useSyncStatus } from '../lib/sync'
import { supabase } from '../lib/supabase'
import PlanPanel from './PlanPanel'
import { AddPoint, COORD_HELP, PointsTable } from './Points'
import Managers from './Managers'
import { byPriority } from '../lib/priority'
import MultiSelect from '../components/MultiSelect'
import { typeFrom } from '../data/options'
import { useOptions } from '../lib/options'
import type { Rect } from '../lib/plans'

type Tool = 'select' | 'wall' | 'zone' | 'corridor' | 'stairs' | 'exit' | 'firstaid' | 'toilets' | 'janitor' | 'void'
const AREA: Partial<Record<Tool, { label: string; category: ZoneCategory }>> = {
  zone: { label: 'Nouveau local', category: 'atelier' },
  corridor: { label: 'Corridor', category: 'corridor' },
  stairs: { label: 'Escalier', category: 'escalier' },
  void: { label: 'Vide', category: 'vide' },
}
/** Outils qui posent un repère d'un clic (carré de 90 cm) */
const POINT: Partial<Record<Tool, { label: string; category: ZoneCategory; prefix: string }>> = {
  exit: { label: 'Sortie de secours', category: 'sortie', prefix: 'sortie' },
  firstaid: { label: 'Premiers soins', category: 'secours', prefix: 'secours' },
  toilets: { label: 'Toilettes', category: 'toilettes', prefix: 'toilettes' },
  janitor: { label: 'Conciergerie', category: 'conciergerie', prefix: 'conciergerie' },
}
const isArea = (t: Tool) => t in AREA
type Selection = { kind: 'wall' | 'zone'; id: string } | null
type Drag =
  | { kind: 'pan'; x: number; y: number; tx: number; ty: number }
  | { kind: 'vertex'; target: 'wall' | 'zone'; id: string; index: number }
  | null

interface Props {
  data: MapData
  original: MapData
  onExit: () => void
}

const HELP: Record<Tool, string> = {
  select: 'Clique sur un mur (y compris le mur extérieur rouge du bâtiment) ou un local pour le choisir (reclique pour celui du dessous), puis glisse ses points. Glisse le fond pour te déplacer, molette pour zoomer.',
  wall: 'Clique pour poser les points du mur. Double-clic ou Entrée pour terminer, Échap pour annuler, Retour arrière pour enlever le dernier point.',
  firstaid: 'Clique là où se trouve la trousse ou le poste de premiers soins. Tu peux ensuite le déplacer ou le supprimer comme un local.',
  toilets: 'Clique là où se trouvent les toilettes pour y poser le logo.',
  janitor: 'Clique sur le local de conciergerie (brosses, produits de ménage) pour y poser le logo.',
  void: "Clique autour de l'ouverture (trémie, vide de la mezzanine). Sur la carte 3D, le plancher y est percé : on voit l'étage du dessous.",
  exit: 'Clique sur la porte pour placer une sortie de secours. Tu peux ensuite la déplacer ou la supprimer comme un local.',
  corridor: 'Clique autour du corridor. Reclique sur le premier point (ou Entrée) pour fermer le contour.',
  stairs: "Clique les 4 coins de l'escalier. Les marches suivent sa longueur ; ensuite, choisis « monte » ou « descend » et inverse le sens si besoin.",
  zone: "Clique autour du local. Reclique sur le premier point (ou Entrée) pour fermer le contour. Pour un atelier privé, dessine-le à l'intérieur d'une zone « Ateliers » : il apparaîtra dans sa liste.",
}

export default function Editor({ data, original, onExit }: Props) {
  const [floorId, setFloorId] = useState(data.floors[0]?.id ?? 'rdc')
  const [tool, setTool] = useState<Tool>('select')
  const [sel, setSel] = useState<Selection>(null)
  const [draft, setDraft] = useState<Pt[]>([]) // en mètres
  const [cursor, setCursor] = useState<{ p: Pt; hit: boolean } | null>(null)
  const [grid, setGrid] = useState(true)
  const [ortho, setOrtho] = useState(true)
  const [showPlan, setShowPlan] = useState(true)
  const [view, setView] = useState({ s: 1, tx: 0, ty: 0 })
  const [confirmReset, setConfirmReset] = useState(false)
  const [hoverPt, setHoverPt] = useState<Pt | null>(null)
  const sync = useSyncStatus()
  const drag = useRef<Drag>(null)
  const svg = useRef<SVGSVGElement>(null)
  const layer = useRef<SVGGElement>(null)

  const floor = data.floors.find((f) => f.id === floorId)
  const [rect, setRect] = useState<Rect>(floor?.planRect ?? [0, 0, 1, 1])
  useEffect(() => setRect(floor?.planRect ?? [0, 0, 1, 1]), [floor?.planRect, floorId])
  const walls = useMemo(() => data.walls.filter((w) => w.floorId === floorId), [data.walls, floorId])
  const zones = useMemo(() => data.zones.filter((z) => z.floorId === floorId), [data.zones, floorId])
  const selectedZone = sel?.kind === 'zone' ? zones.find((z) => z.id === sel.id) : undefined
  const selectedWall = sel?.kind === 'wall' ? walls.find((w) => w.id === sel.id) : undefined

  // taille d'un pixel écran en mètres (poignées et traits constants à l'écran)
  const [px, setPx] = useState(0.05)
  useEffect(() => {
    const el = svg.current
    if (!el) return
    const ro = new ResizeObserver(() => setPx(FRAME_W / el.clientWidth / view.s))
    ro.observe(el)
    setPx(FRAME_W / el.clientWidth / view.s)
    return () => ro.disconnect()
  }, [view.s])

  // ---------------------------------------------------------------- coordonnées
  const toLocal = useCallback((e: { clientX: number; clientY: number }): Pt => {
    const g = layer.current
    if (!g) return [0, 0]
    const m = g.getScreenCTM()
    if (!m) return [0, 0]
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    return [pt.x, pt.y]
  }, [])

  const snapTargets = useMemo(() => {
    const t: Pt[] = []
    walls.forEach((w) => w.points.forEach((p) => t.push(toM(p))))
    return t
  }, [walls])

  const snap = (p: Pt, alt: boolean) =>
    alt ? { p, hit: false } : snapPoint(p, { grid, ortho, targets: snapTargets, radius: 10 * px, prev: draft[draft.length - 1] })

  // ---------------------------------------------------------------- dessin
  const finishWall = useCallback(() => {
    const pts = dedupe(draft)
    if (pts.length >= 2) {
      const id = newId('mur')
      addWall({ id, floorId, points: pts.map(toNorm) })
      setSel({ kind: 'wall', id })
    }
    setDraft([])
  }, [draft, floorId])

  const finishZone = useCallback(() => {
    const pts = dedupe(draft)
    if (pts.length >= 3) {
      const polygon = pts.map(toNorm)
      const [x, y] = centroid(polygon)
      const id = newId('local')
      const kind = AREA[tool] ?? AREA.zone!
      addZone({ id, floorId, label: kind.label, category: kind.category, x, y, polygon })
      setSel({ kind: 'zone', id })
      setTool('select')
    }
    setDraft([])
  }, [draft, floorId, tool])

  // ---------------------------------------------------------------- clavier
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select')) return
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo() }
      else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo() }
      else if (e.key === 'Escape') { setDraft([]); setSel(null) }
      else if (e.key === 'Enter') { tool === 'wall' ? finishWall() : isArea(tool) ? finishZone() : null }
      else if (e.key === 'Backspace' && draft.length) { e.preventDefault(); setDraft((d) => d.slice(0, -1)) }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) {
        e.preventDefault()
        if (sel.kind === 'wall' && walls.find((w) => w.id === sel.id)?.contour) return
        sel.kind === 'wall' ? removeWall(sel.id) : removeZone(sel.id)
        setSel(null)
      }
      else if (e.key === 'v') setTool('select')
      else if (e.key === 'm') setTool('wall')
      else if (e.key === 'l') setTool('zone')
      else if (e.key === 'c' && !mod) setTool('corridor')
      else if (e.key === 'e' && !mod) setTool('stairs')
      else if (e.key === 'x' && !mod) setTool('exit')
      else if (e.key === 'p' && !mod) setTool('firstaid')
      else if (e.key === 't' && !mod) setTool('toilets')
      else if (e.key === 'k' && !mod) setTool('janitor')
      else if (e.key === 'o' && !mod) setTool('void')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tool, draft, sel, finishWall, finishZone])

  useEffect(() => { setDraft([]); setSel(null) }, [floorId])
  useEffect(() => { setDraft([]) }, [tool])
  useEffect(() => setHoverPt(null), [sel?.id, tool, floorId])

  // ---------------------------------------------------------------- souris
  const onWheel = (e: React.WheelEvent) => {
    const el = svg.current!
    const r = el.getBoundingClientRect()
    const k = Math.exp(-e.deltaY * 0.0015)
    const s = Math.min(12, Math.max(0.6, view.s * k))
    // garder le point sous la souris immobile (repère du viewBox)
    const vx = ((e.clientX - r.left) / r.width) * FRAME_W
    const vy = ((e.clientY - r.top) / r.height) * FRAME_D
    const f = s / view.s
    setView({ s, tx: vx - (vx - view.tx) * f, ty: vy - (vy - view.ty) * f })
  }

  const onDown = (e: React.PointerEvent) => {
    if (e.button === 2) return
    const p = toLocal(e)
    const point = POINT[tool]
    if (point) {
      const [cx, cy] = snap(p, e.altKey).p
      const h = 0.45 // carré de 90 cm autour du point (porte ou trousse)
      const polygon = ([[cx - h, cy - h], [cx + h, cy - h], [cx + h, cy + h], [cx - h, cy + h]] as Pt[]).map(toNorm)
      const id = newId(point.prefix)
      const [x, y] = toNorm([cx, cy])
      addZone({ id, floorId, label: point.label, category: point.category, x, y, polygon })
      setSel({ kind: 'zone', id })
      return
    }
    if (tool === 'wall' || isArea(tool)) {
      const s = snap(p, e.altKey).p
      if (isArea(tool) && draft.length >= 3 && Math.hypot(s[0] - draft[0][0], s[1] - draft[0][1]) < 10 * px) return finishZone()
      setDraft((d) => [...d, s])
      return
    }
    // sélection : un mur proche (prioritaire), sinon un local, sinon on déplace la vue
    // murs intérieurs d'abord, puis les murs extérieurs (contour fermé : le dernier point rejoint le premier)
    const near = (w: typeof walls[number]) => w.points.some((q, i) => (i > 0 || w.contour) && distToSegment(p, toM(w.points[(i || w.points.length) - 1]), toM(q)) < 6 * px)
    const hitWall = walls.find((w) => !w.contour && near(w)) ?? walls.find((w) => w.contour && near(w))
    if (hitWall) { setSel({ kind: 'wall', id: hitWall.id }); return }
    // locaux sous le clic, du plus prioritaire (sortie, escalier, corridor, plus petit local) au moins prioritaire ;
    // recliquer au même endroit passe au suivant
    const hits = zones.filter((z) => z.polygon && inside(p, z.polygon.map(toM))).sort(byPriority)
    if (hits.length) {
      const cur = sel?.kind === 'zone' ? hits.findIndex((z) => z.id === sel.id) : -1
      setSel({ kind: 'zone', id: hits[(cur + 1) % hits.length].id })
      return
    }
    setSel(null)
    drag.current = { kind: 'pan', x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty }
    svg.current!.setPointerCapture(e.pointerId)
  }

  const onMove = (e: React.PointerEvent) => {
    const p = toLocal(e)
    const d = drag.current
    if (d?.kind === 'pan') {
      const r = svg.current!.getBoundingClientRect()
      setView((v) => ({ ...v, tx: d.tx + ((e.clientX - d.x) / r.width) * FRAME_W, ty: d.ty + ((e.clientY - d.y) / r.height) * FRAME_D }))
      return
    }
    if (d?.kind === 'vertex') {
      const s = snapPoint(p, { grid: grid && !e.altKey, ortho: false, targets: e.altKey ? [] : snapTargets.filter((t) => Math.hypot(t[0] - p[0], t[1] - p[1]) > 1e-6), radius: 10 * px })
      const n = toNorm(s.p)
      if (d.target === 'wall') {
        const w = walls.find((x) => x.id === d.id)
        if (w) updateWall(w.id, { points: w.points.map((q, i) => (i === d.index ? n : q)) }, true)
      } else {
        const z = zones.find((x) => x.id === d.id)
        if (z?.polygon) {
          const polygon = z.polygon.map((q, i) => (i === d.index ? n : q))
          const [x, y] = centroid(polygon)
          updateZone(z.id, { polygon, x, y }, true)
        }
      }
      return
    }
    if (tool !== 'select') setCursor(snap(p, e.altKey))
  }

  const onUp = () => { drag.current = null }

  const grabVertex = (target: 'wall' | 'zone', id: string, index: number) => (e: React.PointerEvent) => {
    e.stopPropagation()
    if (tool !== 'select') return
    beginGesture()
    drag.current = { kind: 'vertex', target, id, index }
    svg.current!.setPointerCapture(e.pointerId)
  }
  const dropVertex = (target: 'wall' | 'zone', id: string, index: number) => (e: React.MouseEvent) => {
    e.stopPropagation()
    if (target === 'wall') {
      const w = walls.find((x) => x.id === id)
      if (!w) return
      if (w.contour && w.points.length <= 3) return
      if (w.points.length <= 2) { removeWall(id); setSel(null) } else updateWall(id, { points: w.points.filter((_, i) => i !== index) })
    } else {
      const z = zones.find((x) => x.id === id)
      if (z?.polygon && z.polygon.length > 3) updateZone(id, { polygon: z.polygon.filter((_, i) => i !== index) })
    }
  }
  const insertVertex = (target: 'wall' | 'zone', id: string, index: number, at: Pt) => (e: React.PointerEvent) => {
    e.stopPropagation()
    const n = toNorm(at)
    if (target === 'wall') {
      const w = walls.find((x) => x.id === id)
      if (w) updateWall(id, { points: [...w.points.slice(0, index), n, ...w.points.slice(index)] })
    } else {
      const z = zones.find((x) => x.id === id)
      if (z?.polygon) updateZone(id, { polygon: [...z.polygon.slice(0, index), n, ...z.polygon.slice(index)] })
    }
    beginGesture()
    drag.current = { kind: 'vertex', target, id, index }
    svg.current!.setPointerCapture(e.pointerId)
  }

  // ---------------------------------------------------------------- export
  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ zones: data.zones, walls: data.walls }, null, 1)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'carte-lespacemaker.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const handles = (target: 'wall' | 'zone', id: string, ptsN: Pt[], closed: boolean) => {
    const pts = ptsN.map(toM)
    const segs = closed ? pts.length : pts.length - 1
    return (
      <g>
        {Array.from({ length: segs }, (_, i) => {
          const a = pts[i], b = pts[(i + 1) % pts.length]
          const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
          return <circle key={`m${i}`} className="ed-mid" cx={m[0]} cy={m[1]} r={4 * px} onPointerDown={insertVertex(target, id, i + 1, m)} />
        })}
        {pts.map((p, i) => (
          <circle key={i} className="ed-handle" cx={p[0]} cy={p[1]} r={6 * px} strokeWidth={2 * px}
            onPointerDown={grabVertex(target, id, i)} onDoubleClick={dropVertex(target, id, i)} />
        ))}
      </g>
    )
  }

  const draftPath = [...draft, ...(cursor && draft.length ? [cursor.p] : [])]

  return (
    <div className="editor">
      <header className="ed-top">
        <div className="ed-title">✏️ Éditeur · <strong>Organisateur</strong></div>
        <nav className="ed-floors" aria-label="Étage">
          {data.floors.map((f) => (
            <button key={f.id} aria-pressed={f.id === floorId} onClick={() => setFloorId(f.id)}>{f.name}</button>
          ))}
        </nav>
        <div className="ed-actions">
          <button onClick={undo} disabled={!canUndo()} title="Annuler (Ctrl+Z)">↶ Annuler</button>
          <button onClick={redo} disabled={!canRedo()} title="Rétablir (Ctrl+Maj+Z)">↷ Rétablir</button>
          {data.source === 'supabase' && <a className="ed-recap" href="#recap">📋 Récapitulatif</a>}
          <button className="ed-primary" onClick={onExit}>Voir en 3D →</button>
        </div>
      </header>

      <div className="ed-body">
        <aside className="ed-tools" aria-label="Outils">
          {([['select', '🖐', 'Choisir', 'V'], ['wall', '▬', 'Mur', 'M'], ['zone', '⬠', 'Local', 'L'], ['corridor', '⇄', 'Corridor', 'C'], ['stairs', '▤', 'Escalier', 'E'], ['exit', '🚪', 'Sortie de secours', 'X'], ['firstaid', '✚', 'Premiers soins', 'P'], ['toilets', '🚻', 'Toilettes', 'T'], ['janitor', '🧹', 'Concier.', 'K'], ['void', '◌', 'Vide', 'O']] as const).map(([t, icon, name, key]) => (
            <button key={t} aria-pressed={tool === t} onClick={() => setTool(t)} title={`${t === 'janitor' ? 'Conciergerie' : name} (${key})`}>
              <span className="ed-icon">{icon}</span>{name}
            </button>
          ))}
          <hr />
          <label><input type="checkbox" checked={grid} onChange={(e) => setGrid(e.target.checked)} /> Grille 25 cm</label>
          <label><input type="checkbox" checked={ortho} onChange={(e) => setOrtho(e.target.checked)} /> Angles droits</label>
          <label><input type="checkbox" checked={showPlan} onChange={(e) => setShowPlan(e.target.checked)} /> Plan</label>
          <button className="ed-small" onClick={() => setView({ s: 1, tx: 0, ty: 0 })}>Recadrer</button>
        </aside>

        <div className="ed-canvas">
          <svg
            ref={svg}
            viewBox={`0 0 ${FRAME_W} ${FRAME_D}`}
            preserveAspectRatio="xMidYMid meet"
            className={`ed-svg tool-${tool}`}
            onWheel={onWheel}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerLeave={() => setCursor(null)}
            onDoubleClick={() => (tool === 'wall' ? finishWall() : isArea(tool) ? finishZone() : null)}
            onContextMenu={(e) => { e.preventDefault(); tool === 'wall' ? finishWall() : isArea(tool) ? finishZone() : null }}
          >
            <g ref={layer} transform={`translate(${view.tx} ${view.ty}) scale(${view.s})`}>
              <rect x={0} y={0} width={FRAME_W} height={FRAME_D} fill="#fffdf7" />
              {showPlan && floor && <image href={floor.planUrl} x={rect[0] * FRAME_W} y={rect[1] * FRAME_D} width={(rect[2] - rect[0]) * FRAME_W} height={(rect[3] - rect[1]) * FRAME_D} opacity={0.55} preserveAspectRatio="none" />}
              {walls.filter((w) => w.contour).map((w) => (
                <polygon key={w.id} points={w.points.map((p) => toM(p).join(',')).join(' ')} fill="none"
                  stroke={w.id === sel?.id ? '#d4a017' : '#8a2232'} strokeWidth={Math.max(0.3, (w.id === sel?.id ? 4 : 3) * px)} strokeLinejoin="round" />
              ))}
              {zones.filter((z) => z.polygon).sort((a, b) => byPriority(b, a)).map((z) => {
                const pts = z.polygon!.map(toM)
                const on = z.id === sel?.id
                return (
                  <polygon key={z.id} points={pts.map((p) => p.join(',')).join(' ')} fill={CATEGORY[z.category].color}
                    fillOpacity={on ? 0.35 : 0.16} stroke={CATEGORY[z.category].color} strokeWidth={(on ? 3 : 1) * px} strokeDasharray={on ? undefined : `${4 * px} ${3 * px}`} />
                )
              })}
              {zones.map((z) => {
                const [x, y] = toM([z.x, z.y])
                return (
                  <text key={`t${z.id}`} x={x} y={y} className="ed-label" fontSize={11 * px} textAnchor="middle" dominantBaseline="middle">
                    {z.code ? `${z.code} · ` : ''}{z.workshop?.name ?? z.label}
                  </text>
                )
              })}
              {walls.filter((w) => !w.contour).map((w) => (
                <polyline key={w.id} points={w.points.map((p) => toM(p).join(',')).join(' ')} fill="none"
                  stroke={w.id === sel?.id ? '#d4a017' : '#1d2b44'} strokeWidth={Math.max(0.15, 3.5 * px)} strokeLinecap="round" strokeLinejoin="round" />
              ))}
              {selectedWall && handles('wall', selectedWall.id, selectedWall.points, !!selectedWall.contour)}
              {selectedZone?.polygon && handles('zone', selectedZone.id, selectedZone.polygon, true)}
              {draftPath.length > 0 && (
                <polyline points={draftPath.map((p) => p.join(',')).join(' ')} fill={isArea(tool) ? 'rgba(200,16,46,.12)' : 'none'}
                  stroke="#c8102e" strokeWidth={3 * px} strokeDasharray={`${6 * px} ${4 * px}`} />
              )}
              {draft.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={4 * px} fill="#c8102e" />)}
              {hoverPt && <circle cx={hoverPt[0]} cy={hoverPt[1]} r={9 * px} fill="rgba(31,122,77,.25)" stroke="#1f7a4d" strokeWidth={2 * px} />}
              {cursor && tool !== 'select' && (
                <circle cx={cursor.p[0]} cy={cursor.p[1]} r={(cursor.hit ? 7 : 4) * px} fill="none" stroke={cursor.hit ? '#1f7a4d' : '#c8102e'} strokeWidth={2 * px} />
              )}
              {draft.length > 0 && cursor && (
                <text x={cursor.p[0] + 8 * px} y={cursor.p[1] - 8 * px} fontSize={12 * px} className="ed-measure">
                  {Math.hypot(cursor.p[0] - draft[draft.length - 1][0], cursor.p[1] - draft[draft.length - 1][1]).toFixed(2)} m
                </text>
              )}
            </g>
          </svg>
          {cursor && <div className="ed-coords">X {cursor.p[0].toFixed(2)} m · Y {cursor.p[1].toFixed(2)} m</div>}
          <div className="ed-help">{HELP[tool]} <span className="ed-kbd">Alt</span> : sans aimant.</div>
        </div>

        <aside className="ed-inspector">
          {(tool === 'wall' || isArea(tool)) && (
            <div className="ed-drawpts">
              <h3>{tool === 'wall' ? 'Nouveau mur' : 'Nouveau contour'} au clavier</h3>
              {draft.length > 0 && <PointsTable points={draft} onChange={setDraft} onHover={(i) => setHoverPt(i === null ? null : draft[i])} />}
              <AddPoint last={draft[draft.length - 1]} onAdd={(p) => setDraft((d) => [...d, p])} />
              <div className="ed-row">
                <button type="button" className="ed-small" disabled={draft.length < (tool === 'wall' ? 2 : 3)} onClick={() => (tool === 'wall' ? finishWall() : finishZone())}>✓ Terminer</button>
                {draft.length > 0 && <button type="button" className="ed-small" onClick={() => setDraft([])}>Annuler le tracé</button>}
              </div>
              <p className="ed-muted">{COORD_HELP} Tu peux mélanger clics sur le plan et saisie.</p>
            </div>
          )}
          {selectedZone && <ZoneForm onHoverPt={setHoverPt} zone={selectedZone} online={data.source === 'supabase'} onDelete={() => { removeZone(selectedZone.id); setSel(null) }} />}
          {selectedWall && (
            <div>
              <h3>{selectedWall.contour ? 'Mur extérieur du bâtiment' : 'Mur'}</h3>
              <p>{selectedWall.points.length} points · {polylineLength([...selectedWall.points, ...(selectedWall.contour ? [selectedWall.points[0]] : [])].map(toM)).toFixed(2)} m{selectedWall.contour ? ' de périmètre' : ''}</p>
              {selectedWall.contour && <p className="ed-muted">Contour de la dalle : il dessine le plancher et les murs rouges de l'étage sur la carte 3D. Le dernier point rejoint le premier.</p>}
              <p className="ed-muted">Glisse un point pour le déplacer, glisse un petit rond pour en ajouter un, double-clique un point pour l'enlever. Ou tape ses coordonnées :</p>
              <PointsTable points={selectedWall.points.map(toM)} closed={selectedWall.contour} onHover={(i) => setHoverPt(i === null ? null : toM(selectedWall.points[i]))}
                onChange={(pts) => updateWall(selectedWall.id, { points: pts.map(toNorm) })} />
              <AddPoint last={toM(selectedWall.points[selectedWall.points.length - 1])} onAdd={(p) => updateWall(selectedWall.id, { points: [...selectedWall.points, toNorm(p)] })} />
              <p className="ed-muted">{COORD_HELP}</p>
              {selectedWall.contour ? (() => {
                const orig = FLOOR_GEOMETRY[floorId]?.footprints.find((_, i) => contourId(floorId, i) === selectedWall.id)
                return orig && <button className="ed-small" onClick={() => updateWall(selectedWall.id, { points: orig })}>↺ Revenir au contour d'origine</button>
              })() : <button className="ed-danger" onClick={() => { removeWall(selectedWall.id); setSel(null) }}>Supprimer le mur</button>}
            </div>
          )}
          {!sel && (
            <div>
              <h3>{floor?.name}</h3>
              <p>{walls.filter((w) => !w.contour).length} murs · {zones.length} locaux</p>
              <p className="ed-muted">{HELP[tool]}</p>
              <p className="ed-muted">Raccourcis : V choisir, M mur, L local, C corridor, E escalier, X sortie, P premiers soins, T toilettes, K conciergerie, O vide, Suppr effacer, Ctrl+Z annuler. Locaux superposés : le clic choisit d'abord les repères (sortie, premiers soins, toilettes, conciergerie), escalier, corridor, puis le plus petit ; reclique pour passer au suivant.</p>
              {floor && <PlanPanel floor={floor} rect={rect} onRect={setRect} />}
            </div>
          )}
          <div className="ed-footer">
            {data.source === 'demo' ? (
              <p className="ed-muted">💾 Mode démo : les changements sont gardés dans ce navigateur. Ils iront dans Supabase dès qu'il sera branché.</p>
            ) : (
              <p className={`ed-sync ed-sync-${sync.split(':')[0]}`}>
                {sync === 'saving' ? '⏳ Enregistrement…' : sync.startsWith('error') ? `⚠️ Pas enregistré : ${sync.slice(6)}` : '☁️ Enregistré pour tout le monde.'}
              </p>
            )}
            <button className="ed-small" onClick={exportJson}>Exporter (JSON)</button>
            {supabase && <button className="ed-small" onClick={() => supabase!.auth.signOut()}>Se déconnecter</button>}
            {data.source === 'demo' && (!confirmReset ? (
              <button className="ed-small" onClick={() => setConfirmReset(true)}>Revenir au plan d'origine…</button>
            ) : (
              <div className="ed-confirm">
                <span>Effacer toutes les modifications ?</span>
                <button className="ed-danger" onClick={() => { resetDraft(original); setConfirmReset(false); setSel(null) }}>Oui, effacer</button>
                <button className="ed-small" onClick={() => setConfirmReset(false)}>Non</button>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  )
}

/** Enlève les points répétés (le double-clic en pose deux au même endroit). */
function dedupe(pts: Pt[]) {
  return pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.05)
}

function inside(p: Pt, poly: Pt[]) {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

function ZoneForm({ zone, online, onDelete, onHoverPt }: { zone: Zone; online: boolean; onDelete: () => void; onHoverPt: (p: Pt | null) => void }) {
  const w = zone.workshop
  const opts = useOptions()
  const setWorkshop = (patch: Partial<NonNullable<Zone['workshop']>>) => {
    const base = w ?? { id: `atelier-${zone.id}`, name: '', type: 'Atelier', photos: [] }
    const next = { ...base, ...patch }
    updateZone(zone.id, { workshop: next.name.trim() || next.description?.trim() ? next : undefined })
  }
  return (
    <form className="ed-form" onSubmit={(e) => e.preventDefault()}>
      <h3>Local</h3>
      <label>Nom du local<input value={zone.label} onChange={(e) => updateZone(zone.id, { label: e.target.value })} /></label>
      <label>Numéro<input value={zone.code ?? ''} onChange={(e) => updateZone(zone.id, { code: e.target.value || undefined })} /></label>
      <label>Type
        <select value={zone.category} onChange={(e) => updateZone(zone.id, { category: e.target.value as ZoneCategory })}>
          {(Object.keys(CATEGORY) as ZoneCategory[]).map((c) => <option key={c} value={c}>{CATEGORY[c].label}</option>)}
        </select>
      </label>
      {zone.polygon && (POINT_CATEGORIES.includes(zone.category) ? (
        <div className="ed-pointsbox">
          <span className="ed-points-title">Position</span>
          <PointsTable points={[toM([zone.x, zone.y])]} closed onChange={([c]) => {
            const [ox, oy] = toM([zone.x, zone.y])
            const polygon = zone.polygon!.map((q) => { const [qx, qy] = toM(q); return toNorm([qx - ox + c[0], qy - oy + c[1]]) })
            const [x, y] = toNorm(c)
            updateZone(zone.id, { polygon, x, y })
          }} />
        </div>
      ) : (
        <details className="ed-pointsbox">
          <summary className="ed-points-title">Points du contour ({zone.polygon.length})</summary>
          <PointsTable points={zone.polygon.map(toM)} closed onHover={(i) => onHoverPt(i === null ? null : toM(zone.polygon![i]))}
            onChange={(pts) => { const polygon = pts.map(toNorm); const [x, y] = centroid(polygon); updateZone(zone.id, { polygon, x, y }) }} />
          <AddPoint last={toM(zone.polygon[zone.polygon.length - 1])} onAdd={(p) => { const polygon = [...zone.polygon!, toNorm(p)]; const [x, y] = centroid(polygon); updateZone(zone.id, { polygon, x, y }) }} />
          <p className="ed-muted">{COORD_HELP}</p>
        </details>
      ))}
      {zone.category === 'escalier' && zone.polygon && (
        <div className="ed-stairs">
          <label>Escalier qui
            <select value={zone.stairs?.dir ?? 'up'} onChange={(e) => updateZone(zone.id, { stairs: { ...zone.stairs, dir: e.target.value as 'up' | 'down' } })}>
              <option value="up">monte ▲</option>
              <option value="down">descend ▼</option>
            </select>
          </label>
          <div className="ed-row">
            <button type="button" className="ed-small" onClick={() => updateZone(zone.id, { stairs: { dir: 'up', ...zone.stairs, flip: !zone.stairs?.flip } })}>⇅ Inverser le sens</button>
            <button type="button" className="ed-small" onClick={() => updateZone(zone.id, { stairs: { dir: 'up', ...zone.stairs, across: !zone.stairs?.across } })}>↻ Pivoter de 90°</button>
          </div>
          <p className="ed-muted">Par défaut, les marches suivent la longueur de l'escalier.</p>
        </div>
      )}
      {![...POINT_CATEGORIES, 'corridor', 'escalier', 'vide', 'service'].includes(zone.category) && <>
      <h3>Atelier qui l'occupe</h3>
      <label>Nom de l'atelier<input value={w?.name ?? ''} placeholder="ex. Atelier Bois Flotté" onChange={(e) => setWorkshop({ name: e.target.value })} /></label>
      <MultiSelect label="Spécialités" options={opts.specialties} value={w?.specialties ?? []} placeholder="Ajouter une spécialité…"
        onChange={(v) => setWorkshop({ specialties: v, type: typeFrom(v, w?.type && !w.specialties?.length ? w.type : 'Atelier') })} />
      <MultiSelect label="Fait partie des ateliers" options={opts.shared.map((a) => a.name)} value={w?.memberships ?? []} placeholder="Ajouter un atelier…"
        onChange={(v) => setWorkshop({ memberships: v })} />
      <label>Description<textarea rows={3} value={w?.description ?? ''} onChange={(e) => setWorkshop({ description: e.target.value })} /></label>
      <label>Site web<input value={w?.website ?? ''} onChange={(e) => setWorkshop({ website: e.target.value || undefined })} /></label>
      <label>Instagram<input value={w?.instagram ?? ''} placeholder="@atelier" onChange={(e) => setWorkshop({ instagram: e.target.value || undefined })} /></label>
      {w && (online ? <Managers workshopId={w.id} /> : <p className="ed-muted">Les gérants se gèrent une fois Supabase branché.</p>)}
      </>}
      <button type="button" className="ed-danger" onClick={onDelete}>Supprimer le local</button>
    </form>
  )
}
