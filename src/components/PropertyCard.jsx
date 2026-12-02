import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Camera,
  ExternalLink,
  GitCompareArrows,
  Heart,
  MapPin,
  Navigation,
  ShieldCheck,
} from 'lucide-react'
import PropertyImage from './PropertyImage'
import { useAuth } from '../context/AuthContext'
import { useCompare } from '../context/CompareContext'
import {
  formatBedsLabel,
  formatRentLabel,
  getGoogleMapsSearchUrl,
} from '../utils/contactLinks'
import { formatLastUpdated } from '../utils/userHistory'
import { LISTING_STATUS_LABELS } from '../data/demoData'

export { formatINR } from '../utils/contactLinks'

export default function PropertyCard({ property }) {
  const { savedIds, toggleSaved } = useAuth()
  const { isCompared, toggleCompare } = useCompare()

  const isSaved = savedIds.includes(property.id)
  const compared = isCompared(property.id)
  const coverImage = property.images?.[0] || ''
  const photoCount = Array.isArray(property.images) ? property.images.length : 0
  const isVerified = property.status === 'approved'

  const handleToggleSave = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    await toggleSaved(property.id)
  }

  const handleToggleCompare = (e) => {
    e.preventDefault()
    e.stopPropagation()
    toggleCompare(property.id)
  }

  const activeHighlights = []
  if (property.amenities?.meals) activeHighlights.push('Meals')
  if (property.amenities?.wifi) activeHighlights.push('Wi-Fi')
  if (property.amenities?.ac) activeHighlights.push('AC')
  if (property.amenities?.laundry) activeHighlights.push('Laundry')
  if (property.amenities?.attachedBathroom) activeHighlights.push('Attached Bath')

  const verificationLabel =
    LISTING_STATUS_LABELS[property.status] || 'Public listing – details need confirmation'
  const googleMapsUrl = getGoogleMapsSearchUrl(property)
  const lastUpdatedText = formatLastUpdated(property)

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#15221B]/10 bg-white transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md">
      <Link
        to={`/stay/${property.id}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-[#EAE3D5]"
      >
        <PropertyImage
          src={coverImage}
          alt={`${property.title} in ${property.locality}`}
          emptyLabel="Photos not available"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />

        {photoCount > 1 && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-md bg-[#15221B]/80 px-2 py-1 text-[11px] font-medium text-[#FAF7F0] tabular-nums">
            <Camera className="h-3 w-3" />
            <span>{photoCount} photos</span>
          </span>
        )}

        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleCompare}
            aria-label={
              compared
                ? `Remove ${property.title} from comparison`
                : `Add ${property.title} to comparison`
            }
            aria-pressed={compared}
            className={`inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold shadow-sm transition-colors cursor-pointer ${
              compared
                ? 'bg-[#143628] text-[#FAF7F0]'
                : 'bg-[#FAF7F0]/95 text-[#15221B] hover:bg-white'
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            <span>{compared ? 'Added' : 'Compare'}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleSave}
            aria-label={isSaved ? `Remove ${property.title} from saved stays` : `Save ${property.title}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF7F0]/95 text-[#15221B] shadow-sm transition-colors hover:bg-white cursor-pointer"
          >
            <Heart
              className={`h-4 w-4 ${isSaved ? 'fill-[#B4412B] text-[#B4412B]' : 'text-[#15221B]/75'}`}
            />
          </button>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        {/* Clear Verification Badge */}
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
              isVerified
                ? 'border-[#143628]/25 bg-[#143628]/10 text-[#143628]'
                : 'border-[#8C3D2B]/25 bg-[#F3EFE6] text-[#8C3D2B]'
            }`}
          >
            {isVerified ? (
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{verificationLabel}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#15221B]/65">
          <span>{property.locality || 'Bengaluru'}</span>
          <span aria-hidden="true">·</span>
          <span>{property.genderPreference || 'Co-living'}</span>
          {lastUpdatedText !== 'Not available' && (
            <>
              <span aria-hidden="true">·</span>
              <span>Updated {lastUpdatedText}</span>
            </>
          )}
        </div>

        <Link to={`/stay/${property.id}`} className="mt-1.5 block">
          <h3 className="font-display text-lg font-semibold leading-snug text-[#15221B] group-hover:text-[#143628]">
            {property.title}
          </h3>
        </Link>

        <p className="mt-1.5 flex items-start gap-1.5 text-xs text-[#15221B]/65">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#143628]/70" />
          <span className="line-clamp-2">
            {property.address || property.landmark || 'Address not provided'}
          </span>
        </p>

        <div className="mt-3 text-xs text-[#15221B]/70">
          <span>
            {property.occupancies?.length ? property.occupancies.join(' / ') : 'Occupancy not provided'}
          </span>
          {activeHighlights.length > 0 && (
            <>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{activeHighlights.slice(0, 3).join(', ')}</span>
            </>
          )}
        </div>

        {(property.sourceUrl || googleMapsUrl) && (
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px]">
            {googleMapsUrl && (
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#143628] hover:underline"
              >
                <Navigation className="h-3 w-3" />
                <span>View on Google Maps</span>
              </a>
            )}
            {property.sourceUrl && (
              <a
                href={property.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#15221B]/70 hover:text-[#143628] hover:underline"
              >
                <span>{property.sourceName || 'Source'}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}

        <div className="mt-auto flex items-baseline justify-between gap-3 border-t border-[#15221B]/10 pt-4 mt-4">
          <span className="text-sm font-bold text-[#15221B] tabular-nums">
            {formatRentLabel(property.monthlyRent)}
          </span>

          <span
            className={`text-xs font-semibold tabular-nums whitespace-nowrap ${
              property.availableBeds > 0
                ? 'text-[#143628]'
                : property.availableBeds === 0
                  ? 'text-[#8C3D2B]'
                  : 'text-[#15221B]/65'
            }`}
          >
            {formatBedsLabel(property.availableBeds, property.totalBeds)}
          </span>
        </div>
      </div>
    </article>
  )
}
