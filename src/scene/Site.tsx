import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { canvasTexture, shapeWorld } from './geometry'
import { ChristmasTree, Gift } from './Decorations'

/**
 * Abords du 2875 rue Hochelaga, d'après le plan de site (A.100) : stationnement et rue Hochelaga à l'est,
 * ruelle et maisons de la rue Wurtele au sud, voies ferrées et boisé au nord. Le tout sous la neige.
 * Mètres, x vers l'est, z vers le sud ; le bâtiment occupe x -30..30, z -17..12.
 */

const GROUND_Y = -0.36

function Flat({ pts, color, y = 0 }: { pts: [number, number][]; color: string; y?: number }) {
  const geo = useMemo(() => new THREE.ShapeGeometry(shapeWorld(pts)), [pts])
  return (
    <mesh geometry={geo} rotation-x={-Math.PI / 2} position-y={GROUND_Y + y} receiveShadow>
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  )
}

function Strip({ a, b, w, color, y = 0.02 }: { a: [number, number]; b: [number, number]; w: number; color: string; y?: number }) {
  const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz)
  const ox = (-dz / n) * (w / 2), oz = (dx / n) * (w / 2)
  return <Flat pts={[[a[0] + ox, a[1] + oz], [b[0] + ox, b[1] + oz], [b[0] - ox, b[1] - oz], [a[0] - ox, a[1] - oz]]} color={color} y={y} />
}

function StreetName({ text, at, angle }: { text: string; at: [number, number]; angle: number }) {
  const tex = useMemo(
    () =>
      canvasTexture(1024, 128, (g, w, h) => {
        g.fillStyle = 'rgba(255,255,255,.92)'
        g.font = 'bold 84px Inter, sans-serif'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillText(text, w / 2, h / 2 + 4)
      }),
    [text],
  )
  return (
    <mesh position={[at[0], GROUND_Y + 0.06, at[1]]} rotation={[-Math.PI / 2, 0, angle]}>
      <planeGeometry args={[22, 2.75]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  )
}

/** Maison de la rue Wurtele : boîte en brique, toit plat enneigé, fenêtres allumées. */
function House({ x, z, w, d, h, color }: { x: number; z: number; w: number; d: number; h: number; color: string }) {
  const tex = useMemo(
    () =>
      canvasTexture(256, 256, (g, W, H) => {
        g.fillStyle = color
        g.fillRect(0, 0, W, H)
        for (let r = 0; r < H; r += 8) { g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, r, W, 2) }
        ;[[0.15, 0.2], [0.6, 0.2], [0.15, 0.6], [0.6, 0.6]].forEach(([a, b], i) => {
          g.fillStyle = '#f3efe6'; g.fillRect(a * W - 4, b * H - 4, W * 0.25 + 8, H * 0.22 + 8)
          g.fillStyle = i % 3 === 0 ? '#ffd36b' : '#46586e'; g.fillRect(a * W, b * H, W * 0.25, H * 0.22)
        })
      }),
    [color],
  )
  return (
    <group position={[x, GROUND_Y, z]}>
      <mesh position-y={h / 2} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial map={tex} />
      </mesh>
      <mesh position-y={h + 0.12}>
        <boxGeometry args={[w + 0.3, 0.25, d + 0.3]} />
        <meshStandardMaterial color="#f6f9fc" />
      </mesh>
    </group>
  )
}

