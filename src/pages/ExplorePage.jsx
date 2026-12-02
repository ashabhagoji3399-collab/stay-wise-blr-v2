import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useMapsLibrary } from '@vis.gl/react-google-maps'
import {
  ChevronDown,
  Clock,
  Compass,
  Database,
  LayoutGrid,
  Map as MapIcon,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react'
import {
  AMENITY_DEFINITIONS,
  BENGALURU_LOCALITIES,
  GENDER_OPTIONS,
  NEARBY_LOCALITIES,
  OCCUPANCY_OPTIONS,
} from '../data/demoData'
import { PUBLIC_DIRECTORY_LISTINGS } from '../data/publicDirectoryListings'
import {
  fetchDirectoryCatalogWithStatus,
  importPublicDirectoryListings,
} from '../services/stayService'
import { useAuth } from '../context/AuthContext'
import PropertyCard from '../components/PropertyCard'
import ExploreMapView from '../components/ExploreMapView'
import { getRecentlyViewedIds, getTimestampMillis } from '../utils/userHistory'

const QUICK_AMENITIES = AMENITY_DEFINITIONS.filter((a) =>
  ['meals', 'wifi', 'laundry', 'ac', 'attachedBathroom'].includes(a.key)
)

const DEPOSIT_CAPS = [
  { value: '', label: 'Any Deposit' },
  { value: '5000', label: 'Up to ₹5,000' },
  { value: '10000', label: 'Up to ₹10,000' },
  { value: '15000', label: 'Up to ₹15,000' },
  { value: '25000', label: 'Up to ₹25,000' },
]

const PAGE_SIZE = 9

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { user, loginWithGoogle } = useAuth()
  const placesLib = useMapsLibrary('places')

  const [properties, setProperties] = useState([])
  const [isFirestoreEmpty, setIsFirestoreEmpty] = useState(false)
  const [loading, setLoading] = useState(true)
  const [importing, setImporting] = useState(false)
  const [importMessage, setImportMessage] = useState('')
  const [viewMode, setViewMode] = useState(searchParams.get('view') === 'map' ? 'map' : 'grid')

  const [keyword, setKeyword] = useState(searchParams.get('q') || '')
  const [locality, setLocality] = useState(searchParams.get('locality') || '')
  const [gender, setGender] = useState(searchParams.get('gender') || '')
  const [occupancy, setOccupancy] = useState(searchParams.get('occupancy') || '')
  const [maxRent, setMaxRent] = useState(Number(searchParams.get('maxRent')) || 35000)
  const [maxDeposit, setMaxDeposit] = useState(searchParams.get('maxDeposit') || '')
  const [selectedAmenities, setSelectedAmenities] = useState([])
  const [availableOnly, setAvailableOnly] = useState(false)
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [sortBy, setSortBy] = useState('newest')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [recentIds] = useState(() => getRecentlyViewedIds())

  useEffect(() => {
    setKeyword(searchParams.get('q') || '')
    setLocality(searchParams.get('locality') || '')
    setGender(searchParams.get('gender') || '')
    if (searchParams.get('view') === 'map') {
      setViewMode('map')
    }
  }, [searchParams])

  // Reset pagination whenever filters or sort order change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [
    keyword,
    locality,
    gender,
    occupancy,
    maxRent,
    maxDeposit,
    selectedAmenities,
    availableOnly,
    verifiedOnly,
    sortBy,
  ])

  const loadCatalog = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetchDirectoryCatalogWithStatus()
      setProperties(res.properties)
      setIsFirestoreEmpty(res.isFirestoreEmpty)
    } catch {
      setProperties(PUBLIC_DIRECTORY_LISTINGS)
      setIsFirestoreEmpty(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCatalog()
  }, [loadCatalog])

  const handleImportNow = async () => {
    setImportMessage('')
    setImporting(true)
    try {
      const activeUser = user || (await loginWithGoogle('owner'))
      const res = await importPublicDirectoryListings(
        PUBLIC_DIRECTORY_LISTINGS,
        activeUser,
        [],
        placesLib
      )
      setImportMessage(
        `Imported ${res.importedCount} genuine Bengaluru PG listings into Cloud Firestore.`
      )
      await loadCatalog()
    } catch (err) {
      setImportMessage(err?.message || 'Unable to import listings to Firebase.')
    } finally {
      setImporting(false)
    }
  }

  const toggleAmenityFilter = (key) => {
    setSelectedAmenities((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    )
  }

  const resetFilters = () => {
    setKeyword('')
    setLocality('')
    setGender('')
    setOccupancy('')
    setMaxRent(35000)
    setMaxDeposit('')
    setSelectedAmenities([])
    setAvailableOnly(false)
    setVerifiedOnly(false)
    setSortBy('newest')
    setVisibleCount(PAGE_SIZE)
    setSearchParams({})
  }

  const filteredProperties = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    const depositLimit = maxDeposit ? Number(maxDeposit) : null

    const list = properties.filter((item) => {
      if (verifiedOnly && item.status !== 'approved') return false
      if (locality && item.locality !== locality) return false
      if (gender && item.genderPreference !== gender) return false
      if (occupancy && !item.occupancies?.includes(occupancy)) return false
      if (maxRent < 35000 && Number(item.monthlyRent) > maxRent) return false
      if (depositLimit !== null) {
        const dep = Number(item.deposit)
        if (Number.isNaN(dep) || dep < 0 || dep > depositLimit) return false
      }
      if (availableOnly && Number(item.availableBeds) <= 0) return false
      if (selectedAmenities.some((key) => !item.amenities?.[key])) return false

      if (q) {
        const haystack = [
          item.title,
          item.locality,
          item.landmark,
          item.address,
          item.description,
          item.sourceName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })

    if (sortBy === 'rent-asc') {
      return [...list].sort((a, b) => (a.monthlyRent || 999999) - (b.monthlyRent || 999999))
    }
    if (sortBy === 'rent-desc') {
      return [...list].sort((a, b) => (b.monthlyRent || 0) - (a.monthlyRent || 0))
    }
    if (sortBy === 'recent') {
      return [...list].sort((a, b) => {
        const tA =
          getTimestampMillis(a.updatedAt) ||
          getTimestampMillis(a.lastUpdated) ||
          getTimestampMillis(a.createdAt)
        const tB =
          getTimestampMillis(b.updatedAt) ||
          getTimestampMillis(b.lastUpdated) ||
          getTimestampMillis(b.createdAt)
        return tB - tA
      })
    }
    if (sortBy === 'beds-desc') {
      return [...list].sort((a, b) => (b.availableBeds ?? -1) - (a.availableBeds ?? -1))
    }
    return list
  }, [
    properties,
    verifiedOnly,
    keyword,
    locality,
    gender,
    occupancy,
    maxRent,
    maxDeposit,
    availableOnly,
    selectedAmenities,
    sortBy,
  ])

  const displayedProperties = useMemo(
    () => filteredProperties.slice(0, visibleCount),
    [filteredProperties, visibleCount]
  )

  const activeFocusLocality = useMemo(() => {
    if (locality) return locality
    const q = keyword.trim().toLowerCase()
    if (!q) return ''
    return BENGALURU_LOCALITIES.find((loc) => loc.toLowerCase() === q) || ''
  }, [locality, keyword])

  const nearbyLocalityNames = useMemo(() => {
    if (!activeFocusLocality) return []
    return NEARBY_LOCALITIES[activeFocusLocality] || []
  }, [activeFocusLocality])

  const nearbyProperties = useMemo(() => {
    if (!nearbyLocalityNames.length) return []
    const exactIds = new Set(filteredProperties.map((p) => p.id))
    const depositLimit = maxDeposit ? Number(maxDeposit) : null
    return properties
      .filter((item) => {
        if (exactIds.has(item.id)) return false
        if (!nearbyLocalityNames.includes(item.locality)) return false
        if (verifiedOnly && item.status !== 'approved') return false
        if (gender && item.genderPreference !== gender) return false
        if (occupancy && !item.occupancies?.includes(occupancy)) return false
        if (maxRent < 35000 && Number(item.monthlyRent) > maxRent) return false
        if (depositLimit !== null) {
          const dep = Number(item.deposit)
          if (Number.isNaN(dep) || dep < 0 || dep > depositLimit) return false
        }
        if (availableOnly && Number(item.availableBeds) <= 0) return false
        if (selectedAmenities.some((key) => !item.amenities?.[key])) return false
        return true
      })
      .slice(0, 3)
  }, [
    nearbyLocalityNames,
    filteredProperties,
    properties,
    verifiedOnly,
    gender,
    occupancy,
    maxRent,
    maxDeposit,
    availableOnly,
    selectedAmenities,
  ])

  const recentlyViewedProperties = useMemo(() => {
    if (!recentIds.length || !properties.length) return []
    return recentIds
      .map((id) => properties.find((p) => p.id === id))
      .filter(Boolean)
      .slice(0, 3)
  }, [recentIds, properties])

  const hasActiveFilters =
    Boolean(
      keyword ||
        locality ||
        gender ||
        occupancy ||
        maxDeposit ||
        availableOnly ||
        verifiedOnly ||
        selectedAmenities.length
    ) || maxRent < 35000

  const verifiedCount = filteredProperties.filter((p) => p.status === 'approved').length
  const publicCount = filteredProperties.length - verifiedCount
  const remainingCount = Math.max(0, filteredProperties.length - displayedProperties.length)

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-[#15221B]/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#15221B] sm:text-4xl">
            Browse Bengaluru PGs
          </h1>
          <p className="mt-1.5 text-sm text-[#15221B]/70">
            Search verified stays and unverified public business listings across 15 Bengaluru
            localities by PG name, area, or landmark.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Grid vs Map View Toggle */}
          <div className="inline-flex rounded-lg bg-[#EAE3D5] p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white text-[#15221B] shadow-xs'
                  : 'text-[#15221B]/70 hover:text-[#15221B]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-white text-[#15221B] shadow-xs'
                  : 'text-[#15221B]/70 hover:text-[#15221B]'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs font-semibold text-[#15221B]/70">
              Sort
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-[#15221B]/20 bg-white px-3 py-2 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
            >
              <option value="newest">Verified First</option>
              <option value="recent">Recently Added / Updated</option>
              <option value="rent-asc">Lowest Rent</option>
              <option value="rent-desc">Highest Rent</option>
              <option value="beds-desc">Available Beds</option>
            </select>
          </div>
        </div>
      </div>

      {/* Empty Firebase Transparency & Import Notice */}
      {!loading && isFirestoreEmpty && (
        <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[#8C3D2B]/25 bg-[#F3EFE6] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[#15221B]/85">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#8C3D2B]" />
            <div>
              <strong>Cloud Firestore currently contains 0 published listings.</strong> Showing{' '}
              {PUBLIC_DIRECTORY_LISTINGS.length} genuine Bengaluru PG business records from public
              directories (badged <em>Public listing – details need confirmation</em>).
              {importMessage && (
                <p className="mt-1 font-semibold text-[#143628]">{importMessage}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleImportNow}
              disabled={importing}
              className="rounded-lg bg-[#143628] px-4 py-2 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38] cursor-pointer disabled:opacity-60"
            >
              {importing ? 'Importing...' : 'Import to Firebase'}
            </button>
            <Link
              to="/owner"
              className="rounded-lg border border-[#15221B]/20 bg-white px-3.5 py-2 text-xs font-medium text-[#15221B] hover:bg-[#FAF7F0]"
            >
              Open Importer
            </Link>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <section
        aria-label="Property filters"
        className="mt-6 rounded-2xl border border-[#15221B]/10 bg-[#F3EFE6] p-5"
      >
        <div className="flex items-center justify-between gap-4 pb-4">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#15221B]">
            <SlidersHorizontal className="h-4 w-4 text-[#143628]" />
            Filter Bengaluru PGs
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#143628] hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset all filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="filter-keyword" className="block text-xs font-semibold text-[#15221B]/75">
              PG Name / Locality / Landmark
            </label>
            <input
              id="filter-keyword"
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search Zolo, HelloWorld..."
              className="mt-1.5 w-full rounded-lg border border-[#15221B]/15 bg-white px-3 py-2 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="filter-locality" className="block text-xs font-semibold text-[#15221B]/75">
              Bengaluru Locality
            </label>
            <select
              id="filter-locality"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#15221B]/15 bg-white px-3 py-2 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
            >
              <option value="">All Localities</option>
              {BENGALURU_LOCALITIES.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-occupancy" className="block text-xs font-semibold text-[#15221B]/75">
              Occupancy
            </label>
            <select
              id="filter-occupancy"
              value={occupancy}
              onChange={(e) => setOccupancy(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#15221B]/15 bg-white px-3 py-2 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
            >
              <option value="">All Sharing Types</option>
              {OCCUPANCY_OPTIONS.map((occ) => (
                <option key={occ} value={occ}>
                  {occ}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-deposit" className="block text-xs font-semibold text-[#15221B]/75">
              Security Deposit
            </label>
            <select
              id="filter-deposit"
              value={maxDeposit}
              onChange={(e) => setMaxDeposit(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#15221B]/15 bg-white px-3 py-2 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
            >
              {DEPOSIT_CAPS.map((cap) => (
                <option key={cap.value || 'any'} value={cap.value}>
                  {cap.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-[#15221B]/75">
              <label htmlFor="filter-rent">Monthly Rent</label>
              <span className="tabular-nums text-[#143628]">
                {maxRent >= 35000 ? 'Any budget' : `Up to ₹${maxRent.toLocaleString('en-IN')}`}
              </span>
            </div>
            <input
              id="filter-rent"
              type="range"
              min={4000}
              max={35000}
              step={1000}
              value={maxRent}
              onChange={(e) => setMaxRent(Number(e.target.value))}
              className="mt-3 w-full accent-[#143628] cursor-pointer"
            />
          </div>
        </div>

        {/* Segmented Gender Controls + Amenity Toggles */}
        <div className="mt-5 flex flex-col gap-4 border-t border-[#15221B]/10 pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold text-[#15221B]/70">Category:</span>
            <button
              type="button"
              onClick={() => setGender('')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                gender === ''
                  ? 'bg-[#143628] text-[#FAF7F0]'
                  : 'bg-white text-[#15221B] border border-[#15221B]/15 hover:bg-[#FAF7F0]'
              }`}
            >
              All
            </button>
            {GENDER_OPTIONS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGender(g)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  gender === g
                    ? 'bg-[#143628] text-[#FAF7F0]'
                    : 'bg-white text-[#15221B] border border-[#15221B]/15 hover:bg-[#FAF7F0]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {QUICK_AMENITIES.map((item) => {
              const active = selectedAmenities.includes(item.key)
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleAmenityFilter(item.key)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-[#143628] bg-[#143628] text-[#FAF7F0]'
                      : 'border-[#15221B]/15 bg-white text-[#15221B] hover:bg-[#FAF7F0]'
                  }`}
                >
                  {item.key === 'meals'
                    ? 'Food'
                    : item.key === 'wifi'
                      ? 'Wi-Fi'
                      : item.key === 'laundry'
                        ? 'Laundry'
                        : item.key === 'ac'
                          ? 'AC'
                          : 'Attached Bath'}
                </button>
              )
            })}

            <label className="ml-1 inline-flex items-center gap-2 rounded-lg border border-[#15221B]/15 bg-white px-3 py-1.5 text-xs font-medium text-[#15221B] cursor-pointer">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(e) => setAvailableOnly(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#143628]"
              />
              <span>Confirmed beds only</span>
            </label>

            <label className="inline-flex items-center gap-2 rounded-lg border border-[#15221B]/15 bg-white px-3 py-1.5 text-xs font-medium text-[#15221B] cursor-pointer">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#143628]"
              />
              <span>Verified by StayWise only</span>
            </label>
          </div>
        </div>
      </section>

      {/* Nearby Localities Quick Switcher */}
      {nearbyLocalityNames.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#15221B]/10 bg-white px-4 py-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#143628]">
            <Compass className="h-3.5 w-3.5" />
            Nearby {activeFocusLocality}:
          </span>
          {nearbyLocalityNames.map((near) => {
            const count = properties.filter((p) => p.locality === near).length
            return (
              <button
                key={near}
                type="button"
                onClick={() => {
                  setLocality(near)
                  setKeyword('')
                }}
                className="rounded-md border border-[#15221B]/15 bg-[#FAF7F0] px-2.5 py-1 font-medium text-[#15221B] hover:border-[#143628] hover:text-[#143628] cursor-pointer"
              >
                {near} ({count})
              </button>
            )
          })}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-[#15221B]/75 tabular-nums">
          {viewMode === 'grid' && filteredProperties.length > displayedProperties.length
            ? `Showing ${displayedProperties.length} of ${filteredProperties.length} matching listings`
            : `Showing ${filteredProperties.length} ${
                filteredProperties.length === 1 ? 'listing' : 'listings'
              }`}
          {filteredProperties.length > 0 && (
            <span className="text-xs text-[#15221B]/55">
              {' '}
              ({verifiedCount} verified · {publicCount} public directory)
            </span>
          )}
        </p>

        <Link
          to="/compare"
          className="text-xs font-semibold text-[#143628] hover:underline underline-offset-4"
        >
          Compare Selected PGs →
        </Link>
      </div>

      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-88 animate-pulse rounded-xl border border-[#15221B]/10 bg-[#F3EFE6]"
            />
          ))}
        </div>
      ) : filteredProperties.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-[#15221B]/10 bg-white p-12 text-center">
          <h2 className="font-display text-2xl font-semibold text-[#15221B]">
            No matching stays found
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#15221B]/70">
            Try clearing a locality, deposit cap, facility filter, or keyword search to see all
            published Bengaluru PGs.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg bg-[#143628] px-5 py-2.5 text-sm font-medium text-[#FAF7F0] hover:bg-[#1D4B38] cursor-pointer"
              >
                Reset Filters
              </button>
            )}
            <Link
              to="/owner"
              className="rounded-lg border border-[#15221B]/20 bg-white px-5 py-2.5 text-sm font-medium text-[#15221B] hover:bg-[#F3EFE6]"
            >
              Submit a PG Listing
            </Link>
          </div>
        </div>
      ) : viewMode === 'map' ? (
        <div className="mt-6">
          <ExploreMapView properties={filteredProperties} />
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {displayedProperties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>

          {/* Load More Pagination */}
          {remainingCount > 0 && (
            <div className="mt-10 flex flex-col items-center gap-2 border-t border-[#15221B]/10 pt-8">
              <p className="text-xs text-[#15221B]/65 tabular-nums">
                Showing {displayedProperties.length} of {filteredProperties.length} matching listings
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#143628] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] hover:bg-[#1D4B38] cursor-pointer"
                >
                  <span>
                    Load More ({Math.min(PAGE_SIZE, remainingCount)} of {remainingCount} remaining)
                  </span>
                  <ChevronDown className="h-4 w-4" />
                </button>
                {remainingCount > PAGE_SIZE && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount(filteredProperties.length)}
                    className="rounded-lg border border-[#15221B]/20 bg-white px-4 py-2.5 text-sm font-medium text-[#15221B] hover:bg-[#F3EFE6] cursor-pointer"
                  >
                    Show All ({filteredProperties.length})
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Nearby Listings from Adjacent Bengaluru Localities */}
      {!loading && viewMode === 'grid' && nearbyProperties.length > 0 && (
        <section className="mt-14 border-t border-[#15221B]/10 pt-10">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#15221B]">
                Nearby Listings Around {activeFocusLocality}
              </h2>
              <p className="mt-1 text-xs text-[#15221B]/70">
                Additional published stays in adjacent Bengaluru localities (
                {nearbyLocalityNames.join(', ')}).
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {nearbyProperties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Stays */}
      {!loading && recentlyViewedProperties.length > 0 && (
        <section className="mt-14 border-t border-[#15221B]/10 pt-10">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#143628]" />
            <h2 className="font-display text-2xl font-semibold text-[#15221B]">
              Recently Viewed PGs
            </h2>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recentlyViewedProperties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
