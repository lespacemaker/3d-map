import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useLoader, type ThreeEvent } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import type { Floor, Wall, Zone } from '../types'
import { FLOOR_GEOMETRY, footprintsOf, toWorld, type FloorGeometry } from '../data/building'
import { CATEGORY, ICON_MARKERS, POINT_CATEGORIES } from '../theme'
import { inside } from '../lib/nesting'
import { createPlanMaterial } from './planMaterial'
import { planUV, polygonArea, shapeFrom, wallsGeometry } from './geometry'
import Garland from './Garland'
import { parents } from '../lib/nesting'
import Stairs from './Stairs'
import { rankOf } from '../lib/priority'

export type FloorState = 'focus' | 'dim' | 'hidden'

interface Props {
  floor: Floor
  zones: Zone[]
  /** Locaux qui affichent une étiquette */
  labelled: Set<string>
  /** Murs intérieurs de l'étage */
  walls: Wall[]
  /** Afficher les cloisons et murs extérieurs */
  showWalls: boolean
  y: number
  state: FloorState
  stacked: boolean
  selectedId?: string
  onSelect: (z: Zone) => void
  onPickFloor: (id: string) => void
}

const SLAB = 0.35
const FULL_FRAME: FloorGeometry = { elevation: 0, height: 3.6, footprints: [[[0.03, 0.25], [0.97, 0.25], [0.97, 0.95], [0.03, 0.95]]] }