/** Sapins enneigés en instances (deux cônes : feuillage et neige). */
function Pines({ spots }: { spots: [number, number, number][] }) {
  const leaves = useRef<THREE.InstancedMesh>(null)
  const snow = useRef<THREE.InstancedMesh>(null)
  const trunks = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    const greens = ['#2f5e3a', '#3c6e44', '#284f33', '#456f3d'].map((c) => new THREE.Color(c))
    spots.forEach(([x, z, s], i) => {
      o.position.set(x, GROUND_Y + s * 2.2, z); o.scale.set(s, s, s); o.rotation.set(0, i, 0); o.updateMatrix()
      leaves.current!.setMatrixAt(i, o.matrix); leaves.current!.setColorAt(i, greens[i % 4])
      o.position.set(x, GROUND_Y + s * 3.3, z); o.scale.set(s * 0.62, s * 0.5, s * 0.62); o.updateMatrix()
      snow.current!.setMatrixAt(i, o.matrix)
      o.position.set(x, GROUND_Y + s * 0.4, z); o.scale.set(s, s, s); o.updateMatrix()
      trunks.current!.setMatrixAt(i, o.matrix)
    })
    ;[leaves, snow, trunks].forEach((r) => { r.current!.instanceMatrix.needsUpdate = true; r.current!.computeBoundingSphere() })
    if (leaves.current!.instanceColor) leaves.current!.instanceColor.needsUpdate = true
  }, [spots])
  return (
    <group>
      <instancedMesh ref={leaves} args={[undefined, undefined, spots.length]} castShadow>
        <coneGeometry args={[1.3, 3.6, 7]} />
        <meshStandardMaterial flatShading />
      </instancedMesh>
      <instancedMesh ref={snow} args={[undefined, undefined, spots.length]}>
        <coneGeometry args={[1.3, 2.2, 7]} />
        <meshStandardMaterial color="#f7fbff" flatShading />
      </instancedMesh>
      <instancedMesh ref={trunks} args={[undefined, undefined, spots.length]}>
        <cylinderGeometry args={[0.18, 0.22, 0.8, 5]} />
        <meshStandardMaterial color="#5b3a1e" />
      </instancedMesh>
    </group>
  )
}

