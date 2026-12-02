import { useCallback, useEffect, useRef, useState } from 'react'
import { AdvancedMarker, Map as GoogleMap, Pin, useMapsLibrary } from '@vis.gl/react-google-maps'
import { MapPin, Search } from 'lucide-react'
import { BENGALURU_CENTER } from '../data/demoData'

export default function AddressAutocompleteInput({
  address,
  location,
  onAddressChange,
  onSelectPlace,
}) {
  const placesLib = useMapsLibrary('places')
  const sessionTokenRef = useRef(null)
  const [suggestions, setSuggestions] = useState([])
  const [searching, setSearching] = useState(false)
  const [lookupError, setLookupError] = useState('')
  const [showDropdown, setShowDropdown] = useState(false)

  useEffect(() => {
    if (!placesLib || !showDropdown) return
    const trimmed = address.trim()
    if (trimmed.length < 4) {
      setSuggestions([])
      return
    }

    const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib
    if (!sessionTokenRef.current) {
      sessionTokenRef.current = new AutocompleteSessionToken()
    }

    const timer = setTimeout(async () => {
      try {
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: trimmed,
          sessionToken: sessionTokenRef.current,
          includedRegionCodes: ['in'],
          locationBias: {
            center: BENGALURU_CENTER,
            radius: 35000,
          },
        })
        setSuggestions(res.suggestions || [])
      } catch (err) {
        const msg = err?.message || String(err)
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'))
        }
        setSuggestions([])
      }
    }, 280)

    return () => clearTimeout(timer)
  }, [placesLib, address, showDropdown])

  const handleSelectSuggestion = useCallback(
    async (suggestion) => {
      if (!suggestion.placePrediction) return
      setLookupError('')
      try {
        const place = suggestion.placePrediction.toPlace()
        await place.fetchFields({
          fields: ['formattedAddress', 'location', 'id'],
        })
        const coords = place.location
          ? { lat: place.location.lat(), lng: place.location.lng() }
          : null

        onSelectPlace({
          address: place.formattedAddress || suggestion.placePrediction.text?.text || address,
          placeId: place.id || '',
          location: coords,
        })
        setShowDropdown(false)
        setSuggestions([])
        sessionTokenRef.current = null
      } catch (err) {
        const msg = err?.message || String(err)
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'))
        }
        setLookupError('Unable to fetch location details for this address.')
      }
    },
    [address, onSelectPlace]
  )

  const handleVerifyAddress = useCallback(async () => {
    const trimmed = address.trim()
    if (!trimmed) {
      setLookupError('Enter an address in Bengaluru first.')
      return
    }
    if (!placesLib?.Place) {
      setLookupError('Google Maps Places service is still loading.')
      return
    }

    setSearching(true)
    setLookupError('')
    try {
      const { places } = await placesLib.Place.searchByText({
        textQuery: trimmed.toLowerCase().includes('bengaluru') || trimmed.toLowerCase().includes('bangalore')
          ? trimmed
          : `${trimmed}, Bengaluru, Karnataka`,
        fields: ['formattedAddress', 'location', 'id'],
        maxResultCount: 1,
      })

      const match = places?.[0]
      if (!match?.location) {
        setLookupError('Could not resolve coordinates for this address. Try selecting a suggestion.')
      } else {
        onSelectPlace({
          address: match.formattedAddress || trimmed,
          placeId: match.id || '',
          location: {
            lat: match.location.lat(),
            lng: match.location.lng(),
          },
        })
      }
    } catch (err) {
      const msg = err?.message || String(err)
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT')) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'))
      }
      setLookupError('Address lookup failed. You can still submit the real written address.')
    } finally {
      setSearching(false)
    }
  }, [address, placesLib, onSelectPlace])

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <input
            type="text"
            required
            value={address}
            onFocus={() => setShowDropdown(true)}
            onChange={(e) => {
              onAddressChange(e.target.value)
              setShowDropdown(true)
            }}
            placeholder="Search or enter full Bengaluru street address..."
            className="w-full rounded-lg border border-[#15221B]/20 bg-white px-3.5 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
          />

          {showDropdown && suggestions.length > 0 && (
            <ul className="absolute left-0 right-0 z-30 mt-1 max-h-52 overflow-y-auto rounded-xl border border-[#15221B]/15 bg-white py-1 shadow-lg">
              {suggestions.map((s, idx) => (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => handleSelectSuggestion(s)}
                    className="flex w-full items-start gap-2 px-3.5 py-2 text-left text-xs text-[#15221B] hover:bg-[#F3EFE6] cursor-pointer"
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#143628]" />
                    <span>{s.placePrediction?.text?.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={handleVerifyAddress}
          disabled={searching}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#143628] bg-[#FAF7F0] px-3.5 py-2.5 text-xs font-semibold text-[#143628] hover:bg-[#143628] hover:text-[#FAF7F0] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <Search className="h-3.5 w-3.5" />
          {searching ? 'Locating...' : 'Pin on Map'}
        </button>
      </div>

      {lookupError && <p className="text-xs text-[#8C3D2B]">{lookupError}</p>}

      {location?.lat && location?.lng && (
        <div className="overflow-hidden rounded-xl border border-[#15221B]/15 bg-[#EAE3D5]">
          <div className="h-44 w-full">
            <GoogleMap
              mapId="DEMO_MAP_ID"
              center={location}
              zoom={15}
              gestureHandling="cooperative"
              disableDefaultUI={true}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              className="h-full w-full"
            >
              <AdvancedMarker position={location}>
                <Pin background="#143628" glyphColor="#FAF7F0" borderColor="#15221B" />
              </AdvancedMarker>
            </GoogleMap>
          </div>
          <div className="flex items-center justify-between bg-[#F3EFE6] px-3 py-1.5 text-[11px] text-[#15221B]/75 tabular-nums">
            <span>Verified Map Pin</span>
            <span>
              {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
