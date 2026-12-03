import { Html } from '@react-three/drei'
import type { Zone } from '../types'
import { CATEGORY } from '../theme'

interface Props {
  zone: Zone
  position: [number, number, number]
  selected: boolean
  onSelect: (z: Zone) => void
}

export default function ZonePin({ zone, position, selected, onSelect }: Props) {
  const color = CATEGORY[zone.category].color
  const small = zone.category === 'service'
  return (
    <group position={position}>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 1.2, 6]} />
        <meshStandardMaterial color="#e8d9a8" />
      </mesh>
      <Html position={[0, 1.3, 0]} center zIndexRange={[selected ? 60 : 50, 0]} style={{ pointerEvents: 'auto' }}>
        <button
          className={`pin${selected ? ' pin-selected' : ''}${small ? ' pin-small' : ''}`}
          style={{ ['--pin' as string]: color }}
          onClick={(e) => {
            e.stopPropagation()
            onSelect(zone)
          }}
          title={zone.workshop?.name ?? zone.label}
        >
          <span className="pin-code">{zone.code ?? '•'}</span>
          <span className="pin-label">{zone.workshop?.name ?? zone.label}</span>
        </button>
      </Html>
    </group>
  )
}
