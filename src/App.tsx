import { useEffect, useMemo, useState } from 'react'
import { loadMapData } from './lib/api'
import type { MapData, Zone } from './types'
import MapScene from './scene/MapScene'
import Header from './components/Header'
import FloorSwitcher from './components/FloorSwitcher'
import ZonePanel from './components/ZonePanel'
import Legend from './components/Legend'

/** 'out' : bâtiment fermé vu de l'extérieur ; 'all' : étages écartés ; sinon l'id d'un étage. */
export type FloorView = 'out' | 'all' | string

export default function App() {
  const [data, setData] = useState<MapData | null>(null)
  const [view, setView] = useState<FloorView>('out')
  const [selected, setSelected] = useState<Zone | null>(null)
  const [showServices, setShowServices] = useState(false)
  const [walls, setWalls] = useState(true)

  useEffect(() => {
    loadMapData().then(setData)
  }, [])

  const labelled = useMemo(
    () => new Set((data?.zones ?? []).filter((z) => showServices || z.category !== 'service').map((z) => z.id)),
    [data, showServices],
  )

  const selectZone = (z: Zone | null) => {
    setSelected(z)
    if (z && view !== z.floorId) setView(z.floorId)
  }
  const changeView = (v: FloorView) => {
    setView(v)
    setSelected(null)
  }

  if (!data) return <div className="loading">🎄 Chargement de la carte…</div>

  return (
    <div className="app">
      <MapScene floors={data.floors} zones={data.zones} labelled={labelled} walls={walls} view={view} selected={selected} onSelect={selectZone} onView={changeView} />
      <Header zones={data.zones} floors={data.floors} onPick={selectZone} demo={data.source === 'demo'} />
      <FloorSwitcher floors={data.floors} view={view} onChange={changeView} />
      {view === 'out' && (
        <div className="hint">
          <div>Bienvenue au <strong>2875, rue Hochelaga</strong> !</div>
          <button onClick={() => changeView('rdc')}>Entrer dans le bâtiment →</button>
        </div>
      )}
      {view !== 'out' && <Legend showServices={showServices} onToggleServices={() => setShowServices((s) => !s)} walls={walls} onToggleWalls={() => setWalls((w) => !w)} />}
      {selected && <ZonePanel zone={selected} floor={data.floors.find((f) => f.id === selected.floorId)} onClose={() => setSelected(null)} />}
    </div>
  )
}
