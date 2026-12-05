import { useMemo } from 'react'
import * as THREE from 'three'
import { Html } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import type { Zone } from '../types'
import { toWorld } from '../data/building'

const STEPS = 14
const UP = 3 // hauteur d'un escalier qui monte
const DOWN = 0.9 // un escalier qui descend est figuré par des marches basses, plus sombres

/**
 * Escalier en 3D. Les marches suivent la longueur du contour (son plus grand côté), sauf « pivoter » ;
 * « inverser » place le bas à l'autre bout ; « descend » donne des marches sombres qui s'enfoncent.
 */
export default function Stairs({ zone, opacity, active, onClick }: { zone: Zone; opacity: number; active: boolean; onClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const { dir = 'up', flip = false, across = false } = zone.stairs ?? {}
  const built = useMemo(() => {
    const pts = zone.polygon!.map(toWorld)
    // repère du contour : axe du plus grand côté
    let best = 0, ux = 1, uz = 0
    for (let i = 0; i < pts.length; i++) {
      const [a, b] = [pts[i], pts[(i + 1) % pts.length]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (l > best) { best = l; ux = (b[0] - a[0]) / l; uz = (b[1] - a[1]) / l }
    }
    const axes = [[ux, uz], [-uz, ux]]
    const ext = axes.map(([x, z]) => {
      const p = pts.map((q) => q[0] * x + q[1] * z)
      return [Math.min(...p), Math.max(...p)]
    })
    const len = ext.map(([a, b]) => b - a)
    // axe de montée : la longueur, ou la largeur si « pivoter »
    let run = len[0] >= len[1] ? 0 : 1
    if (across) run = 1 - run
    const side = 1 - run
    const R = axes[run], S = axes[side]
    const runLen = len[run], width = len[side]
    if (runLen < 0.3 || width < 0.3) return null
    const tread = runLen / STEPS
    const rot = -Math.atan2(R[1], R[0])
    const sMid = (ext[side][0] + ext[side][1]) / 2
    const steps = Array.from({ length: STEPS }, (_, i) => {
      const k = flip ? STEPS - 1 - i : i // k = rang depuis le bas
      const h = dir === 'up' ? (UP * (k + 1)) / STEPS : (DOWN * (STEPS - k)) / STEPS
      const r = ext[run][0] + (i + 0.5) * tread
      return {
        size: [tread, h, width] as [number, number, number],
        pos: [R[0] * r + S[0] * sMid, h / 2, R[1] * r + S[1] * sMid] as [number, number, number],
        shade: dir === 'up' ? (k % 2 ? '#e9e4d8' : '#d8d1c2') : (k % 2 ? '#5b6573' : '#4a5361'),
      }
    })
    const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0])
    return { steps, rot, label: [c[0], (dir === 'up' ? UP : DOWN) + 0.6, c[1]] as [number, number, number] }
  }, [zone.polygon, dir, flip, across])

  if (!built) return null
  return (
    <group onClick={onClick}>
      {built.steps.map((s, i) => (
        <mesh key={i} position={s.pos} rotation-y={built.rot} castShadow receiveShadow>
          <boxGeometry args={s.size} />
          <meshStandardMaterial color={active ? '#ffd23f' : s.shade} transparent opacity={opacity} depthWrite={opacity > 0.95} />
        </mesh>
      ))}
      {opacity > 0.5 && (
        <Html position={built.label} center zIndexRange={[30, 0]}>
          <span className="stairs-badge">{dir === 'up' ? '▲ monte' : '▼ descend'}</span>
        </Html>
      )}
    </group>
  )
}
