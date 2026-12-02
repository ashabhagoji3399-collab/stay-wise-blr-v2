import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Compass, Map as MapIcon, MapPin, Train } from 'lucide-react'
import { LOCALITY_GUIDES } from '../data/demoData'
import { PUBLIC_DIRECTORY_LISTINGS } from '../data/publicDirectoryListings'
import { fetchDirectoryCatalogWithStatus } from '../services/stayService'
import { formatINR } from '../utils/contactLinks'

export default function LocalityGuidePage() {
  const [properties, setProperties] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    let active = true
    fetchDirectoryCatalogWithStatus()
      .then((res) => {
        if (active) {
          setProperties(res.properties)
          setLoading(false)
        }
      })
      .catch(() => {
        if (active) {
          setProperties(PUBLIC_DIRECTORY_LISTINGS)
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [])

  const enrichedLocalities = useMemo(() => {
    const q = search.trim().toLowerCase()
    return LOCALITY_GUIDES.filter((loc) => {
      if (!q) return true
      return (
        loc.name.toLowerCase().includes(q) ||
        loc.landmarks.toLowerCase().includes(q) ||
        loc.transit.toLowerCase().includes(q) ||
        loc.zone.toLowerCase().includes(q)
      )
    }).map((loc) => {
      const matches = properties.filter((p) => p.locality === loc.name)
      const priced = matches.map((m) => Number(m.monthlyRent)).filter((r) => r > 0)
      const minRent = priced.length > 0 ? Math.min(...priced) : null
      const boys = matches.filter((m) => m.genderPreference === 'Boys').length
      const girls = matches.filter((m) => m.genderPreference === 'Girls').length
      const coliving = matches.filter((m) => m.genderPreference === 'Co-living').length
      const verified = matches.filter((m) => m.status === 'approved').length

      return {
        ...loc,
        totalCount: matches.length,
        verifiedCount: verified,
        minRent,
        boys,
        girls,
        coliving,
      }
    })
  }, [properties, search])

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-[#15221B]/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#143628]">Neighbourhood Directory</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#15221B] sm:text-4xl">
            Bengaluru PG Locality Guide
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#15221B]/70">
            Explore real PG availability, Metro &amp; ORR connectivity, and genuine starting monthly
            rents across 15 Bengaluru residential and tech-corridor localities.
          </p>
        </div>

        <div className="w-full sm:w-72">
          <label htmlFor="locality-guide-search" className="sr-only">
            Filter localities
          </label>
          <input
            id="locality-guide-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by area, Metro, or hub..."
            className="w-full rounded-lg border border-[#15221B]/20 bg-white px-3.5 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-xl bg-[#F3EFE6]" />
          ))}
        </div>
      ) : enrichedLocalities.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-[#15221B]/10 bg-white p-12 text-center">
          <Compass className="mx-auto h-9 w-9 text-[#143628]" />
          <h2 className="mt-3 font-display text-2xl font-semibold text-[#15221B]">
            No matching locality found
          </h2>
          <button
            type="button"
            onClick={() => setSearch('')}
            className="mt-4 rounded-lg bg-[#143628] px-4 py-2 text-xs font-semibold text-[#FAF7F0] cursor-pointer"
          >
            Show All 15 Localities
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {enrichedLocalities.map((loc) => (
            <article
              key={loc.name}
              className="flex flex-col justify-between rounded-2xl border border-[#15221B]/10 bg-white p-6"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-[#143628]">{loc.zone}</p>
                    <h2 className="mt-1 flex items-center gap-1.5 font-display text-2xl font-semibold text-[#15221B]">
                      <MapPin className="h-4 w-4 text-[#143628]" />
                      {loc.name}
                    </h2>
                  </div>
                  <span className="rounded-md bg-[#F3EFE6] px-2.5 py-1 text-xs font-semibold text-[#15221B] tabular-nums">
                    {loc.totalCount} {loc.totalCount === 1 ? 'PG' : 'PGs'}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#15221B]/75">{loc.summary}</p>

                <div className="mt-4 space-y-2 border-t border-[#15221B]/10 pt-3 text-xs text-[#15221B]/80">
                  <p className="flex items-start gap-2">
                    <Train className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#143628]" />
                    <span>{loc.transit}</span>
                  </p>
                  <p className="text-[11px] text-[#15221B]/65">
                    <strong>Key hubs:</strong> {loc.landmarks}
                  </p>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#FAF7F0] p-3 text-xs">
                  <div>
                    <dt className="text-[11px] text-[#15221B]/60">Lowest Listed Rent</dt>
                    <dd className="mt-0.5 font-bold text-[#143628] tabular-nums">
                      {loc.minRent ? `From ${formatINR(loc.minRent)}/mo` : 'Confirm with owners'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[#15221B]/60">Available Categories</dt>
                    <dd className="mt-0.5 font-medium text-[#15221B] tabular-nums">
                      {loc.totalCount === 0
                        ? 'None listed yet'
                        : [
                            loc.boys > 0 ? `Boys (${loc.boys})` : null,
                            loc.girls > 0 ? `Girls (${loc.girls})` : null,
                            loc.coliving > 0 ? `Co-living (${loc.coliving})` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-5 flex items-center gap-2 border-t border-[#15221B]/10 pt-4">
                <Link
                  to={`/explore?locality=${encodeURIComponent(loc.name)}`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#143628] px-3.5 py-2 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38]"
                >
                  <span>Browse Area Stays</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to={`/explore?locality=${encodeURIComponent(loc.name)}&view=map`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#15221B]/20 bg-white px-3 py-2 text-xs font-medium text-[#15221B] hover:bg-[#F3EFE6]"
                >
                  <MapIcon className="h-3.5 w-3.5 text-[#143628]" />
                  <span>Map</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
