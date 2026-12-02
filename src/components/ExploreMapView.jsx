import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps'
import { ExternalLink, Navigation } from 'lucide-react'
import PropertyImage from './PropertyImage'
import { BENGALURU_CENTER, LISTING_STATUS_LABELS } from '../data/demoData'
import {
  formatRentLabel,
  getGoogleMapsDirectionsUrl,
  getGoogleMapsSearchUrl,
} from '../utils/contactLinks'

function MapViewportAdjuster({ markers }) {
  const map = useMap()

  useEffect(() => {
    if (!map || !markers || markers.length === 0) return
    if (markers.length === 1) {
      map.panTo(markers[0].resolvedLocation)
      map.setZoom(14)
      return
    }
    if (window.google?.maps?.LatLngBounds) {
      const bounds = new window.google.maps.LatLngBounds()
      markers.forEach((m) => bounds.extend(m.resolvedLocation))
      map.fitBounds(bounds, 48)
    }
  }, [map, markers])

  return null
}

export default function ExploreMapView({ properties }) {
  const placesLib = useMapsLibrary('places')
  const [selectedId, setSelectedId] = useState(null)
  const [sessionCoords, setSessionCoords] = useState({})
  const [resolvingCount, setResolvingCount] = useState(0)
  const attemptedRef = useRef({})

  const hasApiKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY)

  // Resolve real coordinates via Google Places Text Search (New) in ephemeral session memory
  // only for listings with a genuine address that don't yet have stored coordinates.
  useEffect(() => {
    if (!hasApiKey || !placesLib?.Place || properties.length === 0) return

    const candidates = properties
      .filter(
        (p) =>
          !(p.location && typeof p.location.lat === 'number' && typeof p.location.lng === 'number') &&
          Boolean(p.address && p.address.trim()) &&
          !attemptedRef.current[p.id]
      )
      .slice(0, 18)

    if (candidates.length === 0) return

    let cancelled = false
    candidates.forEach((c) => {
      attemptedRef.current[c.id] = true
    })
    setResolvingCount((prev) => prev + candidates.length)

    const resolveBatch = async () => {
      const chunkSize = 4
      for (let i = 0; i < candidates.length; i += chunkSize) {
        if (cancelled) break
        const chunk = candidates.slice(i, i + chunkSize)
        await Promise.all(
          chunk.map(async (item) => {
            const addr = item.address.trim()
            const queryText =
              addr.toLowerCase().includes('bengaluru') || addr.toLowerCase().includes('bangalore')
                ? `${item.title}, ${addr}`
                : `${item.title}, ${addr}, ${item.locality || ''}, Bengaluru`

            try {
              const { places } = await placesLib.Place.searchByText({
                textQuery: queryText,
                fields: ['location'],
                maxResultCount: 1,
              })
              const match = places?.[0]
              if (!cancelled && match?.location) {
                setSessionCoords((prev) => ({
                  ...prev,
                  [item.id]: {
                    lat: match.location.lat(),
                    lng: match.location.lng(),
                  },
                }))
              }
            } catch (err) {
              const msg = err?.message || String(err)
              if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT')) {
                window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'))
              }
            } finally {
              if (!cancelled) {
                setResolvingCount((prev) => Math.max(0, prev - 1))
              }
            }
          })
        )
      }
    }

    resolveBatch()

    return () => {
      cancelled = true
    }
  }, [hasApiKey, placesLib, properties])

  const mappedProperties = useMemo(() => {
    return properties
      .map((p) => {
        const stored =
          p.location && typeof p.location.lat === 'number' && typeof p.location.lng === 'number'
            ? p.location
            : null
        const resolved = stored || sessionCoords[p.id] || null
        if (!resolved) return null
        return { ...p, resolvedLocation: resolved }
      })
      .filter(Boolean)
  }, [properties, sessionCoords])

  const selected = useMemo(
    () => mappedProperties.find((m) => m.id === selectedId) || null,
    [mappedProperties, selectedId]
  )

  const initialCenter = mappedProperties[0]?.resolvedLocation || BENGALURU_CENTER

  if (!hasApiKey) {
    return (
      <div className="rounded-2xl border border-[#15221B]/10 bg-white p-8 text-center">
        <p className="text-sm text-[#15221B]/75">
          Google Maps API key is not configured yet. Set <code>VITE_GOOGLE_MAPS_API_KEY</code> in{' '}
          <code>.env</code> and enable the Maps JavaScript API and Places API (New) to display
          interactive Bengaluru PG map pins.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#15221B]/70 tabular-nums">
        <span>
          Showing {mappedProperties.length} of {properties.length} matching listings on Google Maps
        </span>
        {resolvingCount > 0 && (
          <span className="font-medium text-[#143628]">
            Locating verified street addresses ({resolvingCount} remaining)...
          </span>
        )}
      </div>

      <div className="h-[520px] w-full overflow-hidden rounded-2xl border border-[#15221B]/15 bg-[#EAE3D5]">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={initialCenter}
          defaultZoom={mappedProperties.length > 0 ? 12 : 11}
          gestureHandling="cooperative"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          className="h-full w-full"
        >
          <MapViewportAdjuster markers={mappedProperties} />

          {mappedProperties.map((property) => (
            <AdvancedMarker
              key={property.id}
              position={property.resolvedLocation}
              onClick={() => setSelectedId(property.id)}
            >
              <Pin
                background={selected?.id === property.id ? '#B4412B' : '#143628'}
                glyphColor="#FAF7F0"
                borderColor="#15221B"
              />
            </AdvancedMarker>
          ))}

          {selected && selected.resolvedLocation && (
            <InfoWindow
              position={selected.resolvedLocation}
              onCloseClick={() => setSelectedId(null)}
            >
              <div className="w-[240px] p-1 text-[#15221B]">
                <div className="mb-2 aspect-[16/10] w-full overflow-hidden rounded-lg bg-[#EAE3D5]">
                  <PropertyImage
                    src={selected.images?.[0] || ''}
                    alt={selected.title}
                    emptyLabel="Photos not available"
                    className="h-full w-full object-cover"
                  />
                </div>

                <p className="text-[10px] font-semibold text-[#8C3D2B]">
                  {LISTING_STATUS_LABELS[selected.status] ||
                    'Public listing – details need confirmation'}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[#15221B]/65">
                  {selected.locality} · {selected.genderPreference}
                </p>
                <p className="mt-0.5 font-display text-sm font-semibold">{selected.title}</p>
                <p className="mt-1 text-xs font-semibold tabular-nums text-[#143628]">
                  {formatRentLabel(selected.monthlyRent)}
                </p>
                {selected.address && (
                  <p className="mt-1 line-clamp-2 text-[11px] text-[#15221B]/70">
                    {selected.address}
                  </p>
                )}

                <div className="mt-2.5 flex flex-wrap items-center gap-3 border-t border-[#15221B]/10 pt-2 text-[11px] font-semibold">
                  <Link
                    to={`/stay/${selected.id}`}
                    className="text-[#143628] underline underline-offset-2"
                  >
                    View Details
                  </Link>
                  <a
                    href={getGoogleMapsDirectionsUrl({
                      ...selected,
                      location: selected.resolvedLocation,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#143628] hover:underline"
                  >
                    <Navigation className="h-3 w-3" />
                    Directions
                  </a>
                  <a
                    href={getGoogleMapsSearchUrl({
                      ...selected,
                      location: selected.resolvedLocation,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#15221B]/75 hover:underline"
                  >
                    Maps
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </div>
    </div>
  )
}
