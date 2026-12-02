import { useEffect, useState } from 'react'
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMapsLibrary,
} from '@vis.gl/react-google-maps'
import { ExternalLink, MapPin, Navigation } from 'lucide-react'
import { getGoogleMapsDirectionsUrl, getGoogleMapsSearchUrl } from '../utils/contactLinks'

export default function PropertyLocationMap({ title, address, locality, location, placeId = '' }) {
  const placesLib = useMapsLibrary('places')
  const [resolvedLoc, setResolvedLoc] = useState(location || null)
  const [resolving, setResolving] = useState(false)
  const [infoOpen, setInfoOpen] = useState(true)
  const [originInput, setOriginInput] = useState('')
  const [markerRef, marker] = useAdvancedMarkerRef()

  const hasApiKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY)

  useEffect(() => {
    setResolvedLoc(location || null)
  }, [location])

  useEffect(() => {
    if (location?.lat && location?.lng) return
    if (!hasApiKey || !placesLib?.Place || !address) return

    let active = true
    setResolving(true)

    const queryText =
      address.toLowerCase().includes('bengaluru') || address.toLowerCase().includes('bangalore')
        ? address
        : `${address}, ${locality || ''}, Bengaluru`

    placesLib.Place.searchByText({
      textQuery: queryText,
      fields: ['location'],
      maxResultCount: 1,
    })
      .then(({ places }) => {
        if (!active) return
        const match = places?.[0]
        if (match?.location) {
          setResolvedLoc({
            lat: match.location.lat(),
            lng: match.location.lng(),
          })
        }
      })
      .catch((err) => {
        const msg = err?.message || String(err)
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'))
        }
      })
      .finally(() => {
        if (active) setResolving(false)
      })

    return () => {
      active = false
    }
  }, [hasApiKey, placesLib, address, locality, location])

  const propTarget = { title, address, locality, location: resolvedLoc, placeId }
  const mapsQueryUrl = getGoogleMapsSearchUrl(propTarget)
  const directionsUrl = getGoogleMapsDirectionsUrl(propTarget, originInput)

  return (
    <div className="border-t border-[#15221B]/10 pt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold text-[#15221B]">
          Location &amp; Directions
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          {directionsUrl && (
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#143628] px-3 py-1.5 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38]"
            >
              <Navigation className="h-3.5 w-3.5" />
              Get Directions
            </a>
          )}
          {mapsQueryUrl && (
            <a
              href={mapsQueryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#143628] hover:underline underline-offset-4"
            >
              View on Google Maps
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {hasApiKey && resolvedLoc ? (
        <div className="h-72 w-full overflow-hidden rounded-2xl border border-[#15221B]/15 bg-[#EAE3D5]">
          <GoogleMap
            mapId="DEMO_MAP_ID"
            center={resolvedLoc}
            zoom={15}
            gestureHandling="cooperative"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            className="h-full w-full"
          >
            <AdvancedMarker
              ref={markerRef}
              position={resolvedLoc}
              onClick={() => setInfoOpen((prev) => !prev)}
            >
              <Pin background="#143628" glyphColor="#FAF7F0" borderColor="#15221B" />
            </AdvancedMarker>
            {infoOpen && marker && (
              <InfoWindow anchor={marker} onCloseClick={() => setInfoOpen(false)}>
                <div className="max-w-[220px] p-1 text-xs text-[#15221B]">
                  <p className="font-semibold">{title}</p>
                  <p className="mt-0.5 text-[#15221B]/75">{address}</p>
                  {directionsUrl && (
                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-block font-semibold text-[#143628] underline"
                    >
                      Directions in Google Maps
                    </a>
                  )}
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        </div>
      ) : (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-[#15221B]/10 bg-[#F3EFE6] p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-sm text-[#15221B]/75">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#143628]" />
            <span>
              {resolving
                ? 'Locating address on Bengaluru map...'
                : !hasApiKey
                  ? `${address || 'Address not provided'} — Add VITE_GOOGLE_MAPS_API_KEY in .env to render the embedded map.`
                  : address
                    ? `${address} (Use View on Google Maps or Get Directions above)`
                    : 'Address not provided — contact owner to confirm location.'}
            </span>
          </div>
        </div>
      )}

      {directionsUrl && (
        <div className="flex flex-col gap-2 rounded-xl border border-[#15221B]/10 bg-[#FAF7F0] p-3.5 sm:flex-row sm:items-center">
          <input
            type="text"
            value={originInput}
            onChange={(e) => setOriginInput(e.target.value)}
            placeholder="Starting point (optional, e.g. Silk Board, MG Road Metro)"
            aria-label="Starting point for Google Maps directions"
            className="flex-1 rounded-lg border border-[#15221B]/15 bg-white px-3 py-2 text-xs text-[#15221B] placeholder:text-[#15221B]/45 focus:border-[#143628] focus:outline-none"
          />
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#143628]/30 bg-white px-4 py-2 text-xs font-semibold text-[#143628] hover:bg-[#143628] hover:text-[#FAF7F0] transition-colors whitespace-nowrap shrink-0"
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>{originInput.trim() ? 'Route from Here' : 'Open Directions'}</span>
          </a>
        </div>
      )}
    </div>
  )
}
