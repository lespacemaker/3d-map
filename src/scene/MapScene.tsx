import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import type { Floor, Wall, Zone } from '../types'
import type { FloorView } from '../App'
import { FLOOR_GEOMETRY, toWorld } from '../data/building'
import Floor3D, { type FloorState } from './Floor3D'
import Shell from './Shell'
import Site from './Site'
import Snow from './Snow'

interface Props {
  floors: Floor[]
  zones: Zone[]
  labelled: Set<string>
  walls: Wall[]
  showWalls: boolean
  view: FloorView
  selected: Zone | null
  onSelect: (z: Zone | null) => void
  onView: (v: FloorView) => void
}

const STACK_GAP = 14

const elevation = (f: Floor) => FLOOR_GEOMETRY[f.id]?.elevation ?? f.level * 3.6

/** Hauteur d'un étage selon la vue : réelle, ou écartée en vue « Tous ». */
export function floorY(f: Floor, view: FloorView) {
  return view === 'all' ? f.level * STACK_GAP : elevation(f)
}

function floorState(f: Floor, view: FloorView, floors: Floor[]): FloorState {
  if (view === 'out') return 'hidden'
  if (view === 'all' || view === f.id) return 'focus'
  const cur = floors.find((x) => x.id === view)
  return cur && f.level < cur.level ? 'dim' : 'hidden'
}

export default function MapScene({ floors, zones, labelled, walls, showWalls, view, selected, onSelect, onView }: Props) {
  const byFloor = useMemo(() => {
    const m = new Map<string, Zone[]>()
    zones.forEach((z) => m.set(z.floorId, [...(m.get(z.floorId) ?? []), z]))
    return m
  }, [zones])
  const wallsByFloor = useMemo(() => {
    const m = new Map<string, Wall[]>()
    walls.forEach((w) => m.set(w.floorId, [...(m.get(w.floorId) ?? []), w]))
    return m
  }, [walls])

  return (
    <Canvas
      className="scene"
      shadows
      dpr={[1, 2]}
      camera={{ position: [92, 42, 58], fov: 40, near: 0.5, far: 900 }}
      onPointerMissed={() => onSelect(null)}
      gl={{ antialias: true }}
    >
      <color attach="background" args={['#0b1a2e']} />
      <fog attach="fog" args={['#0b1a2e', 180, 420]} />
      <Stars radius={300} depth={60} count={3000} factor={5} fade speed={0.4} />

      <hemisphereLight args={['#dbe8ff', '#36506f', 1.1]} />
      <directionalLight position={[60, 90, 40]} intensity={1.7} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}>
        <orthographicCamera attach="shadow-camera" args={[-90, 90, 90, -90, 1, 260]} />
      </directionalLight>

      <Site />
      <Shell visible={view === 'out'} walls={walls} onEnter={() => onView('rdc')} />

      <Suspense fallback={null}>
        {floors.map((f) => (
          <Floor3D
            key={f.id}
            floor={f}
            zones={byFloor.get(f.id) ?? []}
            labelled={labelled}
            walls={wallsByFloor.get(f.id) ?? []}
            showWalls={showWalls}
            y={floorY(f, view)}
            state={floorState(f, view, floors)}
            stacked={view === 'all'}
            selectedId={selected?.id}
            onSelect={onSelect}
            onPickFloor={(id) => onView(id)}
          />
        ))}
      </Suspense>

      <Snow area={260} height={80} count={5000} />
      <CameraRig floors={floors} view={view} selected={selected} />
    </Canvas>
  )
}

/** Déplace la caméra en douceur vers la vue demandée (extérieur, étage, local). */
function CameraRig({ floors, view, selected }: { floors: Floor[]; view: FloorView; selected: Zone | null }) {
  const controls = useRef<OrbitControlsImpl>(null)
  const goal = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null)

  useEffect(() => {
    if (selected) {
      const f = floors.find((fl) => fl.id === selected.floorId)
      if (!f) return
      const [x, z] = toWorld([selected.x, selected.y])
      const y = floorY(f, view)
      goal.current = { target: new THREE.Vector3(x, y, z), pos: new THREE.Vector3(x + 8, y + 32, z + 30) }
      return
    }
    if (view === 'out') {
      goal.current = { target: new THREE.Vector3(10, 3, 0), pos: new THREE.Vector3(92, 42, 58) }
    } else if (view === 'all') {
      const top = Math.max(0, ...floors.map((f) => f.level)) * STACK_GAP
      goal.current = { target: new THREE.Vector3(0, top / 2, 0), pos: new THREE.Vector3(60, top / 2 + 55, 95) }
    } else {
      const f = floors.find((fl) => fl.id === view)
      const y = f ? floorY(f, view) : 0
      goal.current = { target: new THREE.Vector3(0, y, 0), pos: new THREE.Vector3(8, y + 62, 52) }
    }
  }, [selected, view, floors])

  useFrame((_, dt) => {
    const c = controls.current
    if (!c || !goal.current) return
    const k = 1 - Math.exp(-dt * 3)
    c.target.lerp(goal.current.target, k)
    c.object.position.lerp(goal.current.pos, k)
    if (c.object.position.distanceToSquared(goal.current.pos) < 0.01) goal.current = null
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      maxPolarAngle={1.35}
      minDistance={12}
      maxDistance={260}
      onStart={() => (goal.current = null)}
    />
  )
}
