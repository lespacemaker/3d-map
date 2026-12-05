import { useMemo } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import type { Zone } from '../types'
import { toWorld } from '../data/building'

const STEPS = 14
const HEIGHT = 3

/**
 * Escalier en 3D : la première arête du contour est le bas de l'escalier ; les marches montent
 * vers le côté opposé. « Inverser le sens » dans l'éditeur fait tourner l'ordre des points.
 */
export default function Stairs({ zone, opacity, active, onClick }: { zone: Zone; opacity: number; active: boolean; onClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const steps = useMemo(() => {
    const pts = zone.polygon!.map(toWorld)
    const [a, b] = pts
    const ux = b[0] - a[0], uz = b[1] - a[1]
    const width = Math.hypot(ux, uz)
    if (width < 0.2) return []
    const u = [ux / width, uz / width]
    // normale vers l'intérieur du contour
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length
    const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length
    let n = [-u[1], u[0]]
    if ((cx - a[0]) * n[0] + (cz - a[1]) * n[1] < 0) n = [-n[0], -n[1]]
    const length = Math.max(...pts.map((p) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1]))
    if (length < 0.2) return []
    const run = length / STEPS
    const rot = -Math.atan2(u[1], u[0])
    return Array.from({ length: STEPS }, (_, i) => {
      const h = (HEIGHT * (i + 1)) / STEPS
      const d = (i + 0.5) * run
      return {
        size: [width, h, run] as [number, number, number],
        pos: [a[0] + u[0] * width / 2 + n[0] * d, h / 2, a[1] + u[1] * width / 2 + n[1] * d] as [number, number, number],
        rot,
      }
    })
  }, [zone.polygon])

  return (
    <group onClick={onClick}>
      {steps.map((s, i) => (
        <mesh key={i} position={s.pos} rotation-y={s.rot} castShadow receiveShadow>
          <boxGeometry args={s.size} />
          <meshStandardMaterial color={active ? '#ffd23f' : i % 2 ? '#e9e4d8' : '#d8d1c2'} transparent opacity={opacity} depthWrite={opacity > 0.95} />
        </mesh>
      ))}
    </group>
  )
}
