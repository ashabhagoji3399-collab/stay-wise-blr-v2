import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ExternalLink, GitCompareArrows, Minus, Navigation, Trash2 } from 'lucide-react'
import { AMENITY_DEFINITIONS, LISTING_STATUS_LABELS } from '../data/demoData'
import { useCompare } from '../context/CompareContext'
import { fetchPropertiesByIds } from '../services/stayService'
import PropertyImage from '../components/PropertyImage'
import {
  formatBedsLabel,
  formatDepositLabel,
  formatRentLabel,
  getGoogleMapsSearchUrl,
} from '../utils/contactLinks'
import { formatLastUpdated } from '../utils/userHistory'

export default function ComparePage() {
  const { compareIds, removeCompare, clearCompare } = useCompare()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    if (compareIds.length === 0) {
      setItems([])
      setLoading(false)
      return
    }
    setLoading(true)
    fetchPropertiesByIds(compareIds)
      .then((res) => {
        if (active) {
          setItems(res)
          setLoading(false)
        }
      })
      .catch(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [compareIds])

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-[#15221B]/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#143628]">Side-by-Side Comparison</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#15221B]">
            Compare Bengaluru PGs
          </h1>
          <p className="mt-1.5 text-sm text-[#15221B]/70">
            Compare up to 3 PGs across verified rent, deposit, facilities, location, and
            verification status. Missing details are displayed honestly as “Not provided”.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="rounded-lg border border-[#15221B]/20 bg-white px-4 py-2 text-xs font-semibold text-[#15221B] hover:bg-[#F3EFE6] cursor-pointer"
            >
              Clear All
            </button>
          )}
          <Link
            to="/explore"
            className="rounded-lg bg-[#143628] px-4 py-2 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38]"
          >
            Browse More PGs
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="mt-8 h-96 animate-pulse rounded-2xl bg-[#F3EFE6]" />
      ) : items.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-[#15221B]/10 bg-white p-12 text-center">
          <GitCompareArrows className="mx-auto h-10 w-10 text-[#143628]" />
          <h2 className="mt-4 font-display text-2xl font-semibold text-[#15221B]">
            No PGs selected to compare
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#15221B]/70">
            Click “Compare” on up to 3 PG cards across Bengaluru to compare rent, deposits,
            facilities, and addresses side by side.
          </p>
          <Link
            to="/explore"
            className="mt-6 inline-block rounded-lg bg-[#143628] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] hover:bg-[#1D4B38]"
          >
            Explore Bengaluru PGs
          </Link>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-[#15221B]/10 bg-white shadow-xs">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#15221B]/10 bg-[#FAF7F0]">
                <th className="w-48 p-5 align-top text-xs font-semibold text-[#15221B]/65">
                  Property Details
                </th>
                {items.map((item) => (
                  <th key={item.id} className="w-64 p-5 align-top">
                    <div className="overflow-hidden rounded-xl border border-[#15221B]/10 bg-[#EAE3D5] aspect-[4/3]">
                      <PropertyImage
                        src={item.images?.[0] || ''}
                        alt={item.title}
                        emptyLabel="Photos not available"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="mt-3 flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold text-[#143628]">
                          {item.locality} · {item.genderPreference}
                        </p>
                        <Link
                          to={`/stay/${item.id}`}
                          className="mt-0.5 block font-display text-lg font-semibold text-[#15221B] hover:text-[#143628]"
                        >
                          {item.title}
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCompare(item.id)}
                        aria-label={`Remove ${item.title} from comparison`}
                        className="rounded-lg border border-[#15221B]/15 p-1.5 text-[#15221B]/60 hover:text-[#8C3D2B] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#15221B]/10">
              <tr>
                <td className="p-4 text-xs font-semibold text-[#15221B]/70">Verification Status</td>
                {items.map((item) => (
                  <td key={item.id} className="p-4 text-xs font-semibold">
                    <span
                      className={
                        item.status === 'approved' ? 'text-[#143628]' : 'text-[#8C3D2B]'
                      }
                    >
                      {LISTING_STATUS_LABELS[item.status] ||
                        'Public listing – details need confirmation'}
                    </span>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 text-xs font-semibold text-[#15221B]/70">Monthly Rent</td>
                {items.map((item) => (
                  <td key={item.id} className="p-4 font-bold text-[#15221B] tabular-nums">
                    {formatRentLabel(item.monthlyRent)}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 text-xs font-semibold text-[#15221B]/70">Security Deposit</td>
                {items.map((item) => (
                  <td key={item.id} className="p-4 text-xs font-medium text-[#15221B] tabular-nums">
                    {formatDepositLabel(item.deposit)}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 text-xs font-semibold text-[#15221B]/70">Notice Period</td>
                {items.map((item) => (
                  <td key={item.id} className="p-4 text-xs text-[#15221B]/80">
                    {item.noticePeriod || 'Not provided'}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 text-xs font-semibold text-[#15221B]/70">Room Sharing</td>
                {items.map((item) => (
                  <td key={item.id} className="p-4 text-xs text-[#15221B]/80">
                    {item.occupancies?.length ? item.occupancies.join(', ') : 'Not provided'}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 text-xs font-semibold text-[#15221B]/70">Bed Availability</td>
                {items.map((item) => (
                  <td key={item.id} className="p-4 text-xs text-[#15221B]/80 tabular-nums">
                    {formatBedsLabel(item.availableBeds, item.totalBeds)}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 text-xs font-semibold text-[#15221B]/70">Contact Number</td>
                {items.map((item) => (
                  <td key={item.id} className="p-4 text-xs text-[#15221B]/80 tabular-nums">
                    {item.ownerPhone || 'Not provided'}
                  </td>
                ))}
              </tr>

              {AMENITY_DEFINITIONS.map((am) => (
                <tr key={am.key}>
                  <td className="p-4 text-xs font-semibold text-[#15221B]/70">{am.label}</td>
                  {items.map((item) => {
                    const has = Boolean(item.amenities?.[am.key])
                    return (
                      <td key={item.id} className="p-4 text-xs">
                        {has ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#143628]">
                            <Check className="h-3.5 w-3.5" />
                            Included
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[#15221B]/45">
                            <Minus className="h-3.5 w-3.5" />
                            Not provided
                          </span>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}

              <tr>
                <td className="p-4 text-xs font-semibold text-[#15221B]/70">Street Address</td>
                {items.map((item) => (
                  <td key={item.id} className="p-4 text-xs leading-relaxed text-[#15221B]/80">
                    {item.address || 'Not provided'}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="p-4 text-xs font-semibold text-[#15221B]/70">Last Updated</td>
                {items.map((item) => (
                  <td key={item.id} className="p-4 text-xs text-[#15221B]/70 tabular-nums">
                    {formatLastUpdated(item)}
                  </td>
                ))}
              </tr>

              <tr className="bg-[#FAF7F0]">
                <td className="p-4 text-xs font-semibold text-[#15221B]/70">Actions</td>
                {items.map((item) => {
                  const mapsUrl = getGoogleMapsSearchUrl(item)
                  return (
                    <td key={item.id} className="p-4">
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to={`/stay/${item.id}`}
                          className="rounded-lg bg-[#143628] px-3 py-1.5 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38]"
                        >
                          View Details
                        </Link>
                        {mapsUrl && (
                          <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#15221B]/20 bg-white px-2.5 py-1.5 text-xs font-medium text-[#15221B]"
                          >
                            <Navigation className="h-3 w-3 text-[#143628]" />
                            Maps
                          </a>
                        )}
                        {item.sourceUrl && (
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#15221B]/20 bg-white px-2.5 py-1.5 text-xs font-medium text-[#15221B]"
                          >
                            Source
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </td>
                  )
                })}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
