import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import type { Floor, Zone } from '../types'
import { PLAN_WIDTH } from '../theme'
import { createPlanMaterial } from './planMaterial'
import { Html } from '@react-three/drei'
import ZonePin from './ZonePin'
import Garland from './Garland'

interface Props {
  floor: Floor
  zones: Zone[]
  /** Hauteur cible de l'étage */
  y: number
  visible: boolean
  selectedId?: string
  onSelect: (z: Zone) => void
  /** Vue « Tous » : pas de repères, un clic sur la dalle ouvre l'étage */
  stacked: boolean
  onPickFloor: (id: string) => void
}

const SLAB = 0.35

export default function FloorSlab({ floor, zones, y, visible, selectedId, onSelect, stacked, onPickFloor }: Props) {
  const texture = useLoader(THREE.TextureLoader, floor.planUrl)
  const width = PLAN_WIDTH
  const depth = PLAN_WIDTH / floor.aspect

  const material = useMemo(() => {
    texture.anisotropy = 8
    texture.colorSpace = THREE.SRGBColorSpace
    return createPlanMaterial(texture)
  }, [texture])
  useEffect(() => () => material.dispose(), [material])

  const group = useRef<THREE.Group>(null)
  const fade = useRef(visible ? 1 : 0)

  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    const k = 1 - Math.exp(-dt * 6)
    g.position.y += (y - g.position.y) * k
    fade.current += ((visible ? 1 : 0) - fade.current) * k
    material.uniforms.opacity.value = fade.current
    g.visible = fade.current > 0.02
  })

  return (
    <group ref={group} position={[0, y, 0]}>
      {/* dalle */}
      <mesh position={[0, -SLAB / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[width, SLAB, depth]} />
        <meshStandardMaterial color="#8a2232" roughness={0.8} />
      </mesh>
      {/* plan */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, 0.005, 0]}
        material={material}
        onClick={stacked ? (e) => { e.stopPropagation(); onPickFloor(floor.id) } : undefined}
        onPointerOver={stacked ? () => (document.body.style.cursor = 'pointer') : undefined}
        onPointerOut={stacked ? () => (document.body.style.cursor = '') : undefined}
      >
        <planeGeometry args={[width, depth]} />
      </mesh>
      <Garland width={width} depth={depth} y={-SLAB / 2} />
      {stacked && visible && (
        <Html position={[width / 2, 0.2, depth / 2]} zIndexRange={[40, 0]}>
          <button className="floor-tag" onClick={() => onPickFloor(floor.id)}>{floor.name} →</button>
        </Html>
      )}
      {visible && !stacked &&
        zones.map((z) => (
          <ZonePin
            key={z.id}
            zone={z}
            position={[(z.x - 0.5) * width, 0, (z.y - 0.5) * depth]}
            selected={z.id === selectedId}
            onSelect={onSelect}
          />
        ))}
    </group>
  )
}
