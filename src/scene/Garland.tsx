import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const COLORS = ['#ff3b3b', '#ffd23f', '#3bd16f', '#4fc3ff']

/** Guirlande lumineuse qui fait le tour de la dalle et scintille. */
export default function Garland({ width, depth, y, spacing = 0.9 }: { width: number; depth: number; y: number; spacing?: number }) {
  const points = useMemo(() => {
    const pts: THREE.Vector3[] = []
    const hw = width / 2 + 0.05
    const hd = depth / 2 + 0.05
    const corners = [
      [-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [-hw, -hd],
    ]
    for (let c = 0; c < 4; c++) {
      const [x0, z0] = corners[c]
      const [x1, z1] = corners[c + 1]
      const len = Math.hypot(x1 - x0, z1 - z0)
      const n = Math.floor(len / spacing)
      for (let i = 0; i < n; i++) {
        const t = i / n
        // petit affaissement entre deux attaches
        const sag = -0.12 * Math.sin((i % 3) / 3 * Math.PI)
        pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, y + sag, z0 + (z1 - z0) * t))
      }
    }
    return pts
  }, [width, depth, y, spacing])

  return (
    <group>
      {COLORS.map((c, ci) => (
        <Bulbs key={c} color={c} phase={ci * 1.7} points={points.filter((_, i) => i % COLORS.length === ci)} />
      ))}
    </group>
  )
}

function Bulbs({ color, phase, points }: { color: string; phase: number; points: THREE.Vector3[] }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    points.forEach((p, i) => ref.current!.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)))
    ref.current!.instanceMatrix.needsUpdate = true
  }, [points])
  useFrame(({ clock }) => {
    if (mat.current) mat.current.emissiveIntensity = 1.2 + Math.sin(clock.elapsedTime * 2.2 + phase) * 1.0
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, points.length]}>
      <sphereGeometry args={[0.09, 10, 8]} />
      <meshStandardMaterial ref={mat} color={color} emissive={color} emissiveIntensity={1.5} toneMapped={false} />
    </instancedMesh>
  )
}
