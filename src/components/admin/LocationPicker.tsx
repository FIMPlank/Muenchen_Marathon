import { useEffect } from 'react'
import { Circle, CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet'

type LatLng = { lat: number; lng: number }

function ClickToSet({ onPick }: { onPick: (p: LatLng) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) }) })
  return null
}

/** keeps the view on the pin and fixes size after the sheet animation */
function Sync({ pos }: { pos: LatLng }) {
  const map = useMap()
  useEffect(() => {
    const id = setTimeout(() => map.invalidateSize(), 480)
    return () => clearTimeout(id)
  }, [map])
  useEffect(() => {
    if (!map.getBounds().pad(-0.2).contains([pos.lat, pos.lng])) map.panTo([pos.lat, pos.lng])
  }, [map, pos.lat, pos.lng])
  return null
}

/** Small map: tap to place the checkpoint pin; shows the check-in radius. */
export function LocationPicker({ value, radius, onChange }: { value: LatLng; radius: number; onChange: (p: LatLng) => void }) {
  return (
    <div className="relative h-56 overflow-hidden rounded-[1.1rem] border border-paper/10 sm:h-64">
      <MapContainer center={[value.lat, value.lng]} zoom={16} zoomControl={false} attributionControl={false} className="h-full w-full">
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" className="map-tiles-premium" maxZoom={19} />
        <Circle center={[value.lat, value.lng]} radius={radius} pathOptions={{ color: '#6db7ff', weight: 1.5, fillColor: '#3e9bf7', fillOpacity: 0.12 }} />
        <CircleMarker center={[value.lat, value.lng]} radius={9} pathOptions={{ color: '#f3eee4', weight: 2.5, fillColor: '#ff3d2e', fillOpacity: 1 }} />
        <ClickToSet onPick={onChange} />
        <Sync pos={value} />
      </MapContainer>
      <div className="pointer-events-none absolute left-3 top-3 z-[500] rounded-full bg-ink-950/80 px-3 py-1.5 font-condensed text-[0.66rem] tracking-[0.14em] text-paper-dim">
        {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
      </div>
    </div>
  )
}
