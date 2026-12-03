import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/** Sapin stylisé, avec boules et étoile. */
export function ChristmasTree({ position = [0, 0, 0] as [number, number, number], scale = 1 }) {
  const star = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (star.current) star.current.rotation.y = clock.elapsedTime
  })
  const tiers = [
    { y: 1.4, r: 2.2, h: 2.4 },
    { y: 2.9, r: 1.7, h: 2.0 },
    { y: 4.1, r: 1.2, h: 1.7 },
  ]
  const ornaments: [number, number, number, string][] = [
    [1.4, 1.0, 0.9, '#ff3b3b'], [-1.2, 1.2, 1.0, '#ffd23f'], [0.2, 1.1, -1.6, '#4fc3ff'],
    [0.9, 2.6, -0.6, '#ffd23f'], [-0.8, 2.7, 0.7, '#ff3b3b'], [0.3, 3.9, 0.7, '#4fc3ff'],
  ]
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.3, 0.6, 8]} />
        <meshStandardMaterial color="#5b3a1e" />
      </mesh>
      {tiers.map((t, i) => (
        <mesh key={i} position={[0, t.y, 0]} castShadow>
          <coneGeometry args={[t.r, t.h, 10]} />
          <meshStandardMaterial color="#1f6b3a" flatShading />
        </mesh>
      ))}
      {ornaments.map(([x, y, z, c], i) => (
        <mesh key={i} position={[x * 0.85, y, z * 0.85]}>
          <sphereGeometry args={[0.16, 12, 10]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.6} metalness={0.4} roughness={0.3} />
        </mesh>
      ))}
      <mesh ref={star} position={[0, 5.15, 0]}>
        <octahedronGeometry args={[0.35, 0]} />
        <meshStandardMaterial color="#ffd23f" emissive="#ffd23f" emissiveIntensity={2} toneMapped={false} />
      </mesh>
    </group>
  )
}

/** Cadeau emballé. */
export function Gift({ position, color = '#c8102e', ribbon = '#ffd23f', size = 0.8 }: { position: [number, number, number]; color?: string; ribbon?: string; size?: number }) {
  return (
    <group position={[position[0], position[1] + size / 2, position[2]]}>
      <mesh castShadow>
        <boxGeometry args={[size, size, size]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh>
        <boxGeometry args={[size * 1.02, size * 1.02, size * 0.18]} />
        <meshStandardMaterial color={ribbon} />
      </mesh>
      <mesh>
        <boxGeometry args={[size * 0.18, size * 1.02, size * 1.02]} />
        <meshStandardMaterial color={ribbon} />
      </mesh>
    </group>
  )
}
