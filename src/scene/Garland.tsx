import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { pointsAlong } from './geometry'

const COLORS = ['#ff3b3b', '#ffd23f', '#3bd16f', '#4fc3ff']

/** Guirlande lumineuse qui suit un contour (coordonnées monde x, z) et scintille. */
export default function Garland({ ring, y, spacing = 0.9, size = 0.09, closed = true, opacity = 1 }: { ring: [number, number][]; y: number; spacing?: number; size?: number; closed?: boolean; opacity?: number }) {
  const points = useMemo(
    () => pointsAlong(ring, spacing, closed).map(([x, z], i) => new THREE.Vector3(x, y - 0.12 * Math.sin(((i % 3) / 3) * Math.PI), z)),
    [ring, y, spacing, closed],
  )
  return (
    <group>
      {COLORS.map((c, ci) => (
        <Bulbs key={c} color={c} phase={ci * 1.7} size={size} opacity={opacity} points={points.filter((_, i) => i % COLORS.length === ci)} />
      ))}
    </group>
  )
}

function Bulbs({ color, phase, points, size, opacity }: { color: string; phase: number; points: THREE.Vector3[]; size: number; opacity: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    points.forEach((p, i) => ref.current!.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)))
    ref.current!.instanceMatrix.needsUpdate = true
    ref.current!.computeBoundingSphere()
  }, [points])
  useFrame(({ clock }) => {
    if (!mat.current) return
    mat.current.emissiveIntensity = 1.2 + Math.sin(clock.elapsedTime * 2.2 + phase) * 1.0
    mat.current.opacity = opacity
  })
  if (!points.length) return null
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, points.length]}>
      <sphereGeometry args={[size, 8, 6]} />
      <meshStandardMaterial ref={mat} color={color} emissive={color} emissiveIntensity={1.5} toneMapped={false} transparent />
    </instancedMesh>
  )
}