/** Un étage : dalle avec le plan, locaux colorés et cloisonnés, étiquettes. */
export default function Floor3D({ floor, zones, labelled, walls, showWalls, y, state, stacked, selectedId, onSelect, onPickFloor }: Props) {
  const contours = useMemo(() => footprintsOf(floor.id, walls), [floor.id, walls])
  const geom = useMemo<FloorGeometry>(() => {
    const g = FLOOR_GEOMETRY[floor.id] ?? FULL_FRAME
    return contours.length ? { ...g, footprints: contours } : g
  }, [floor.id, contours])
  const inner = useMemo(() => walls.filter((w) => !w.contour), [walls])
  const texture = useLoader(THREE.TextureLoader, floor.planUrl)
  const [hovered, setHovered] = useState<string | null>(null)

  // ---------------------------------------------------------------- matériaux (tous fondus ensemble)
  const mats = useMemo(() => {
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    const plan = createPlanMaterial(texture, floor.planRect)
    const side = new THREE.MeshStandardMaterial({ color: '#d9d2c3', transparent: true })
    const wall = new THREE.MeshStandardMaterial({ color: '#fbf7ee', roughness: 0.9, transparent: true })
    const outer = new THREE.MeshStandardMaterial({ color: '#8a2232', roughness: 0.8, transparent: true })
    return { plan, side, wall, outer }
  }, [texture, floor.planRect])
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats])

  // ---------------------------------------------------------------- géométries
  // zones « vide » (trémie de la mezzanine…) : trous dans la dalle, on voit l'étage du dessous
  const voids = useMemo(() => zones.filter((z) => z.category === 'vide' && z.polygon && z.polygon.length >= 3), [zones])
  const slabs = useMemo(
    () =>
      geom.footprints.map((fp) => {
        const shape = shapeFrom(fp)
        voids.filter((z) => inside([z.x, z.y], fp)).forEach((z) => shape.holes.push(shapeFrom(z.polygon!)))
        const g = new THREE.ExtrudeGeometry(shape, { depth: SLAB, bevelEnabled: false })
        return planUV(g)
      }),
    [geom, voids],
  )
  const rooms = useMemo(() => zones.filter((z) => z.polygon && z.polygon.length >= 3 && z.category !== 'vide'), [zones])
  // un local dessiné dans un autre (atelier privé dans « Ateliers ») passe au-dessus, pour le voir et le cliquer
  const depth = useMemo(() => {
    const up = parents(zones)
    const d = new Map<string, number>()
    for (const z of zones) {
      let n = 0
      for (let id = up.get(z.id); id && n < 5; id = up.get(id)) n++
      // les ateliers généraux et espaces communs passent toujours au-dessus des ateliers privés
      d.set(z.id, n + rankOf(z) * 6)
    }
    return d
  }, [zones])
  const innerWalls = useMemo(() => (inner.length ? wallsGeometry(inner.map((w) => w.points), 1.1, 0.12, false) : null), [inner])
  const outerWalls = useMemo(() => wallsGeometry(geom.footprints, 1.5, 0.3), [geom])
  const roomGeoms = useMemo(() => new Map(rooms.map((z) => {
    // un local qui contient un vide (la mezzanine autour de sa trémie) est percé lui aussi
    const shape = shapeFrom(z.polygon!)
    voids.filter((v) => inside([v.x, v.y], z.polygon!)).forEach((v) => shape.holes.push(shapeFrom(v.polygon!)))
    return [z.id, new THREE.ShapeGeometry(shape)]
  })), [rooms, voids])
  const rings = useMemo(() => geom.footprints.map((fp) => fp.map(toWorld)), [geom])
  useEffect(
    () => () => {
      slabs.forEach((g) => g.dispose())
      innerWalls?.dispose()
      outerWalls.dispose()
      roomGeoms.forEach((g) => g.dispose())
    },
    [slabs, innerWalls, outerWalls, roomGeoms],
  )

  // ---------------------------------------------------------------- animation : hauteur et fondu
  const group = useRef<THREE.Group>(null)
  const fade = useRef(state === 'hidden' ? 0 : state === 'dim' ? 0.3 : 1)
  const roomMats = useRef(new Map<string, THREE.MeshStandardMaterial>())
  const [opacity, setOpacity] = useState(fade.current)

  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    const k = 1 - Math.exp(-dt * 6)
    g.position.y += (y - g.position.y) * k
    const target = state === 'hidden' ? 0 : state === 'dim' ? 0.3 : 1
    fade.current += (target - fade.current) * k
    const f = fade.current
    mats.plan.uniforms.opacity.value = f
    ;[mats.side, mats.wall, mats.outer].forEach((m) => {
      m.opacity = f
      m.depthWrite = f > 0.95
    })
    roomMats.current.forEach((m, id) => {
      const active = id === hovered || id === selectedId
      m.opacity = f * (active ? 0.75 : 0.32)
      m.emissiveIntensity = active ? 0.35 : 0
    })
    g.visible = f > 0.02
    if (Math.abs(f - opacity) > 0.05) setOpacity(f)
  })

  const interactive = state === 'focus' && !stacked
  const pick = (z: Zone) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (stacked) onPickFloor(floor.id)
    else if (interactive) onSelect(z)
  }
  const hover = (id: string | null) => (e: ThreeEvent<PointerEvent>) => {
    if (!interactive && !stacked) return
    e.stopPropagation()
    if (id)setHovered(id)
    document.body.style.cursor = id ? 'pointer' : ''
  }

  const tagCorner = useMemo(() => {
    const all = geom.footprints.flat().map(toWorld)
    return all.reduce((a, b) => (b[0] + b[1] > a[0] + a[1] ? b : a))
  }, [geom])

  return (
    <group ref={group} position={[0, y, 0]}>
      {slabs.map((g, i) => (
        <mesh
          key={i}
          geometry={g}
          material={[mats.plan, mats.side]}
          rotation-x={-Math.PI / 2}
          position-y={-SLAB}
          receiveShadow
          onClick={stacked ? (e) => { e.stopPropagation(); onPickFloor(floor.id) } : undefined}
          onPointerOver={stacked ? hover('__floor') : undefined}
          onPointerOut={stacked ? hover(null) : undefined}
        />
      ))}
      <mesh geometry={outerWalls} material={mats.outer} castShadow visible={showWalls} />
      {innerWalls && <mesh geometry={innerWalls} material={mats.wall} castShadow visible={showWalls} />}
      {rooms.map((z) => (
        <mesh
          key={z.id}
          geometry={roomGeoms.get(z.id)}
          rotation-x={-Math.PI / 2}
          position-y={0.03 + (depth.get(z.id) ?? 0) * 0.005}
          renderOrder={2 + (depth.get(z.id) ?? 0)}
          onClick={pick(z)}
          onPointerOver={hover(z.id)}
          onPointerOut={hover(null)}
        >
          <meshStandardMaterial
            ref={(m: THREE.MeshStandardMaterial | null) => {
              if (m) roomMats.current.set(z.id, m)
              else roomMats.current.delete(z.id)
            }}
            color={CATEGORY[z.category].color}
            emissive={CATEGORY[z.category].color}
            transparent
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-1}
          />
        </mesh>
      ))}
      {rooms.filter((z) => z.category === 'escalier').map((z) => (
        <Stairs key={`st-${z.id}`} zone={z} opacity={opacity} active={z.id === selectedId || z.id === hovered} onClick={pick(z)} />
      ))}
      {rings.map((ring, i) => (
        <Garland key={i} ring={ring} y={showWalls ? 1.55 : 0.15} spacing={1.4} size={0.13} opacity={opacity} />
      ))}

      {stacked && state !== 'hidden' && (
        <Html position={[tagCorner[0], 1.6, tagCorner[1]]} zIndexRange={[40, 0]}>
          <button className="floor-tag" onClick={() => onPickFloor(floor.id)}>{floor.name} →</button>
        </Html>
      )}
      {zones.filter((z) => z.category === 'sortie').map((z) => {
        const [x, zz] = toWorld([z.x, z.y])
        return (
          <group key={`exit-${z.id}`} position={[x, 0, zz]}>
            <mesh position-y={2.1} castShadow>
              <boxGeometry args={[0.9, 0.35, 0.12]} />
              <meshStandardMaterial color="#12a150" emissive="#12a150" emissiveIntensity={0.6} transparent opacity={opacity} />
            </mesh>
            {state !== 'hidden' && !stacked && opacity > 0.5 && (
              <Html position={[0, 2.6, 0]} center zIndexRange={[55, 0]}>
                <button className="exit-sign" onClick={(e) => { e.stopPropagation(); if (interactive) onSelect(z) }} title={z.label}>🏃 SORTIE</button>
              </Html>
            )}
          </group>
        )
      })}
      {zones.filter((z) => ICON_MARKERS[z.category]).map((z) => {
        const [x, zz] = toWorld([z.x, z.y])
        const m = ICON_MARKERS[z.category]!
        const c = CATEGORY[z.category].color
        return (
          <group key={`mk-${z.id}`} position={[x, 0, zz]}>
            <mesh position-y={1.7} castShadow>
              <boxGeometry args={[0.6, 0.6, 0.08]} />
              <meshStandardMaterial color="#ffffff" transparent opacity={opacity} />
            </mesh>
            {z.category === 'secours' ? (
              <>
                <mesh position={[0, 1.7, 0.05]}>
                  <boxGeometry args={[0.44, 0.14, 0.02]} />
                  <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.5} transparent opacity={opacity} />
                </mesh>
                <mesh position={[0, 1.7, 0.05]}>
                  <boxGeometry args={[0.14, 0.44, 0.02]} />
                  <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.5} transparent opacity={opacity} />
                </mesh>
              </>
            ) : (
              <mesh position={[0, 1.7, 0.05]}>
                <boxGeometry args={[0.44, 0.44, 0.02]} />
                <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.4} transparent opacity={opacity} />
              </mesh>
            )}
            {state !== 'hidden' && !stacked && opacity > 0.5 && (
              <Html position={[0, 2.25, 0]} center zIndexRange={[55, 0]}>
                <button className={`icon-sign${m.solid ? ' icon-sign-solid' : ''}`} style={{ ['--c' as string]: c }}
                  onClick={(e) => { e.stopPropagation(); if (interactive) onSelect(z) }} title={z.label} aria-label={z.label}>
                  <b>{m.icon}</b><span>{m.text}</span>
                </button>
              </Html>
            )}
          </group>
        )
      })}
      {interactive &&
        zones.filter((z) => !POINT_CATEGORIES.includes(z.category) && z.category !== 'vide').map((z) => {
          const [x, zz] = toWorld([z.x, z.y])
          const big = z.polygon ? polygonArea(z.polygon) > 55 : false
          const active = z.id === hovered || z.id === selectedId
          if (!labelled.has(z.id) && !active) return null
          return (
            <Html key={z.id} position={[x, 1.5, zz]} center zIndexRange={[active ? 60 : z.category === 'prive' ? 40 : 50, 0]}>
              <button
                className={`pin${active ? ' pin-selected' : ''}${big ? ' pin-big' : ''}${z.category === 'service' ? ' pin-small' : ''}${z.category === 'prive' ? ' pin-private' : ''}`}
                style={{ ['--pin' as string]: CATEGORY[z.category].color }}
                onClick={(e) => { e.stopPropagation(); onSelect(z) }}
                onPointerEnter={() => setHovered(z.id)}
                onPointerLeave={() => setHovered(null)}
                title={z.workshop?.name ?? z.label}
              >
                {z.code && <span className="pin-code">{z.code}</span>}
                <span className="pin-label">{z.workshop?.name ?? z.label}</span>
              </button>
            </Html>
          )
        })}
    </group>
  )
}
