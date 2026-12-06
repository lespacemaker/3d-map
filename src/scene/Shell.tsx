import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { footprintsOf, toWorld, type Pt } from '../data/building'
import type { Wall } from '../types'
import { canvasTexture, shapeFrom } from './geometry'
import Garland from './Garland'

/**
 * Enveloppe extérieure du bâtiment : façades dessinées (d'après la façade de lespacemaker.com,
 * reprise du site hepworks), toits enneigés, couronnes et guirlandes de Noël.
 */

// Volumes repris des contours d'étage (modifiables dans l'éditeur) : le rez monte sur deux niveaux
// (rez + mezzanine), la Phase C est posée dessus.
type Volume = { pts: Pt[]; y0: number; h: number; top: boolean }
const WING_X = 0.345 // à l'ouest de cette ligne : l'aile en biais (tôle grise à bandeau rouge)
const EPS = 0.002

/** Coupe les pans qui traversent la limite de l'aile, pour que chaque partie garde son habillage. */
function splitAtWing(pts: Pt[]): Pt[] {
  return pts.flatMap((a, i) => {
    const b = pts[(i + 1) % pts.length]
    if ((a[0] - WING_X) * (b[0] - WING_X) >= 0 || Math.abs(a[0] - WING_X) < EPS || Math.abs(b[0] - WING_X) < EPS) return [a]
    const t = (WING_X - a[0]) / (b[0] - a[0])
    return [a, [WING_X, a[1] + t * (b[1] - a[1])] as Pt]
  })
}

function volumesFrom(walls: Wall[]): Volume[] {
  return [
    ...footprintsOf('rdc', walls).map((pts) => ({ pts: splitAtWing(pts), y0: 0, h: 7.4, top: false })),
    ...footprintsOf('etage2c', walls).map((pts) => ({ pts, y0: 7.4, h: 3.6, top: true })),
  ]
}

/** Style d'un pan de façade : façade Hochelaga (bord est), aile ouest, autres côtés, ou étage du dessus. */
function edgeStyle(v: Volume, a: Pt, b: Pt): 'front' | 'main' | 'wing' | 'top' {
  if (v.top) return 'top'
  const east = Math.max(...v.pts.map((p) => p[0]))
  if (Math.abs(a[0] - east) < EPS && Math.abs(b[0] - east) < EPS) return 'front'
  return (a[0] + b[0]) / 2 < WING_X - EPS ? 'wing' : 'main'
}

function rect(g: CanvasRenderingContext2D, c: string, x: number, y: number, w: number, h: number) {
  g.fillStyle = c
  g.fillRect(x, y, w, h)
}
function windowPane(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, lit = true) {
  rect(g, '#c9c9c6', x - 4, y - 6, w + 10, h + 10)
  rect(g, lit ? '#fccb1e' : '#5b6b80', x, y, w, h)
  rect(g, '#c9c9c6', x + w / 2 - 2, y, 4, h)
}
function wreath(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.lineWidth = r * 0.45
  g.strokeStyle = '#1f6b3a'
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.stroke()
  for (let a = 0; a < 6; a++) {
    g.fillStyle = a % 2 ? '#ffd23f' : '#ff3b3b'
    g.beginPath()
    g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.12, 0, 7)
    g.fill()
  }
  g.fillStyle = '#c8102e'
  g.beginPath()
  g.moveTo(x, y + r)
  g.lineTo(x - r * 0.5, y + r * 1.45)
  g.lineTo(x, y + r * 1.2)
  g.lineTo(x + r * 0.5, y + r * 1.45)
  g.fill()
}

/** Façade principale, rue Hochelaga : rez bleu à bandeau rouge, étage blanc à fenêtres jaunes. */
function drawMainFacade(g: CanvasRenderingContext2D, W: number, H: number) {
  const mid = H / 2
  rect(g, '#f7f6f2', 0, 0, W, mid)
  rect(g, '#c9c9c6', 0, 0, W, 6)
  ;[[0.06, 0.1], [0.2, 0.08], [0.36, 0.05], [0.46, 0.06], [0.6, 0.05], [0.72, 0.05], [0.84, 0.04]].forEach(([x, w]) => windowPane(g, x * W, mid * 0.25, w * W, mid * 0.55))
  rect(g, '#3f55f5', 0, mid, W, mid)
  rect(g, '#c3283f', 0, mid, W, mid * 0.3)
  rect(g, '#9e1f33', 0, mid + mid * 0.3, W, 4)
  // porte d'entrée (vestibule, côté sud)
  const dx = W * 0.08, dw = W * 0.16, dy = mid + mid * 0.42
  rect(g, '#1d1d1d', dx, dy, dw, H - dy)
  rect(g, '#fccb1e', dx + dw * 0.1, dy + 10, dw * 0.35, H - dy - 14)
  rect(g, '#fccb1e', dx + dw * 0.55, dy + 10, dw * 0.35, H - dy - 14)
  g.fillStyle = '#ffffff'
  g.font = `bold ${Math.round(mid * 0.2)}px monospace`
  g.fillText('2875', dx + dw * 0.1, mid + mid * 0.22)
  ;[[0.4, 0.07], [0.55, 0.06], [0.7, 0.05], [0.83, 0.05]].forEach(([x, w]) => windowPane(g, x * W, mid + mid * 0.45, w * W, mid * 0.38))
  ;[0.3, 0.52, 0.76].forEach((x) => wreath(g, x * W, mid * 0.12 + mid * 0.02, mid * 0.09))
  g.fillStyle = '#c8102e'
  g.font = `bold ${Math.round(mid * 0.16)}px sans-serif`
  g.fillText('LESPACEMAKER', W * 0.3, mid + mid * 0.2)
}
function drawSide(base: string, band: string | null, windows: number, lit: boolean) {
  return (g: CanvasRenderingContext2D, W: number, H: number) => {
    rect(g, base, 0, 0, W, H)
    for (let x = 0; x < W; x += 10) rect(g, 'rgba(0,0,0,.05)', x, 0, 3, H) // tôle ondulée
    if (band) rect(g, band, 0, H * 0.48, W, H * 0.04)
    for (let i = 0; i < windows; i++) {
      const x = ((i + 0.5) / windows) * W - 30
      windowPane(g, x, H * 0.15, 60, H * 0.22, lit)
      windowPane(g, x, H * 0.62, 60, H * 0.22, lit && i % 2 === 0)
    }
  }
}

