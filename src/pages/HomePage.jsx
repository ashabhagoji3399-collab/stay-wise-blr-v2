import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMapsLibrary } from '@vis.gl/react-google-maps'
import { ArrowRight, Clock, Database, MapPin, Search } from 'lucide-react'
import {
  BENGALURU_LOCALITIES,
  GENDER_OPTIONS,
  HERO_MEDIA,
  POPULAR_LOCALITIES,
} from '../data/demoData'
import { PUBLIC_DIRECTORY_LISTINGS } from '../data/publicDirectoryListings'
import {
  fetchDirectoryCatalogWithStatus,
  importPublicDirectoryListings,
} from '../services/stayService'
import { useAuth } from '../context/AuthContext'
import PropertyCard, { formatINR } from '../components/PropertyCard'
import PropertyImage from '../components/PropertyImage'
import { getRecentlyViewedIds } from '../utils/userHistory'

export default function HomePage() {
  const navigate = useNavigate()
  const { user, loginWithGoogle } = useAuth()
  const placesLib = useMapsLibrary('places')

  const [properties, setProperties] = useState([])
  const [isFirestoreEmpty, setIsFirestoreEmpty] = useState(false)
  const [loading, setLoading] = useState(true)
  const [importing, setImporting] = useState(false)
  const [importFeedback, setImportFeedback] = useState('')
  const [recentIds] = useState(() => getRecentlyViewedIds())

  const [locality, setLocality] = useState('')
  const [keyword, setKeyword] = useState('')
  const [gender, setGender] = useState('')

  const loadListings = useCallback(async () => {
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
    loadListings()
  }, [loadListings])

  const handleImportToFirebase = async () => {
    setImportFeedback('')
    setImporting(true)
    try {
      const activeUser = user || (await loginWithGoogle('owner'))
      const res = await importPublicDirectoryListings(
        PUBLIC_DIRECTORY_LISTINGS,
        activeUser,
        [],
        placesLib
      )
      setImportFeedback(
        `Imported ${res.importedCount} genuine Bengaluru PG listings into Cloud Firestore.`
      )
      await loadListings()
    } catch (err) {
      setImportFeedback(err?.message || 'Unable to import listings right now.')
    } finally {
      setImporting(false)
    }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (locality) params.set('locality', locality)
    if (keyword.trim()) params.set('q', keyword.trim())
    if (gender) params.set('gender', gender)
    navigate(`/explore${params.toString() ? `?${params.toString()}` : ''}`)
  }

  const featuredProperties = properties.slice(0, 6)

  const recentlyViewedProperties = useMemo(() => {
    if (!recentIds.length || !properties.length) return []
    return recentIds
      .map((id) => properties.find((p) => p.id === id))
      .filter(Boolean)
      .slice(0, 3)
  }, [recentIds, properties])

  const getLocalityStats = (name) => {
    const matches = properties.filter((p) => p.locality === name)
    if (matches.length === 0) return { count: 0, minRent: null }
    const priced = matches.map((m) => Number(m.monthlyRent)).filter((r) => r > 0)
    const minRent = priced.length > 0 ? Math.min(...priced) : null
    return { count: matches.length, minRent }
  }

  return (
    <main>
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pt-8 pb-12 sm:px-6 lg:pt-12">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-2xl border border-[#15221B]/10 bg-[#F3EFE6] p-6 sm:p-10 lg:col-span-7">
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#143628]">
                Bengaluru Neighbourhood Stays
              </p>
              <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-[#15221B] text-balance sm:text-5xl">
                PGs &amp; Hostels Across Bengaluru
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#15221B]/75">
                Search StayWise BLR verified properties and genuine Bengaluru public directory PG
                listings by name, locality, or landmark with transparent verification badges and
                source links.
              </p>
            </div>

            <form
              onSubmit={handleSearch}
              className="mt-8 rounded-xl border border-[#15221B]/10 bg-white p-4 shadow-xs"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="hero-locality"
                    className="block text-xs font-semibold text-[#15221B]/70"
                  >
                    Locality
                  </label>
                  <select
                    id="hero-locality"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#15221B]/15 bg-[#FAF7F0] px-3 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
                  >
                    <option value="">All Bengaluru</option>
                    {BENGALURU_LOCALITIES.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="hero-keyword"
                    className="block text-xs font-semibold text-[#15221B]/70"
                  >
                    PG Name or Landmark
                  </label>
                  <input
                    id="hero-keyword"
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Zolo, HelloWorld, Metro..."
                    className="mt-1 w-full rounded-lg border border-[#15221B]/15 bg-[#FAF7F0] px-3 py-2.5 text-sm text-[#15221B] placeholder:text-[#15221B]/45 focus:border-[#143628] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="hero-gender"
                    className="block text-xs font-semibold text-[#15221B]/70"
                  >
                    Category
                  </label>
                  <select
                    id="hero-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#15221B]/15 bg-[#FAF7F0] px-3 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
                  >
                    <option value="">Boys, Girls &amp; Co-living</option>
                    {GENDER_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-4 pt-1">
                <span className="text-xs text-[#15221B]/60 tabular-nums">
                  {loading
                    ? 'Loading PG directory...'
                    : `${properties.length} published ${properties.length === 1 ? 'listing' : 'listings'}`}
                </span>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#143628] px-5 py-2.5 text-sm font-medium text-[#FAF7F0] transition-colors hover:bg-[#1D4B38] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Search className="h-4 w-4" />
                  Search Stays
                </button>
              </div>
            </form>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#15221B]/10 bg-[#EAE3D5] lg:col-span-5">
            <PropertyImage
              src={HERO_MEDIA}
              alt="Bengaluru residential courtyard architecture"
              className="h-72 w-full object-cover lg:h-full"
            />
          </div>
        </div>

        {/* 4-Column Popular Bengaluru Localities Strip */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {POPULAR_LOCALITIES.map((loc) => {
            const stats = getLocalityStats(loc.name)
            return (
              <Link
                key={loc.name}
                to={`/explore?locality=${encodeURIComponent(loc.name)}`}
                className="group flex flex-col justify-between rounded-xl border border-[#15221B]/10 bg-white p-5 transition-colors hover:border-[#143628]/40"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-display text-lg font-semibold text-[#15221B] group-hover:text-[#143628]">
                      <MapPin className="h-4 w-4 text-[#143628]" />
                      {loc.name}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#15221B]/40 transition-transform group-hover:translate-x-0.5 group-hover:text-[#143628]" />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#15221B]/65">{loc.tagline}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#15221B]/10 pt-3 text-xs font-medium text-[#15221B]/75 tabular-nums">
                  <span>
                    {stats.count > 0
                      ? `${stats.count} ${stats.count === 1 ? 'listing' : 'listings'}`
                      : 'Browse area'}
                  </span>
                  <span>
                    {stats.minRent ? `From ${formatINR(stats.minRent)}/mo` : 'Explore'}
                  </span>
                </div>
              </Link>
            )
          })}
        </div>

        {/* All 15 Bengaluru Localities Quick Index */}
        <div className="mt-6 rounded-xl border border-[#15221B]/10 bg-[#F3EFE6]/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#15221B]/80">
              Explore across all {BENGALURU_LOCALITIES.length} Bengaluru localities
            </span>
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#143628]">
              <Link to="/localities" className="hover:underline underline-offset-4">
                Read Locality Guide →
              </Link>
              <Link to="/explore?view=map" className="hover:underline underline-offset-4">
                Open Bengaluru Map View →
              </Link>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {BENGALURU_LOCALITIES.map((locName) => {
              const stats = getLocalityStats(locName)
              return (
                <Link
                  key={locName}
                  to={`/explore?locality=${encodeURIComponent(locName)}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#15221B]/15 bg-white px-3 py-1.5 text-xs font-medium text-[#15221B] transition-colors hover:border-[#143628] hover:text-[#143628] tabular-nums"
                >
                  <span>{locName}</span>
                  {stats.count > 0 && (
                    <span className="text-[11px] font-semibold text-[#143628]">
                      ({stats.count})
                    </span>
                  )}
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Recently Viewed Stays (shown only when user has viewed listings) */}
      {!loading && recentlyViewedProperties.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#143628]" />
              <h2 className="font-display text-2xl font-semibold text-[#15221B]">
                Recently Viewed
              </h2>
            </div>
            <Link
              to="/compare"
              className="text-xs font-semibold text-[#143628] hover:underline underline-offset-4"
            >
              Compare PGs →
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recentlyViewedProperties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        </section>
      )}

      {/* Published Directory Listings Section */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#15221B] sm:text-3xl">
              Bengaluru PG Directory
            </h2>
            <p className="mt-1 text-sm text-[#15221B]/70">
              Includes listings verified by Stay Wise BLR and unverified public business directory
              records with original source URLs.
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#143628] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            View all &amp; map
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {!loading && isFirestoreEmpty && (
          <div className="mt-6 flex flex-col gap-3 rounded-xl border border-[#8C3D2B]/25 bg-[#F3EFE6] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[#15221B]/85">
              <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#8C3D2B]" />
              <div>
                <strong>Firebase database currently has 0 saved listings.</strong> Showing genuine
                public directory Bengaluru PG records below so you can search right away.
                {importFeedback && (
                  <p className="mt-1 font-semibold text-[#143628]">{importFeedback}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleImportToFirebase}
              disabled={importing}
              className="rounded-lg bg-[#143628] px-4 py-2 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {importing ? 'Importing...' : 'Import to Firebase'}
            </button>
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-88 animate-pulse rounded-xl border border-[#15221B]/10 bg-[#F3EFE6]"
              />
            ))}
          </div>
        ) : featuredProperties.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#15221B]/10 bg-white p-10 text-center">
            <h3 className="font-display text-2xl font-semibold text-[#15221B]">
              No published PG listings available
            </h3>
            <p className="mx-auto mt-2 max-w-lg text-sm text-[#15221B]/70">
              Submit a PG property or import genuine public directory listings in the Owner or
              Admin studio.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredProperties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        )}
      </section>

      {/* Owner Submission CTA */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 rounded-2xl border border-[#15221B]/10 bg-[#143628] p-8 text-[#FAF7F0] md:grid-cols-12 md:items-center md:p-10">
          <div className="md:col-span-8">
            <h2 className="font-display text-2xl font-semibold sm:text-3xl">
              Own or Manage a PG in Bengaluru?
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#FAF7F0]/85">
              Register as an owner, pin your real address on Google Maps, and submit your PG
              listing for StayWise BLR verification so residents can contact you directly on phone or
              WhatsApp.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 md:col-span-4 md:justify-end">
            <Link
              to="/owner"
              className="rounded-lg bg-[#FAF7F0] px-5 py-3 text-sm font-semibold text-[#15221B] transition-colors hover:bg-[#EAE3D5] whitespace-nowrap shrink-0"
            >
              Submit PG Listing
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}
