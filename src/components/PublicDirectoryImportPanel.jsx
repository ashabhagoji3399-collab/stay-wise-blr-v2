import { useState } from 'react'
import { useMapsLibrary } from '@vis.gl/react-google-maps'
import { Database, ExternalLink, MapPin, Plus, Search } from 'lucide-react'
import { BENGALURU_LOCALITIES } from '../data/demoData'
import { PUBLIC_DIRECTORY_LISTINGS } from '../data/publicDirectoryListings'
import { importPublicDirectoryListings } from '../services/stayService'
import { useAuth } from '../context/AuthContext'

function inferLocalityFromAddress(addressText) {
  const lower = String(addressText || '').toLowerCase()
  const match = BENGALURU_LOCALITIES.find((loc) => lower.includes(loc.toLowerCase()))
  return match || 'Indiranagar'
}

export default function PublicDirectoryImportPanel({ existingProperties = [], onImported }) {
  const { user, loginWithGoogle } = useAuth()
  const placesLib = useMapsLibrary('places')

  const [importingCurated, setImportingCurated] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const [placesQuery, setPlacesQuery] = useState('')
  const [searchingPlaces, setSearchingPlaces] = useState(false)
  const [placeResults, setPlaceResults] = useState([])
  const [importingPlaceId, setImportingPlaceId] = useState(null)

  const handleImportCurated = async () => {
    setErrorMessage('')
    setStatusMessage('')
    setImportingCurated(true)
    try {
      let activeUser = user
      if (!activeUser) {
        activeUser = await loginWithGoogle('owner')
      }
      const res = await importPublicDirectoryListings(
        PUBLIC_DIRECTORY_LISTINGS,
        activeUser,
        existingProperties,
        placesLib
      )
      setStatusMessage(
        `Imported ${res.importedCount} genuine public listings to Firestore (${res.skippedCount} already present).`
      )
      if (onImported) await onImported()
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to import public directory listings.')
    } finally {
      setImportingCurated(false)
    }
  }

  const handlePlacesSearch = async (e) => {
    e.preventDefault()
    const trimmed = placesQuery.trim()
    if (!trimmed) return
    if (!placesLib?.Place) {
      setErrorMessage('Google Maps Places API is still loading or unavailable.')
      return
    }
    setErrorMessage('')
    setStatusMessage('')
    setSearchingPlaces(true)
    try {
      const fullQuery =
        trimmed.toLowerCase().includes('bengaluru') || trimmed.toLowerCase().includes('bangalore')
          ? trimmed
          : `${trimmed} PG hostel Bengaluru`

      const { places } = await placesLib.Place.searchByText({
        textQuery: fullQuery,
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'googleMapsURI'],
        maxResultCount: 8,
      })

      setPlaceResults(places || [])
      if (!places?.length) {
        setStatusMessage('No matching businesses returned by Google Places.')
      }
    } catch (err) {
      const msg = err?.message || String(err)
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT')) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'))
      }
      setErrorMessage('Google Places search failed. Please verify the query or try again.')
    } finally {
      setSearchingPlaces(false)
    }
  }

  const handleImportPlaceResult = async (place) => {
    setErrorMessage('')
    setStatusMessage('')
    setImportingPlaceId(place.id)
    try {
      let activeUser = user
      if (!activeUser) {
        activeUser = await loginWithGoogle('owner')
      }

      const name = place.displayName || 'Bengaluru PG'
      const addr = place.formattedAddress || 'Bengaluru, Karnataka'
      const locality = inferLocalityFromAddress(addr)
      const sourceUrl =
        place.googleMapsURI ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${addr}`)}`

      const record = {
        title: name,
        locality,
        address: addr,
        landmark: locality,
        genderPreference: 'Co-living',
        occupancies: ['Single', 'Double'],
        ownerName: `${name} (Google Places Directory)`,
        description: `Public business listing for ${name} in ${locality}. Confirm monthly rent, deposit, amenities, and room availability directly via the original Google Maps source link.`,
        sourceUrl,
        sourceName: 'Google Maps Public Business Directory',
        placeId: place.id || '',
        location: place.location
          ? { lat: place.location.lat(), lng: place.location.lng() }
          : null,
      }

      const res = await importPublicDirectoryListings(
        [record],
        activeUser,
        existingProperties,
        null
      )

      if (res.importedCount > 0) {
        setStatusMessage(`Imported "${name}" to Cloud Firestore as an unverified public listing.`)
        if (onImported) await onImported()
      } else {
        setStatusMessage(`"${name}" is already in Cloud Firestore.`)
      }
    } catch (err) {
      setErrorMessage(err?.message || 'Unable to import Google Places record.')
    } finally {
      setImportingPlaceId(null)
    }
  }

  return (
    <section className="rounded-2xl border border-[#15221B]/15 bg-white p-6 space-y-6">
      <div className="flex flex-col gap-4 border-b border-[#15221B]/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#143628]">
            <Database className="h-4 w-4" />
            <span>Public Directory Import</span>
          </div>
          <h2 className="mt-1 font-display text-xl font-semibold text-[#15221B]">
            Import Genuine Bengaluru PG Records to Firebase
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#15221B]/70">
            Imports real Bengaluru PG business records with their original directory source URL and
            address. Unconfirmed rent, deposit, phone, photos, amenities, and availability remain
            blank and display as “Not provided” or “Contact owner to confirm”.
          </p>
        </div>

        <button
          type="button"
          onClick={handleImportCurated}
          disabled={importingCurated}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#143628] px-4 py-2.5 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <Plus className="h-3.5 w-3.5" />
          {importingCurated
            ? 'Importing Directory...'
            : `Import ${PUBLIC_DIRECTORY_LISTINGS.length} Curated Public Listings`}
        </button>
      </div>

      {statusMessage && (
        <div className="rounded-lg border border-[#143628]/25 bg-[#143628]/5 px-4 py-3 text-xs font-medium text-[#143628]">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="rounded-lg border border-[#8C3D2B]/30 bg-[#8C3D2B]/10 px-4 py-3 text-xs font-medium text-[#8C3D2B]">
          {errorMessage}
        </div>
      )}

      {/* Search & Import Live Businesses from Google Places */}
      <div>
        <h3 className="text-sm font-semibold text-[#15221B]">
          Search &amp; Import Live Bengaluru PG Businesses (Google Places Directory)
        </h3>
        <form onSubmit={handlePlacesSearch} className="mt-2.5 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={placesQuery}
            onChange={(e) => setPlacesQuery(e.target.value)}
            placeholder="e.g. Ladies PG in BTM Layout, Hostel in Jayanagar..."
            className="flex-1 rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
          />
          <button
            type="submit"
            disabled={searchingPlaces}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#143628] bg-white px-4 py-2.5 text-xs font-semibold text-[#143628] hover:bg-[#143628] hover:text-[#FAF7F0] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Search className="h-3.5 w-3.5" />
            {searchingPlaces ? 'Searching...' : 'Search Public Businesses'}
          </button>
        </form>

        {placeResults.length > 0 && (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {placeResults.map((place) => (
              <div
                key={place.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#15221B]/10 bg-[#FAF7F0] p-4"
              >
                <div>
                  <p className="font-display text-base font-semibold text-[#15221B]">
                    {place.displayName}
                  </p>
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-[#15221B]/70">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#143628]" />
                    <span>{place.formattedAddress}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#15221B]/10 pt-3">
                  {place.googleMapsURI && (
                    <a
                      href={place.googleMapsURI}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#143628] hover:underline"
                    >
                      Source URL
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleImportPlaceResult(place)}
                    disabled={importingPlaceId === place.id}
                    className="ml-auto inline-flex items-center gap-1 rounded-lg bg-[#143628] px-3 py-1.5 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38] cursor-pointer disabled:opacity-60"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {importingPlaceId === place.id ? 'Importing...' : 'Import to Firebase'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
