import { useEffect, useMemo, useState } from 'react'
import { loadMapData } from './lib/api'
import type { MapData, Zone } from './types'
import MapScene from './scene/MapScene'
import Header from './components/Header'
import FloorSwitcher from './components/FloorSwitcher'
import ZonePanel from './components/ZonePanel'
import Legend from './components/Legend'

export type FloorView = string | 'all'

export default function App() {
  const [data, setData] = useState<MapData | null>(null)
  const [view, setView] = useState<FloorView>('rdc')
  const [selected, setSelected] = useState<Zone | null>(null)
  const [showServices, setShowServices] = useState(false)

  useEffect(() => {
    loadMapData().then((d) => {
      setData(d)
      if (d.floors.length && !d.floors.some((f) => f.id === 'rdc')) setView(d.floors[0].id)
    })
  }, [])

  const zones = useMemo(
    () => (data?.zones ?? []).filter((z) => showServices || z.category !== 'service' || z.id === selected?.id),
    [data, showServices, selected],
  )

  const selectZone = (z: Zone | null) => {
    setSelected(z)
    if (z && view !== z.floorId) setView(z.floorId)
  }

  if (!data) {
    return <div className="loading">🎄 Chargement de la carte…</div>
  }

  return (
    <div className="app">
      <MapScene floors={data.floors} zones={zones} view={view} selected={selected} onSelect={selectZone} onPickFloor={(id) => { setView(id); setSelected(null) }} />
      <Header zones={data.zones} floors={data.floors} onPick={selectZone} demo={data.source === 'demo'} />
      <FloorSwitcher floors={data.floors} view={view} onChange={(v) => { setView(v); setSelected(null) }} />
      <Legend showServices={showServices} onToggleServices={() => setShowServices((s) => !s)} />
      {selected && (
        <ZonePanel zone={selected} floor={data.floors.find((f) => f.id === selected.floorId)} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}