/** Voitures stationnées, avec de la neige sur le toit. */
function Cars({ cars }: { cars: { x: number; z: number; rot: number; color: string }[] }) {
  return (
    <group>
      {cars.map((c, i) => (
        <group key={i} position={[c.x, GROUND_Y, c.z]} rotation-y={c.rot}>
          <mesh position-y={0.55} castShadow>
            <boxGeometry args={[4.3, 0.75, 1.8]} />
            <meshStandardMaterial color={c.color} metalness={0.3} roughness={0.5} />
          </mesh>
          <mesh position={[-0.2, 1.15, 0]}>
            <boxGeometry args={[2.3, 0.5, 1.6]} />
            <meshStandardMaterial color="#8fb4c9" />
          </mesh>
          <mesh position={[-0.2, 1.45, 0]}>
            <boxGeometry args={[2.35, 0.12, 1.65]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** Lampadaire à lumière chaude. */
function Lamp({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, GROUND_Y, z]}>
      <mesh position-y={2.5}>
        <cylinderGeometry args={[0.07, 0.09, 5, 6]} />
        <meshStandardMaterial color="#2b2d31" />
      </mesh>
      <mesh position-y={5.05}>
        <sphereGeometry args={[0.28, 10, 8]} />
        <meshStandardMaterial color="#ffd89a" emissive="#ffb347" emissiveIntensity={2.5} toneMapped={false} />
      </mesh>
    </group>
  )
}

// voies ferrées : parallèles au mur biais de l'aile ouest, au nord du bâtiment
const RAIL_A: [number, number] = [-95, -10]
const RAIL_B: [number, number] = [110, -44]
const railAt = (x: number, off: number): [number, number] => {
  const t = (x - RAIL_A[0]) / (RAIL_B[0] - RAIL_A[0])
  return [x, RAIL_A[1] + (RAIL_B[1] - RAIL_A[1]) * t + off]
}

export default function Site() {
  const pines = useMemo(() => {
    let seed = 11
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const out: [number, number, number][] = []
    // boisé de part et d'autre des voies
    for (let x = -90; x < 105; x += 3.2) {
      for (const off of [-9, -12.5, -16, 7.5]) {
        if (rnd() < 0.25) continue
        const [px, pz] = railAt(x + rnd() * 2, off + rnd() * 2.5)
        if (off > 0 && px > -32 && px < 34 && pz > -26) continue // pas sur le bâtiment
        out.push([px, pz, 0.8 + rnd() * 0.7])
      }
    }
    // arbres isolés : cours arrière, abords de la rue Hochelaga
    ;[[-40, 5], [-44, 16], [62, -20], [62, -2], [62, 18], [44, 28], [-20, 44], [5, 45], [30, 44]].forEach(([x, z]) => out.push([x, z, 0.9 + rnd() * 0.5]))
    return out
  }, [])

  const cars = useMemo(() => {
    const colors = ['#c3283f', '#2b2d31', '#f4f3ef', '#3f55f5', '#8b8f94', '#1f7a4d']
    const out: { x: number; z: number; rot: number; color: string }[] = []
    ;[-20, -14.5, -9, 15, 20.5].forEach((z, i) => out.push({ x: 36.5, z, rot: 0, color: colors[i % 6] }))
    ;[-22, -16, 0, 6].forEach((z, i) => out.push({ x: 43.5, z, rot: 0, color: colors[(i + 3) % 6] }))
    ;[-20, -2, 26].forEach((z, i) => out.push({ x: 55.5, z, rot: Math.PI / 2 + 0.02, color: colors[(i + 2) % 6] }))
    return out
  }, [])

  const houses = useMemo(() => {
    const cols = ['#b7664a', '#c9bfae', '#8d6f62', '#d8d2c4', '#a65a44', '#cfc6b4']
    const out: { x: number; z: number; w: number; d: number; h: number; color: string }[] = []
    let x = -40
    let i = 0
    while (x < 28) {
      const w = 7 + ((i * 5) % 3)
      out.push({ x: x + w / 2, z: 24.5, w: w - 0.6, d: 7, h: 4.8 + ((i * 7) % 3) * 0.8, color: cols[i % cols.length] })
      x += w
      i++
    }
    x = -60
    while (x < 40) {
      const w = 7.5
      out.push({ x: x + w / 2, z: 46, w: w - 0.6, d: 8, h: 5.5 + ((i * 3) % 3), color: cols[i % cols.length] })
      x += w
      i++
    }
    return out
  }, [])

  const sleepers = useMemo(() => {
    const out: [number, number][] = []
    for (let x = RAIL_A[0]; x < RAIL_B[0]; x += 1.6) out.push(railAt(x, 0))
    return out
  }, [])
  const railAngle = Math.atan2(RAIL_B[1] - RAIL_A[1], RAIL_B[0] - RAIL_A[0])

  return (
    <group>
      {/* sol enneigé */}
      <mesh rotation-x={-Math.PI / 2} position-y={GROUND_Y - 0.02} receiveShadow>
        <circleGeometry args={[220, 64]} />
        <meshStandardMaterial color="#eaf1f8" roughness={1} />
      </mesh>
      {/* stationnement et cour, à l'est */}
      <Flat pts={[[30.5, -24], [49, -24], [49, 28.5], [36, 28.5], [36, 13.2], [30.5, 13.2]]} color="#b5bcc6" y={0.01} />
      {[-23, -17.5, -12, -6.5, -1, 4.5, 10, 15.5, 21].map((z) => (
        <Strip key={z} a={[34, z]} b={[39, z]} w={0.12} color="#f2f4f7" y={0.03} />
      ))}
      {/* rue Hochelaga */}
      <Flat pts={[[49, -120], [51.5, -120], [51.5, 120], [49, 120]]} color="#d3d7dd" y={0.02} />
      <Flat pts={[[51.5, -120], [63.5, -120], [63.5, 120], [51.5, 120]]} color="#5b5f68" y={0.015} />
      <Flat pts={[[63.5, -120], [66, -120], [66, 120], [63.5, 120]]} color="#d3d7dd" y={0.02} />
      <Strip a={[57.35, -120]} b={[57.35, 120]} w={0.14} color="#fccb1e" y={0.04} />
      <Strip a={[57.65, -120]} b={[57.65, 120]} w={0.14} color="#fccb1e" y={0.04} />
      <StreetName text="RUE HOCHELAGA" at={[60.5, 6]} angle={Math.PI / 2} />
      {/* ruelle au sud */}
      <Flat pts={[[-40, 13.2], [49, 13.2], [49, 17.5], [-40, 17.5]]} color="#9aa1ab" y={0.012} />
      {/* rue Wurtele */}
      <Flat pts={[[-120, 30], [49, 30], [49, 40], [-120, 40]]} color="#5b5f68" y={0.015} />
      <Flat pts={[[-120, 28.5], [49, 28.5], [49, 30], [-120, 30]]} color="#d3d7dd" y={0.02} />
      <Strip a={[-120, 35]} b={[49, 35]} w={0.14} color="#f2f4f7" y={0.04} />
      <StreetName text="RUE WURTELE" at={[-5, 37.6]} angle={0} />

      {/* voies ferrées */}
      <Strip a={RAIL_A} b={RAIL_B} w={7.5} color="#a9a397" y={0.03} />
      {sleepers.map(([x, z], i) => (
        <mesh key={i} position={[x, GROUND_Y + 0.1, z]} rotation-y={-railAngle}>
          <boxGeometry args={[0.25, 0.08, 6.4]} />
          <meshStandardMaterial color="#6b5a47" />
        </mesh>
      ))}
      {[-2.2, -0.8, 0.8, 2.2].map((off) => (
        <Strip key={off} a={railAt(RAIL_A[0], off)} b={railAt(RAIL_B[0], off)} w={0.12} color="#4a4a48" y={0.16} />
      ))}

      {houses.map((h, i) => <House key={i} {...h} />)}
      <Pines spots={pines} />
      <Cars cars={cars} />
      {[-90, -50, -10, 30, 70].map((z) => <Lamp key={z} x={50.2} z={z} />)}
      {[-30, 0, 30].map((x) => <Lamp key={x} x={x} z={29.2} />)}

      {/* grand sapin devant l'entrée, rue Hochelaga */}
      <ChristmasTree position={[40, GROUND_Y, 27.5]} scale={1.6} />
      <Gift position={[42.5, GROUND_Y, 29.5]} />
      <Gift position={[37.6, GROUND_Y, 30]} color="#1f7a4d" ribbon="#c8102e" size={0.7} />
      <Gift position={[41.2, GROUND_Y, 31]} color="#2a5caa" ribbon="#ffffff" size={0.6} />
      {/* bonhomme de neige */}
      <group position={[-36, GROUND_Y, 10]}>
        <mesh position-y={0.9}><sphereGeometry args={[0.95, 16, 12]} /><meshStandardMaterial color="#ffffff" /></mesh>
        <mesh position-y={2.2}><sphereGeometry args={[0.65, 16, 12]} /><meshStandardMaterial color="#ffffff" /></mesh>
        <mesh position-y={3.1}><sphereGeometry args={[0.45, 16, 12]} /><meshStandardMaterial color="#ffffff" /></mesh>
        <mesh position={[0.45, 3.1, 0]} rotation-z={-Math.PI / 2}><coneGeometry args={[0.08, 0.45, 8]} /><meshStandardMaterial color="#ff8c1a" /></mesh>
        <mesh position-y={3.55}><cylinderGeometry args={[0.35, 0.35, 0.5, 12]} /><meshStandardMaterial color="#1d1d1d" /></mesh>
        <mesh position-y={2.7}><torusGeometry args={[0.5, 0.1, 8, 16]} /><meshStandardMaterial color="#c8102e" /></mesh>
      </group>
    </group>
  )
}
