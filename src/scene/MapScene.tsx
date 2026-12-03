import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import type { Floor, Zone } from '../types'
import type { FloorView } from '../App'
import { FLOOR_GAP, PLAN_WIDTH } from '../theme'
import FloorSlab from './FloorSlab'
import Snow from './Snow'
import { ChristmasTree, Gift } from './Decorations'

interface Props {
  floors: Floor[]
  zones: Zone[]
  view: FloorView
  selected: Zone | null
  onSelect: (z: Zone | null) => void
  onPickFloor: (id: string) => void
}

export function floorY(floor: Floor, view: FloorView, floors: Floor[]) {
  if (view === 'all') return floor.level * FLOOR_GAP
  const current = floors.find((f) => f.id === view)
  const delta = floor.level - (current?.level ?? 0)
  return delta * FLOOR_GAP + (delta > 0 ? 6 : 0)
}

export default function MapScene({ floors, zones, view, selected, onSelect, onPickFloor }: Props) {
  return (
    <Canvas
      className="scene"
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 26, 30], fov: 42, near: 0.1, far: 400 }}
      onPointerMissed={() => onSelect(null)}
      gl={{ antialias: true }}
    >
      <color attach="background" args={['#0b1a2e']} />
      <fog attach="fog" args={['#0b1a2e', 70, 160]} />
      <Stars radius={150} depth={40} count={2500} factor={4} fade speed={0.5} />

      <hemisphereLight args={['#cfe3ff', '#20324d', 0.9]} />
      <directionalLight position={[20, 35, 15]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]}>
        <orthographicCamera attach="shadow-camera" args={[-40, 40, 40, -40, 1, 100]} />
      </directionalLight>
      <pointLight position={[-22, 6, 16]} color="#ffb347" intensity={40} distance={30} />

      {/* sol enneigé */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.6, 0]} receiveShadow>
        <circleGeometry args={[70, 64]} />
        <meshStandardMaterial color="#e9f1fb" roughness={1} />
      </mesh>

      <ChristmasTree position={[-PLAN_WIDTH / 2 - 5, -0.6, 8]} scale={1.3} />
      <Gift position={[-PLAN_WIDTH / 2 - 2.5, -0.6, 10.5]} />
      <Gift position={[-PLAN_WIDTH / 2 - 3.8, -0.6, 11.5]} color="#1f7a4d" ribbon="#c8102e" size={0.6} />
      <Gift position={[-PLAN_WIDTH / 2 - 7.2, -0.6, 10.8]} color="#2a5caa" ribbon="#ffffff" size={0.7} />

      <Suspense fallback={null}>
        {floors.map((f) => (
          <FloorSlab
            key={f.id}
            floor={f}
            zones={zones.filter((z) => z.floorId === f.id)}
            y={floorY(f, view, floors)}
            visible={view === 'all' || view === f.id}
            selectedId={selected?.id}
            onSelect={onSelect}
            stacked={view === 'all'}
            onPickFloor={onPickFloor}
          />
        ))}
      </Suspense>

      <Snow />
      <CameraRig floors={floors} view={view} selected={selected} />
    </Canvas>
  )
}

/** Recentre la caméra en douceur sur l'étage ou le local choisi. */
function CameraRig({ floors, view, selected }: { floors: Floor[]; view: FloorView; selected: Zone | null }) {
  const controls = useRef<OrbitControlsImpl>(null)
  const goal = useRef<THREE.Vector3 | null>(null)

  useEffect(() => {
    if (selected) {
      const f = floors.find((fl) => fl.id === selected.floorId)
      if (!f) return
      const depth = PLAN_WIDTH / f.aspect
      goal.current = new THREE.Vector3((selected.x - 0.5) * PLAN_WIDTH, floorY(f, view, floors), (selected.y - 0.5) * depth)
    } else {
      const top = Math.max(0, ...floors.map((f) => f.level))
      goal.current = new THREE.Vector3(0, view === 'all' ? (top * FLOOR_GAP) / 2 : 0, 0)
    }
  }, [selected, view, floors])

  useFrame((_, dt) => {
    const c = controls.current
    if (!c || !goal.current) return
    const k = 1 - Math.exp(-dt * 4)
    const delta = goal.current.clone().sub(c.target).multiplyScalar(k)
    c.target.add(delta)
    c.object.position.add(delta)
    if (delta.lengthSq() < 1e-6) goal.current = null
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      maxPolarAngle={1.3}
      minDistance={8}
      maxDistance={90}
      onStart={() => (goal.current = null)}
    />
  )
}
