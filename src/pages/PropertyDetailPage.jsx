import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CalendarClock,
  Check,
  ExternalLink,
  Flag,
  GitCompareArrows,
  Heart,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react'
import {
  AMENITY_DEFINITIONS,
  LISTING_STATUS_LABELS,
  REPORT_ISSUE_TYPES,
} from '../data/demoData'
import {
  createEnquiry,
  createListingReport,
  createOwnershipClaim,
  fetchPropertyById,
} from '../services/stayService'
import { useAuth } from '../context/AuthContext'
import { useCompare } from '../context/CompareContext'
import PropertyImage from '../components/PropertyImage'
import PropertyLocationMap from '../components/PropertyLocationMap'
import {
  formatBedsLabel,
  formatDepositLabel,
  formatRentLabel,
  getCallHref,
  getWhatsAppHref,
} from '../utils/contactLinks'
import { formatLastUpdated, recordRecentlyViewed } from '../utils/userHistory'

export default function PropertyDetailPage() {
  const { id } = useParams()
  const { user, savedIds, toggleSaved, loginWithGoogle } = useAuth()
  const { isCompared, toggleCompare } = useCompare()

  const [property, setProperty] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeImgIdx, setActiveImgIdx] = useState(0)

  const [tenantName, setTenantName] = useState('')
  const [tenantPhone, setTenantPhone] = useState('')
  const [tenantEmail, setTenantEmail] = useState('')
  const [occupancyPreference, setOccupancyPreference] = useState('Single')
  const [moveInDate, setMoveInDate] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submittedEnquiry, setSubmittedEnquiry] = useState(null)
  const [enquiryError, setEnquiryError] = useState('')

  // Report Incorrect Information state
  const [reportOpen, setReportOpen] = useState(false)
  const [reportIssueType, setReportIssueType] = useState(REPORT_ISSUE_TYPES[0])
  const [reportDetails, setReportDetails] = useState('')
  const [reportSubmitting, setReportSubmitting] = useState(false)
  const [reportSubmitted, setReportSubmitted] = useState(false)
  const [reportError, setReportError] = useState('')

  // Claim This PG state
  const [claimOpen, setClaimOpen] = useState(false)
  const [claimPhone, setClaimPhone] = useState('')
  const [claimNote, setClaimNote] = useState('')
  const [claimSubmitting, setClaimSubmitting] = useState(false)
  const [claimSubmitted, setClaimSubmitted] = useState(false)
  const [claimError, setClaimError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setActiveImgIdx(0)
    setSubmittedEnquiry(null)
    setReportOpen(false)
    setReportSubmitted(false)
    setClaimOpen(false)
    setClaimSubmitted(false)

    fetchPropertyById(id)
      .then((data) => {
        if (active) {
          setProperty(data)
          if (data?.id) {
            recordRecentlyViewed(data.id)
          }
          if (data?.occupancies?.length) {
            setOccupancyPreference(data.occupancies[0])
          }
          setLoading(false)
        }
      })
      .catch(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  useEffect(() => {
    if (user) {
      setTenantName((prev) => prev || user.name || '')
      setTenantPhone((prev) => prev || user.phone || '')
      setTenantEmail((prev) => prev || user.email || '')
      setClaimPhone((prev) => prev || user.phone || '')
    }
  }, [user])

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="h-96 animate-pulse rounded-2xl bg-[#F3EFE6]" />
      </main>
    )
  }

  if (!property) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-3xl font-semibold text-[#15221B]">
          Listing Not Available
        </h1>
        <p className="mt-3 text-sm text-[#15221B]/70">
          This listing may have been rejected, unpublished, or removed.
        </p>
        <Link
          to="/explore"
          className="mt-6 inline-block rounded-lg bg-[#143628] px-5 py-2.5 text-sm font-medium text-[#FAF7F0]"
        >
          Back to Browse PGs
        </Link>
      </main>
    )
  }

  const images = property.images?.length ? property.images : []
  const activeImageLabel = property.imageLabels?.[activeImgIdx] || ''
  const isSaved = savedIds.includes(property.id)
  const compared = isCompared(property.id)
  const callHref = getCallHref(property.ownerPhone)
  const whatsappHref = getWhatsAppHref(
    property.ownerWhatsapp || property.ownerPhone,
    property.title
  )
  const isVerified = property.status === 'approved'
  const isHiddenStatus = property.status === 'rejected' || property.status === 'unpublished'
  const isUnclaimedDirectory =
    property.ownerId === 'public_directory' ||
    Boolean(property.isDirectoryFallback) ||
    property.status === 'public'
  const hasAnyConfirmedAmenities = AMENITY_DEFINITIONS.some((item) =>
    Boolean(property.amenities?.[item.key])
  )

  const verificationLabel =
    LISTING_STATUS_LABELS[property.status] || 'Public listing – details need confirmation'
  const lastUpdatedText = formatLastUpdated(property)

  const handleEnquirySubmit = async (e) => {
    e.preventDefault()
    setEnquiryError('')
    if (!tenantName.trim() || !tenantPhone.trim()) {
      setEnquiryError('Please provide your full name and phone number.')
      return
    }

    setSubmitting(true)
    try {
      const created = await createEnquiry(
        {
          propertyId: property.id,
          propertyTitle: property.title,
          ownerId: property.ownerId,
          tenantName,
          tenantPhone,
          tenantEmail,
          occupancyPreference,
          moveInDate,
          message,
        },
        user
      )
      setSubmittedEnquiry(created)
    } catch (err) {
      setEnquiryError(err?.message || 'Unable to submit enquiry. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReportSubmit = async (e) => {
    e.preventDefault()
    setReportError('')
    if (reportDetails.trim().length < 5) {
      setReportError('Please enter at least 5 characters describing the issue.')
      return
    }
    setReportSubmitting(true)
    try {
      await createListingReport(
        {
          propertyId: property.id,
          propertyTitle: property.title,
          issueType: reportIssueType,
          details: reportDetails.trim(),
        },
        user
      )
      setReportSubmitted(true)
      setReportDetails('')
    } catch (err) {
      setReportError(err?.message || 'Unable to submit report right now.')
    } finally {
      setReportSubmitting(false)
    }
  }

  const handleClaimSubmit = async (e) => {
    e.preventDefault()
    setClaimError('')
    if (claimPhone.trim().length < 5) {
      setClaimError('Please enter a valid contact phone number.')
      return
    }
    if (claimNote.trim().length < 5) {
      setClaimError('Please share how we can verify your ownership or management role.')
      return
    }
    setClaimSubmitting(true)
    try {
      await createOwnershipClaim(
        {
          propertyId: property.id,
          propertyTitle: property.title,
          claimantPhone: claimPhone.trim(),
          verificationNote: claimNote.trim(),
        },
        user
      )
      setClaimSubmitted(true)
      setClaimNote('')
    } catch (err) {
      setClaimError(err?.message || 'Unable to submit ownership claim right now.')
    } finally {
      setClaimSubmitting(false)
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/explore"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#15221B]/75 hover:text-[#143628]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Bengaluru PGs
        </Link>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => toggleCompare(property.id)}
            aria-pressed={compared}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium cursor-pointer ${
              compared
                ? 'border-[#143628] bg-[#143628] text-[#FAF7F0]'
                : 'border-[#15221B]/20 bg-white text-[#15221B] hover:border-[#143628]'
            }`}
          >
            <GitCompareArrows className="h-4 w-4" />
            <span>{compared ? 'Added to Compare' : 'Compare'}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleSaved(property.id)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#15221B]/20 bg-white px-4 py-2 text-sm font-medium text-[#15221B] hover:border-[#143628] cursor-pointer"
          >
            <Heart
              className={`h-4 w-4 ${isSaved ? 'fill-[#B4412B] text-[#B4412B]' : 'text-[#15221B]/70'}`}
            />
            <span>{isSaved ? 'Saved' : 'Save Stay'}</span>
          </button>
        </div>
      </div>

      {isHiddenStatus ? (
        <div className="mb-6 rounded-xl border border-[#8C3D2B]/30 bg-[#8C3D2B]/10 px-5 py-3.5 text-sm text-[#8C3D2B]">
          <strong>{verificationLabel}:</strong> This listing is hidden from public search.
          {property.status === 'rejected' && property.rejectionReason
            ? ` Reason: ${property.rejectionReason}`
            : ''}
        </div>
      ) : !isVerified ? (
        <div className="mb-6 flex flex-col gap-2 rounded-xl border border-[#8C3D2B]/25 bg-[#F3EFE6] px-5 py-3.5 text-sm text-[#15221B] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#8C3D2B]" />
            <span>
              <strong>Public listing – details need confirmation.</strong> Pricing, room
              availability, amenities, and contact information not listed here have not been
              independently verified by StayWise BLR.
            </span>
          </div>
          {property.sourceUrl && (
            <a
              href={property.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#143628] hover:underline whitespace-nowrap shrink-0"
            >
              <span>Check original source</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-8">
          <div>
            <div className="relative overflow-hidden rounded-2xl border border-[#15221B]/10 bg-[#EAE3D5] aspect-[4/3]">
              <PropertyImage
                src={images[activeImgIdx] || ''}
                alt={`${property.title} photo${activeImageLabel ? ` - ${activeImageLabel}` : ''}`}
                emptyLabel="Photos not available"
                className="h-full w-full object-cover"
              />
              {images.length > 0 && (
                <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-t from-[#15221B]/85 via-[#15221B]/45 to-transparent px-4 py-3 text-xs text-[#FAF7F0]">
                  <span className="font-medium">
                    {activeImageLabel ? `${activeImageLabel} · ` : ''}
                    Photo {activeImgIdx + 1} of {images.length}
                  </span>
                  <span className="text-[11px] text-[#FAF7F0]/85">
                    Image source: {property.sourceName || property.ownerName || 'Owner Upload'}
                  </span>
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                {images.map((img, idx) => {
                  const thumbLabel = property.imageLabels?.[idx]
                  return (
                    <button
                      key={`${img}-${idx}`}
                      type="button"
                      onClick={() => setActiveImgIdx(idx)}
                      className={`group relative h-20 w-28 shrink-0 overflow-hidden rounded-lg border transition-opacity cursor-pointer ${
                        activeImgIdx === idx
                          ? 'border-[#143628] ring-2 ring-[#143628]/25'
                          : 'border-[#15221B]/15 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <PropertyImage
                        src={img}
                        alt={`${property.title} thumbnail ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      {thumbLabel && (
                        <span className="absolute inset-x-0 bottom-0 bg-[#15221B]/75 px-1.5 py-0.5 text-[10px] font-medium text-[#FAF7F0] truncate">
                          {thumbLabel}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="border-b border-[#15221B]/10 pb-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1 text-xs font-semibold ${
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

              <span className="inline-flex items-center gap-1.5 text-xs text-[#15221B]/65 tabular-nums">
                <CalendarClock className="h-3.5 w-3.5 text-[#143628]" />
                Last updated: {lastUpdatedText}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#143628]">
              <span>{property.locality || 'Bengaluru'}</span>
              <span aria-hidden="true">·</span>
              <span>{property.genderPreference}</span>
              <span aria-hidden="true">·</span>
              <span>{property.occupancies?.join(' / ') || 'Occupancy not provided'}</span>
            </div>

            <h1 className="mt-2 font-display text-3xl font-semibold text-[#15221B] sm:text-4xl">
              {property.title}
            </h1>

            <div className="mt-3 space-y-1 text-sm text-[#15221B]/75">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#143628]" />
                <span>{property.address || 'Address not provided'}</span>
              </p>
              <p className="pl-6 text-xs text-[#15221B]/60">
                Landmark: {property.landmark || 'Not provided'}
              </p>
            </div>

            {property.sourceUrl && (
              <div className="mt-4 rounded-xl border border-[#15221B]/10 bg-[#F3EFE6] px-4 py-3 text-xs text-[#15221B]/80">
                <span className="font-semibold text-[#15221B]">Original Directory Source: </span>
                <a
                  href={property.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#143628] hover:underline break-all"
                >
                  <span>{property.sourceName || property.sourceUrl}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              </div>
            )}
          </div>

          <div>
            <h2 className="font-display text-xl font-semibold text-[#15221B]">About this PG</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#15221B]/80">
              {property.description || 'No additional description provided.'}
            </p>
          </div>

          <div className="border-t border-[#15221B]/10 pt-6">
            <h2 className="font-display text-xl font-semibold text-[#15221B]">
              Facilities &amp; Amenities
            </h2>
            {!hasAnyConfirmedAmenities && (
              <p className="mt-2 text-xs text-[#15221B]/70">
                Amenities have not been confirmed for this listing — check the original source or
                confirm directly with the owner.
              </p>
            )}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {AMENITY_DEFINITIONS.map((item) => {
                const included = Boolean(property.amenities?.[item.key])
                return (
                  <div
                    key={item.key}
                    className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
                      included
                        ? 'border-[#15221B]/15 bg-white text-[#15221B]'
                        : 'border-[#15221B]/10 bg-[#F3EFE6]/60 text-[#15221B]/55'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {included ? (
                        <Check className="h-4 w-4 text-[#143628]" />
                      ) : (
                        <Minus className="h-4 w-4 text-[#15221B]/35" />
                      )}
                      <span>{item.label}</span>
                    </span>
                    <span className="text-xs font-medium">
                      {included ? 'Included' : 'Not provided'}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Interactive Google Map Location */}
          <PropertyLocationMap
            title={property.title}
            address={property.address}
            locality={property.locality}
            location={property.location}
            placeId={property.placeId}
          />
        </div>

        {/* Right Column: Pricing, Direct Call/WhatsApp, Trust Actions & Enquiry */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 space-y-6">
            <div className="rounded-2xl border border-[#15221B]/15 bg-white p-6">
              <div className="flex items-baseline justify-between gap-2 border-b border-[#15221B]/10 pb-4">
                <span className="text-2xl font-bold text-[#15221B] tabular-nums">
                  {formatRentLabel(property.monthlyRent)}
                </span>
                <span
                  className={`text-xs font-semibold tabular-nums ${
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

              <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-[#15221B]/60">Security Deposit</dt>
                  <dd className="mt-0.5 font-semibold text-[#15221B] tabular-nums">
                    {formatDepositLabel(property.deposit)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#15221B]/60">Notice Period</dt>
                  <dd className="mt-0.5 font-semibold text-[#15221B]">
                    {property.noticePeriod || 'Not provided'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#15221B]/60">Occupancy Options</dt>
                  <dd className="mt-0.5 font-semibold text-[#15221B]">
                    {property.occupancies?.join(', ') || 'Not provided'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#15221B]/60">Category</dt>
                  <dd className="mt-0.5 font-semibold text-[#15221B]">
                    {property.genderPreference || 'Not provided'}
                  </dd>
                </div>
              </dl>

              {/* Owner / Directory Contact + Genuine Call & WhatsApp Buttons */}
              <div className="mt-5 rounded-xl bg-[#F3EFE6] p-4">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="h-4 w-4 text-[#143628]" />
                  <div>
                    <p className="text-xs text-[#15221B]/60">Listing Contact</p>
                    <p className="text-sm font-semibold text-[#15221B]">
                      {property.ownerName || 'Not provided'}
                    </p>
                  </div>
                </div>

                {callHref || whatsappHref ? (
                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {callHref && (
                      <a
                        href={callHref}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#15221B]/20 bg-white px-4 py-2.5 text-xs font-semibold text-[#15221B] hover:border-[#143628]"
                      >
                        <Phone className="h-3.5 w-3.5 text-[#143628]" />
                        Call Owner
                      </a>
                    )}
                    {whatsappHref && (
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#143628] px-4 py-2.5 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp Owner
                      </a>
                    )}
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-[#15221B]/70">
                    Phone / WhatsApp number not provided on this public record.
                    {property.sourceUrl ? ' Visit the original source URL to confirm contact details.' : ''}
                  </p>
                )}

                {property.ownerPhone && (
                  <p className="mt-2.5 text-xs text-[#15221B]/70 tabular-nums">
                    Contact: {property.ownerPhone}
                  </p>
                )}

                {property.sourceUrl && (
                  <a
                    href={property.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#143628]/30 bg-white px-4 py-2.5 text-xs font-semibold text-[#143628] hover:bg-[#143628] hover:text-[#FAF7F0] transition-colors"
                  >
                    <span>Open Original Directory Source</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              {/* Trust & Safety Actions: Claim This PG & Report Incorrect Info */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#15221B]/10 pt-4 text-xs">
                {isUnclaimedDirectory && (
                  <button
                    type="button"
                    onClick={() => {
                      setClaimOpen((prev) => !prev)
                      setReportOpen(false)
                    }}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#143628] hover:underline cursor-pointer"
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    <span>Claim This PG</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setReportOpen((prev) => !prev)
                    setClaimOpen(false)
                  }}
                  className="inline-flex items-center gap-1.5 font-medium text-[#8C3D2B] hover:underline cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>Report Incorrect Information</span>
                </button>
              </div>
            </div>

            {/* Claim This PG Form */}
            {claimOpen && isUnclaimedDirectory && (
              <div className="rounded-2xl border border-[#143628]/25 bg-white p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-[#15221B]">
                    Claim Ownership of {property.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setClaimOpen(false)}
                    aria-label="Close claim form"
                    className="text-[#15221B]/60 hover:text-[#15221B] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-1 text-xs text-[#15221B]/70">
                  Manage rent, photos, and vacancies directly once verified by StayWise BLR admin.
                </p>

                {!user ? (
                  <button
                    type="button"
                    onClick={() => loginWithGoogle('owner')}
                    className="mt-4 w-full rounded-lg bg-[#143628] px-4 py-2.5 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38] cursor-pointer"
                  >
                    Sign in with Google to Claim PG
                  </button>
                ) : claimSubmitted ? (
                  <div className="mt-4 rounded-xl border border-[#143628]/25 bg-[#143628]/5 p-4 text-xs text-[#143628]">
                    Ownership claim submitted for review. Track its status in your{' '}
                    <Link to="/owner" className="font-semibold underline">
                      Owner Studio
                    </Link>
                    .
                  </div>
                ) : (
                  <form onSubmit={handleClaimSubmit} className="mt-4 space-y-3">
                    {claimError && (
                      <div className="rounded-lg border border-[#8C3D2B]/30 bg-[#8C3D2B]/10 px-3 py-2 text-xs text-[#8C3D2B]">
                        {claimError}
                      </div>
                    )}
                    <div>
                      <label htmlFor="claim-phone" className="block text-xs font-semibold text-[#15221B]/75">
                        Owner / Manager Phone Number *
                      </label>
                      <input
                        id="claim-phone"
                        type="tel"
                        required
                        maxLength={30}
                        value={claimPhone}
                        onChange={(e) => setClaimPhone(e.target.value)}
                        placeholder="+91 98XXXXXXXX"
                        className="mt-1 w-full rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3 py-2 text-sm text-[#15221B]"
                      />
                    </div>
                    <div>
                      <label htmlFor="claim-note" className="block text-xs font-semibold text-[#15221B]/75">
                        Verification Details *
                      </label>
                      <textarea
                        id="claim-note"
                        rows={3}
                        required
                        maxLength={1000}
                        value={claimNote}
                        onChange={(e) => setClaimNote(e.target.value)}
                        placeholder="Mention your role, business registration, or official contact number listed on your website..."
                        className="mt-1 w-full rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3 py-2 text-xs text-[#15221B]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={claimSubmitting}
                      className="w-full rounded-lg bg-[#143628] px-4 py-2.5 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38] disabled:opacity-60 cursor-pointer"
                    >
                      {claimSubmitting ? 'Submitting Claim...' : 'Submit Ownership Claim'}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Report Incorrect Information Form */}
            {reportOpen && (
              <div className="rounded-2xl border border-[#8C3D2B]/25 bg-white p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-[#15221B]">
                    Report Incorrect or Suspicious Info
                  </h2>
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    aria-label="Close report form"
                    className="text-[#15221B]/60 hover:text-[#15221B] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-1 text-xs text-[#15221B]/70">
                  Help keep Bengaluru PG listings accurate. Reports are reviewed by StayWise BLR
                  moderators.
                </p>

                {!user ? (
                  <button
                    type="button"
                    onClick={() => loginWithGoogle('tenant')}
                    className="mt-4 w-full rounded-lg bg-[#8C3D2B] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                  >
                    Sign in with Google to Submit Report
                  </button>
                ) : reportSubmitted ? (
                  <div className="mt-4 rounded-xl border border-[#143628]/25 bg-[#143628]/5 p-4 text-xs text-[#143628]">
                    Thank you. Your report for <strong>{property.title}</strong> has been logged for
                    moderator review.
                  </div>
                ) : (
                  <form onSubmit={handleReportSubmit} className="mt-4 space-y-3">
                    {reportError && (
                      <div className="rounded-lg border border-[#8C3D2B]/30 bg-[#8C3D2B]/10 px-3 py-2 text-xs text-[#8C3D2B]">
                        {reportError}
                      </div>
                    )}
                    <div>
                      <label htmlFor="report-type" className="block text-xs font-semibold text-[#15221B]/75">
                        Issue Type *
                      </label>
                      <select
                        id="report-type"
                        value={reportIssueType}
                        onChange={(e) => setReportIssueType(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3 py-2 text-xs text-[#15221B]"
                      >
                        {REPORT_ISSUE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="report-details" className="block text-xs font-semibold text-[#15221B]/75">
                        What needs correction? *
                      </label>
                      <textarea
                        id="report-details"
                        rows={3}
                        required
                        maxLength={1000}
                        value={reportDetails}
                        onChange={(e) => setReportDetails(e.target.value)}
                        placeholder="Describe the incorrect detail, closed PG status, or suspicious activity..."
                        className="mt-1 w-full rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3 py-2 text-xs text-[#15221B]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={reportSubmitting}
                      className="w-full rounded-lg bg-[#8C3D2B] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
                    >
                      {reportSubmitting ? 'Submitting Report...' : 'Submit Report'}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Tenant Enquiry Form (only when listing is backed by a real StayWise owner account) */}
            {!isHiddenStatus && !isUnclaimedDirectory && (
              <div className="rounded-2xl border border-[#15221B]/15 bg-white p-6">
                <h2 className="font-display text-xl font-semibold text-[#15221B]">
                  Send Enquiry to Owner
                </h2>
                <p className="mt-1 text-xs text-[#15221B]/65">
                  Send your move-in dates and sharing preference directly to the listing owner.
                </p>

                {!user ? (
                  <div className="mt-4 rounded-xl border border-[#15221B]/10 bg-[#FAF7F0] p-4">
                    <p className="text-xs text-[#15221B]/75">
                      Sign in with Google to submit a tracked enquiry and view status updates from
                      the owner.
                    </p>
                    <button
                      type="button"
                      onClick={() => loginWithGoogle('tenant')}
                      className="mt-3 w-full rounded-lg bg-[#143628] px-4 py-2.5 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38] cursor-pointer"
                    >
                      Sign in with Google to Enquire
                    </button>
                  </div>
                ) : submittedEnquiry ? (
                  <div className="mt-5 rounded-xl border border-[#143628]/25 bg-[#143628]/5 p-5">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#143628]">
                      <ShieldCheck className="h-5 w-5" />
                      Enquiry Sent Successfully
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#15221B]/80">
                      Thank you, {submittedEnquiry.tenantName}. Your enquiry for{' '}
                      <strong>{property.title}</strong> has been saved with status{' '}
                      <strong>{submittedEnquiry.status}</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmittedEnquiry(null)}
                      className="mt-4 text-xs font-semibold text-[#143628] underline underline-offset-4 cursor-pointer"
                    >
                      Send another enquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleEnquirySubmit} className="mt-4 space-y-3.5">
                    {enquiryError && (
                      <div className="rounded-lg border border-[#8C3D2B]/30 bg-[#8C3D2B]/10 px-3 py-2 text-xs text-[#8C3D2B]">
                        {enquiryError}
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="enq-name"
                        className="block text-xs font-semibold text-[#15221B]/75"
                      >
                        Full Name *
                      </label>
                      <input
                        id="enq-name"
                        type="text"
                        required
                        maxLength={100}
                        value={tenantName}
                        onChange={(e) => setTenantName(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3 py-2 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="enq-phone"
                          className="block text-xs font-semibold text-[#15221B]/75"
                        >
                          Phone Number *
                        </label>
                        <input
                          id="enq-phone"
                          type="tel"
                          required
                          maxLength={30}
                          value={tenantPhone}
                          onChange={(e) => setTenantPhone(e.target.value)}
                          placeholder="+91 98XXXXXXXX"
                          className="mt-1 w-full rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3 py-2 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="enq-occ"
                          className="block text-xs font-semibold text-[#15221B]/75"
                        >
                          Room Preference
                        </label>
                        <select
                          id="enq-occ"
                          value={occupancyPreference}
                          onChange={(e) => setOccupancyPreference(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3 py-2 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
                        >
                          {(property.occupancies || ['Single', 'Double']).map((occ) => (
                            <option key={occ} value={occ}>
                              {occ}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="enq-date"
                        className="block text-xs font-semibold text-[#15221B]/75"
                      >
                        Preferred Move-in Date
                      </label>
                      <input
                        id="enq-date"
                        type="date"
                        value={moveInDate}
                        onChange={(e) => setMoveInDate(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3 py-2 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="enq-msg"
                        className="block text-xs font-semibold text-[#15221B]/75"
                      >
                        Message
                      </label>
                      <textarea
                        id="enq-msg"
                        rows={3}
                        maxLength={1000}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Ask about availability, visit timing, or meal details..."
                        className="mt-1 w-full rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3 py-2 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full rounded-lg bg-[#143628] px-5 py-3 text-sm font-semibold text-[#FAF7F0] transition-colors hover:bg-[#1D4B38] disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? 'Sending Enquiry...' : 'Send Enquiry'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </main>
  )
}