function faceTexture(style: string, len: number, h: number) {
  const W = 1024
  const H = Math.max(64, Math.round((W * h) / len))
  if (style === 'front') return canvasTexture(W, H, drawMainFacade)
  if (style === 'main') return canvasTexture(W, H, drawSide('#e9e8e3', '#3f55f5', Math.max(1, Math.round(len / 7)), true))
  if (style === 'wing') return canvasTexture(W, H, drawSide('#d8dbe2', '#c3283f', Math.max(1, Math.round(len / 9)), false))
  return canvasTexture(W, H, drawSide('#f1efe9', null, Math.max(1, Math.round(len / 6)), true))
}

export default function Shell({ visible, onEnter, walls }: { visible: boolean; onEnter: () => void; walls: Wall[] }) {
  const contourWalls = useMemo(() => walls.filter((w) => w.contour), [walls])
  const volumes = useMemo(() => volumesFrom(contourWalls), [contourWalls])
  const built = useMemo(() => {
    const walls: { geo: THREE.PlaneGeometry; mat: THREE.MeshStandardMaterial; pos: THREE.Vector3; rotY: number }[] = []
    const roofs: { geo: THREE.ExtrudeGeometry; y: number }[] = []
    for (const v of volumes) {
      v.pts.forEach((p, i) => {
        const [ax, az] = toWorld(p)
        const [bx, bz] = toWorld(v.pts[(i + 1) % v.pts.length])
        const len = Math.hypot(bx - ax, bz - az)
        if (len < 0.05) return
        const map = faceTexture(edgeStyle(v, p, v.pts[(i + 1) % v.pts.length]), len, v.h)
        walls.push({
          geo: new THREE.PlaneGeometry(len, v.h),
          mat: new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, transparent: true, roughness: 0.9 }),
          pos: new THREE.Vector3((ax + bx) / 2, v.y0 + v.h / 2, (az + bz) / 2),
          rotY: Math.PI - Math.atan2(bz - az, bx - ax), // face vers l'extérieur
        })
      })
      roofs.push({ geo: new THREE.ExtrudeGeometry(shapeFrom(v.pts), { depth: 0.35, bevelEnabled: false }), y: v.y0 + v.h })
    }
    const roofMat = new THREE.MeshStandardMaterial({ color: '#f4f8fc', roughness: 1, transparent: true })
    const edgeMat = new THREE.MeshStandardMaterial({ color: '#c9ced6', transparent: true })
    return { walls, roofs, roofMat, edgeMat }
  }, [volumes])
  useEffect(
    () => () => {
      built.walls.forEach((w) => { w.geo.dispose(); w.mat.map?.dispose(); w.mat.dispose() })
      built.roofs.forEach((r) => r.geo.dispose())
      built.roofMat.dispose()
      built.edgeMat.dispose()
    },
    [built],
  )

  const group = useRef<THREE.Group>(null)
  const fade = useRef(visible ? 1 : 0)
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 5)
    fade.current += ((visible ? 1 : 0) - fade.current) * k
    const f = fade.current
    built.walls.forEach((w) => { w.mat.opacity = f; w.mat.depthWrite = f > 0.95 })
    built.roofMat.opacity = f
    built.edgeMat.opacity = f
    if (group.current) group.current.visible = f > 0.02
  })

  const click = (e: ThreeEvent<MouseEvent>) => {
    if (!visible) return
    e.stopPropagation()
    onEnter()
  }
  const roofRings = useMemo(() => volumes.map((v) => ({ ring: v.pts.map(toWorld), y: v.y0 + v.h + 0.35 })), [volumes])

  return (
    <group ref={group} onClick={click} onPointerOver={() => visible && (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
      {built.walls.map((w, i) => (
        <mesh key={i} geometry={w.geo} material={w.mat} position={w.pos} rotation-y={w.rotY} castShadow receiveShadow />
      ))}
      {built.roofs.map((r, i) => (
        <mesh key={i} geometry={r.geo} material={[built.roofMat, built.edgeMat]} rotation-x={-Math.PI / 2} position-y={r.y} receiveShadow />
      ))}
      {/* équipements de toit enneigés */}
      {[[12, -2], [18, 4], [-5, 6], [24, -8]].map(([x, z], i) => (
        <group key={i} position={[x, 7.75 + 0.5, z]}>
          <mesh castShadow>
            <boxGeometry args={[2.4, 1, 1.6]} />
            <meshStandardMaterial color="#b8bec7" />
          </mesh>
          <mesh position-y={0.55}>
            <boxGeometry args={[2.5, 0.12, 1.7]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}
      {visible && roofRings.map((r, i) => <Garland key={i} ring={r.ring} y={r.y} spacing={1.1} size={0.14} />)}
    </group>
  )
}
