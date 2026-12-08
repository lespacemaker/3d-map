import { useEffect, useMemo, useState } from 'react'
import { loadMapData } from './lib/api'
import { withContours } from './data/building'
import { initStore, useMapData } from './lib/store'
import type { MapData, Zone } from './types'
import MapScene from './scene/MapScene'
import Header from './components/Header'
import FloorSwitcher from './components/FloorSwitcher'
import ZonePanel from './components/ZonePanel'
import Legend from './components/Legend'
import Editor from './editor/Editor'
import AdminGate from './editor/AdminGate'
import ManagerPage from './manager/ManagerPage'
import Recap from './admin/Recap'
import Feedback from './components/Feedback'
import { startSync } from './lib/sync'
import { loadOptions } from './lib/options'
import { parents } from './lib/nesting'

/** 'out' : bâtiment fermé vu de l'extérieur ; 'all' : étages écartés ; sinon l'id d'un étage. */
export type FloorView = 'out' | 'all' | string

const useHash = () => {
  const [hash, setHash] = useState(() => location.hash)
  useEffect(() => {
    const on = () => setHash(location.hash)
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return hash
}

export default function App() {
  const [original, setOriginal] = useState<MapData | null>(null)
  const data = useMapData()
  const hash = useHash()
  const [view, setView] = useState<FloorView>('out')
  const [selected, setSelected] = useState<Zone | null>(null)
  const [showServices, setShowServices] = useState(false)
  const [showWalls, setShowWalls] = useState(true)
  const [showPrivate, setShowPrivate] = useState(true)
  const [showExits, setShowExits] = useState(true)
  const [showFirstAid, setShowFirstAid] = useState(true)
  const [showAmenities, setShowAmenities] = useState(true)

  useEffect(() => {
    loadMapData().then((raw) => {
      const d = withContours(raw)
      setOriginal(d)
      initStore(d)
      startSync(d)
      loadOptions()
    })
  }, [])

  const labelled = useMemo(
    () => new Set((data?.zones ?? []).filter((z) => showServices || !['service', 'corridor', 'escalier'].includes(z.category)).map((z) => z.id)),
    [data, showServices],
  )
  const nest = useMemo(() => parents(data?.zones ?? []), [data?.zones])
  // garder la fiche ouverte à jour si le local a été modifié
  const current = selected && data ? data.zones.find((z) => z.id === selected.id) ?? null : null

  const selectZone = (z: Zone | null) => {
    setSelected(z)
    if (z?.category === 'prive') setShowPrivate(true)
    if (z && view !== z.floorId) setView(z.floorId)
  }
  const changeView = (v: FloorView) => {
    setView(v)
    setSelected(null)
  }

  if (!data || !original) return <div className="loading">🎄 Chargement de la carte…</div>

  if (hash === '#atelier') return <ManagerPage onExit={() => { location.hash = '' }} />

  if (hash === '#recap') {
    return (
      <AdminGate onExit={() => { location.hash = '' }} enabled={data.source === 'supabase'}>
        {(uid) => (uid ? <Recap userId={uid} /> : <div className="gate"><div className="gate-card">Le récapitulatif demande Supabase (pas disponible avec les données de démo).</div></div>)}
      </AdminGate>
    )
  }

  if (hash === '#organisateur') {
    const exit = () => { location.hash = ''; if (view === 'out') setView('rdc') }
    return (
      <AdminGate onExit={exit} enabled={data.source === 'supabase'}>
        <Editor data={data} original={original} onExit={exit} />
      </AdminGate>
    )
  }

  return (
    <div className="app">
      <MapScene
        floors={data.floors}
        zones={data.zones.filter((z) => (showPrivate || z.category !== 'prive') && (showExits || z.category !== 'sortie') && (showFirstAid || z.category !== 'secours') && (showAmenities || (z.category !== 'toilettes' && z.category !== 'conciergerie')))}
        walls={data.walls}
        labelled={labelled}
        showWalls={showWalls}
        view={view}
        selected={current}
        onSelect={selectZone}
        onView={changeView}
      />
      <Header zones={data.zones} floors={data.floors} onPick={selectZone} demo={data.source === 'demo'} />
      <FloorSwitcher floors={data.floors} view={view} onChange={changeView} />
      {view === 'out' && (
        <div className="hint">
          <div>Bienvenue au <strong>2875, rue Hochelaga</strong> !</div>
          <button onClick={() => changeView('rdc')}>Entrer dans le bâtiment →</button>
        </div>
      )}
      {view !== 'out' && (
        <Legend showAmenities={showAmenities} onToggleAmenities={() => setShowAmenities((v) => !v)} showFirstAid={showFirstAid} onToggleFirstAid={() => setShowFirstAid((v) => !v)} showExits={showExits} onToggleExits={() => setShowExits((v) => !v)} showPrivate={showPrivate} onTogglePrivate={() => { setShowPrivate((p) => !p); if (current?.category === 'prive') setSelected(null) }} showServices={showServices} onToggleServices={() => setShowServices((s) => !s)} walls={showWalls} onToggleWalls={() => setShowWalls((w) => !w)} />
      )}
      {data.source === 'supabase' && (
        <Feedback
          raised={view !== 'out'}
          context={[view === 'out' ? 'Extérieur' : view === 'all' ? 'Tous les étages' : data.floors.find((f) => f.id === view)?.name, current && (current.workshop?.name ?? current.label) + (current.code ? ` (${current.code})` : '')].filter(Boolean).join(' · ')}
        />
      )}
      {current && (
        <ZonePanel
          zone={current}
          floor={data.floors.find((f) => f.id === current.floorId)}
          inner={data.zones.filter((z) => nest.get(z.id) === current.id)}
          parent={data.zones.find((z) => z.id === nest.get(current.id))}
          all={data.zones}
          onPick={selectZone}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
