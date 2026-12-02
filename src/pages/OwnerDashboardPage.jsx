import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, Edit3, ExternalLink, Minus, Plus, Trash2 } from 'lucide-react'
import { ENQUIRY_STATUSES, LISTING_STATUS_LABELS } from '../data/demoData'
import {
  createPropertySubmission,
  deletePropertyListing,
  fetchOwnerEnquiries,
  fetchOwnerProperties,
  fetchUserClaims,
  updateApprovedBedAvailability,
  updateEnquiry,
  updatePropertyListing,
} from '../services/stayService'
import { useAuth } from '../context/AuthContext'
import PropertyImage from '../components/PropertyImage'
import ListingFormModal from '../components/ListingFormModal'
import PublicDirectoryImportPanel from '../components/PublicDirectoryImportPanel'
import { formatBedsLabel, formatRentLabel } from '../utils/contactLinks'

export default function OwnerDashboardPage() {
  const { user, isAdmin, loginWithGoogle, updateAccountProfile } = useAuth()
  const [activeTab, setActiveTab] = useState('listings')
  const [listings, setListings] = useState([])
  const [enquiries, setEnquiries] = useState([])
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(true)

  const [ownerPhoneInput, setOwnerPhoneInput] = useState(user?.phone || '')
  const [upgradingRole, setUpgradingRole] = useState(false)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingProperty, setEditingProperty] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [statusFilter, setStatusFilter] = useState('All')
  const [noteDrafts, setNoteDrafts] = useState({})
  const [savedNoteId, setSavedNoteId] = useState(null)
  const [actionError, setActionError] = useState('')

  const isOwner = user?.role === 'owner' || isAdmin

  useEffect(() => {
    if (user?.phone) setOwnerPhoneInput(user.phone)
  }, [user])

  const loadDashboardData = useCallback(async () => {
    if (!user?.uid || !isOwner) {
      setLoading(false)
      return
    }
    setLoading(true)
    setActionError('')
    try {
      const [myProps, ownerEnquiries, myClaims] = await Promise.all([
        fetchOwnerProperties(user.uid),
        fetchOwnerEnquiries(user.uid),
        fetchUserClaims(user.uid),
      ])
      setListings(myProps)
      setEnquiries(ownerEnquiries)
      setClaims(myClaims)
      const drafts = {}
      ownerEnquiries.forEach((enq) => {
        drafts[enq.id] = enq.internalNotes || ''
      })
      setNoteDrafts(drafts)
    } catch (err) {
      setActionError(err?.message || 'Unable to load owner submissions.')
    } finally {
      setLoading(false)
    }
  }, [user, isOwner])

  useEffect(() => {
    loadDashboardData()
  }, [loadDashboardData])

  const handleBecomeOwner = async (e) => {
    e.preventDefault()
    setUpgradingRole(true)
    setActionError('')
    try {
      await updateAccountProfile({
        role: 'owner',
        phone: ownerPhoneInput.trim(),
      })
    } catch (err) {
      setActionError(err?.message || 'Unable to register as owner.')
    } finally {
      setUpgradingRole(false)
    }
  }

  const handleCreateOrUpdate = async (formData, newFiles) => {
    if (editingProperty) {
      await updatePropertyListing(editingProperty.id, formData, newFiles, user)
    } else {
      await createPropertySubmission(formData, newFiles, user, isAdmin)
    }
    setEditingProperty(null)
    await loadDashboardData()
  }

  const handleAdjustBeds = async (property, delta) => {
    if (property.status !== 'approved') return
    setActionError('')
    const current = Number(property.availableBeds) < 0 ? 0 : Number(property.availableBeds)
    const maxCap = Number(property.totalBeds) > 0 ? Number(property.totalBeds) : 1000
    const nextBeds = Math.max(0, Math.min(maxCap, current + delta))
    try {
      await updateApprovedBedAvailability(property.id, nextBeds)
      setListings((prev) =>
        prev.map((item) => (item.id === property.id ? { ...item, availableBeds: nextBeds } : item))
      )
    } catch (err) {
      setActionError(err?.message || 'Unable to update bed count.')
    }
  }

  const handleDeleteListing = async (propertyId) => {
    setActionError('')
    try {
      await deletePropertyListing(propertyId)
      setConfirmDeleteId(null)
      setListings((prev) => prev.filter((item) => item.id !== propertyId))
    } catch (err) {
      setActionError(err?.message || 'Unable to delete listing.')
    }
  }

  const handleEnquiryStatusChange = async (enquiryId, status) => {
    setActionError('')
    try {
      await updateEnquiry(enquiryId, { status })
      setEnquiries((prev) =>
        prev.map((item) => (item.id === enquiryId ? { ...item, status } : item))
      )
    } catch (err) {
      setActionError(err?.message || 'Unable to update enquiry status.')
    }
  }

  const handleSaveNote = async (enquiryId) => {
    setActionError('')
    const internalNotes = noteDrafts[enquiryId] || ''
    try {
      await updateEnquiry(enquiryId, { internalNotes })
      setEnquiries((prev) =>
        prev.map((item) => (item.id === enquiryId ? { ...item, internalNotes } : item))
      )
      setSavedNoteId(enquiryId)
      setTimeout(() => setSavedNoteId((curr) => (curr === enquiryId ? null : curr)), 2000)
    } catch (err) {
      setActionError(err?.message || 'Unable to save note.')
    }
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-[#15221B]/10 bg-white p-8 text-center sm:p-12">
          <Building2 className="mx-auto h-10 w-10 text-[#143628]" />
          <h1 className="mt-4 font-display text-3xl font-semibold text-[#15221B]">
            PG Owner Registration &amp; Submission
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#15221B]/75">
            Sign in with Google as a PG owner to submit your property listing, pin its address on
            Google Maps, and manage resident enquiries.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => loginWithGoogle('owner')}
              className="rounded-lg bg-[#143628] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] hover:bg-[#1D4B38] cursor-pointer"
            >
              Continue with Google as Owner
            </button>
            <Link
              to="/auth"
              className="rounded-lg border border-[#15221B]/20 px-5 py-2.5 text-sm font-medium text-[#15221B]"
            >
              Other Sign-In Options
            </Link>
          </div>
        </div>
      </main>
    )
  }

  if (!isOwner) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-[#15221B]/10 bg-white p-8">
          <Building2 className="h-9 w-9 text-[#143628]" />
          <h1 className="mt-3 font-display text-2xl font-semibold text-[#15221B]">
            Complete PG Owner Registration
          </h1>
          <p className="mt-2 text-sm text-[#15221B]/75">
            You are signed in as <strong>{user.name}</strong> ({user.email}). Register as a PG owner
            to submit listings for admin verification.
          </p>
          <form onSubmit={handleBecomeOwner} className="mt-5 space-y-4">
            <div>
              <label htmlFor="owner-phone" className="block text-xs font-semibold text-[#15221B]/80">
                Owner Phone / WhatsApp Number (Optional)
              </label>
              <input
                id="owner-phone"
                type="tel"
                maxLength={30}
                value={ownerPhoneInput}
                onChange={(e) => setOwnerPhoneInput(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#15221B]"
              />
            </div>
            <button
              type="submit"
              disabled={upgradingRole}
              className="w-full rounded-lg bg-[#143628] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] hover:bg-[#1D4B38] cursor-pointer"
            >
              {upgradingRole ? 'Registering...' : 'Activate PG Owner Studio'}
            </button>
          </form>
        </div>
      </main>
    )
  }

  const approvedCount = listings.filter((l) => l.status === 'approved').length
  const pendingCount = listings.filter((l) => l.status === 'pending').length
  const openEnquiriesCount = enquiries.filter((e) => e.status !== 'Closed').length
  const filteredEnquiries =
    statusFilter === 'All'
      ? enquiries
      : enquiries.filter((enq) => enq.status === statusFilter)

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-[#15221B]/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#143628]">Owner Studio · {user.name}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#15221B]">
            PG Submissions &amp; Enquiries
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingProperty(null)
            setModalOpen(true)
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-[#143628] px-5 py-2.5 text-sm font-medium text-[#FAF7F0] hover:bg-[#1D4B38] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Submit New PG Listing
        </button>
      </div>

      {actionError && (
        <div className="mt-5 rounded-xl border border-[#8C3D2B]/30 bg-[#8C3D2B]/10 px-4 py-3 text-xs text-[#8C3D2B]">
          {actionError}
        </div>
      )}

      {/* 4-Column Summary Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#15221B]/10 bg-white p-5">
          <p className="text-xs font-medium text-[#15221B]/65">Total Submissions</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#15221B] tabular-nums">
            {listings.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#15221B]/10 bg-white p-5">
          <p className="text-xs font-medium text-[#15221B]/65">Verified &amp; Live</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#143628] tabular-nums">
            {approvedCount}
          </p>
        </div>
        <div className="rounded-xl border border-[#15221B]/10 bg-white p-5">
          <p className="text-xs font-medium text-[#15221B]/65">Pending Review</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#15221B] tabular-nums">
            {pendingCount}
          </p>
        </div>
        <div className="rounded-xl border border-[#15221B]/10 bg-white p-5">
          <p className="text-xs font-medium text-[#15221B]/65">Active Enquiries</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#15221B] tabular-nums">
            {openEnquiriesCount}
          </p>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="mt-8 inline-flex flex-wrap rounded-lg bg-[#EAE3D5] p-1">
        <button
          type="button"
          onClick={() => setActiveTab('listings')}
          className={`rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
            activeTab === 'listings'
              ? 'bg-white text-[#15221B] shadow-xs'
              : 'text-[#15221B]/70 hover:text-[#15221B]'
          }`}
        >
          My Submissions ({listings.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('enquiries')}
          className={`rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
            activeTab === 'enquiries'
              ? 'bg-white text-[#15221B] shadow-xs'
              : 'text-[#15221B]/70 hover:text-[#15221B]'
          }`}
        >
          Tenant Enquiries ({enquiries.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('claims')}
          className={`rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
            activeTab === 'claims'
              ? 'bg-white text-[#15221B] shadow-xs'
              : 'text-[#15221B]/70 hover:text-[#15221B]'
          }`}
        >
          Ownership Claims ({claims.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('import')}
          className={`rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
            activeTab === 'import'
              ? 'bg-white text-[#15221B] shadow-xs'
              : 'text-[#15221B]/70 hover:text-[#15221B]'
          }`}
        >
          Import Public Listings
        </button>
      </div>

      {loading ? (
        <div className="mt-6 h-64 animate-pulse rounded-xl bg-[#F3EFE6]" />
      ) : activeTab === 'import' ? (
        <div className="mt-6">
          <PublicDirectoryImportPanel existingProperties={listings} onImported={loadDashboardData} />
        </div>
      ) : activeTab === 'claims' ? (
        <section className="mt-6 space-y-4">
          {claims.length === 0 ? (
            <div className="rounded-2xl border border-[#15221B]/10 bg-white p-12 text-center">
              <h2 className="font-display text-2xl font-semibold text-[#15221B]">
                No ownership claims submitted yet
              </h2>
              <p className="mt-2 text-sm text-[#15221B]/70">
                Found your PG listed from a public directory? Open its listing page and click
                “Claim This PG” to request direct ownership control.
              </p>
              <Link
                to="/explore"
                className="mt-5 inline-block rounded-lg bg-[#143628] px-5 py-2.5 text-sm font-medium text-[#FAF7F0]"
              >
                Browse Public Listings
              </Link>
            </div>
          ) : (
            claims.map((claim) => (
              <div
                key={claim.id}
                className="rounded-xl border border-[#15221B]/10 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Link
                      to={`/stay/${claim.propertyId}`}
                      className="font-display text-lg font-semibold text-[#143628] hover:underline"
                    >
                      {claim.propertyTitle}
                    </Link>
                    <p className="mt-1 text-xs text-[#15221B]/70">
                      Phone: {claim.claimantPhone}
                    </p>
                  </div>
                  <span
                    className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                      claim.status === 'Approved'
                        ? 'border-[#143628]/25 bg-[#143628]/10 text-[#143628]'
                        : claim.status === 'Rejected'
                          ? 'border-[#8C3D2B]/30 bg-[#8C3D2B]/10 text-[#8C3D2B]'
                          : 'border-[#15221B]/15 bg-[#F3EFE6] text-[#15221B]'
                    }`}
                  >
                    {claim.status}
                  </span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#15221B]/80">
                  {claim.verificationNote}
                </p>
                {claim.adminNotes && (
                  <p className="mt-2 text-xs font-medium text-[#143628]">
                    Admin note: {claim.adminNotes}
                  </p>
                )}
              </div>
            ))
          )}
        </section>
      ) : activeTab === 'listings' ? (
        <section className="mt-6 space-y-4">
          {listings.length === 0 ? (
            <div className="rounded-2xl border border-[#15221B]/10 bg-white p-12 text-center">
              <h2 className="font-display text-2xl font-semibold text-[#15221B]">
                No PG listings submitted yet
              </h2>
              <p className="mt-2 text-sm text-[#15221B]/70">
                Submit your Bengaluru PG details for admin review and verification.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditingProperty(null)
                  setModalOpen(true)
                }}
                className="mt-5 rounded-lg bg-[#143628] px-5 py-2.5 text-sm font-medium text-[#FAF7F0] cursor-pointer"
              >
                Submit New PG Listing
              </button>
            </div>
          ) : (
            listings.map((property) => (
              <div
                key={property.id}
                className="flex flex-col gap-5 rounded-xl border border-[#15221B]/10 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-4">
                  <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-[#EAE3D5]">
                    <PropertyImage
                      src={property.images?.[0]}
                      alt={property.title}
                      emptyLabel="Photos not available"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#15221B]/60">
                      <span>{property.locality}</span>
                      <span aria-hidden="true">·</span>
                      <span>{property.genderPreference}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums font-semibold text-[#15221B]">
                        {formatRentLabel(property.monthlyRent)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          property.status === 'approved' ? 'text-[#143628]' : 'text-[#8C3D2B]'
                        }`}
                      >
                        {LISTING_STATUS_LABELS[property.status] || property.status}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-lg font-semibold text-[#15221B]">
                      {property.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#15221B]/65">
                      {property.address || 'Address not provided'}
                    </p>
                    {property.status === 'rejected' && property.rejectionReason && (
                      <p className="mt-1.5 text-xs text-[#8C3D2B]">
                        Admin note: {property.rejectionReason}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                  {property.status === 'approved' ? (
                    <div className="flex items-center gap-2 rounded-lg border border-[#15221B]/15 bg-[#FAF7F0] px-3 py-1.5">
                      <span className="text-xs font-medium text-[#15221B]/70">Beds:</span>
                      <button
                        type="button"
                        onClick={() => handleAdjustBeds(property, -1)}
                        aria-label="Decrease available beds"
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#15221B]/15 bg-white text-[#15221B] hover:bg-[#F3EFE6] cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[3rem] text-center text-xs font-semibold tabular-nums text-[#15221B]">
                        {formatBedsLabel(property.availableBeds, property.totalBeds)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAdjustBeds(property, 1)}
                        aria-label="Increase available beds"
                        className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#15221B]/15 bg-white text-[#15221B] hover:bg-[#F3EFE6] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : null}

                  <Link
                    to={`/stay/${property.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#15221B]/15 px-3 py-2 text-xs font-medium text-[#15221B] hover:bg-[#F3EFE6]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Preview
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingProperty(property)
                      setModalOpen(true)
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#15221B]/15 px-3 py-2 text-xs font-medium text-[#15221B] hover:bg-[#F3EFE6] cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>

                  {confirmDeleteId === property.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDeleteListing(property.id)}
                        className="rounded-lg bg-[#8C3D2B] px-3 py-2 text-xs font-semibold text-white cursor-pointer"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-[#15221B]/20 px-2.5 py-2 text-xs font-medium text-[#15221B] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(property.id)}
                      aria-label={`Delete ${property.title}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#8C3D2B]/25 px-3 py-2 text-xs font-medium text-[#8C3D2B] hover:bg-[#8C3D2B]/10 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </section>
      ) : (
        <section className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {['All', ...ENQUIRY_STATUSES].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === status
                    ? 'bg-[#143628] text-[#FAF7F0]'
                    : 'border border-[#15221B]/15 bg-white text-[#15221B] hover:bg-[#F3EFE6]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {filteredEnquiries.length === 0 ? (
            <div className="rounded-2xl border border-[#15221B]/10 bg-white p-10 text-center">
              <p className="text-sm text-[#15221B]/70">No enquiries in this category yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredEnquiries.map((enq) => (
                <div
                  key={enq.id}
                  className="rounded-xl border border-[#15221B]/10 bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#15221B]/60">
                        <span className="font-semibold text-[#143628]">{enq.propertyTitle}</span>
                        <span aria-hidden="true">·</span>
                        <span>{enq.occupancyPreference} Occupancy</span>
                        {enq.moveInDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">Move-in {enq.moveInDate}</span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1.5 font-display text-lg font-semibold text-[#15221B]">
                        {enq.tenantName}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#15221B]/75 tabular-nums">
                        {enq.tenantPhone}
                        {enq.tenantEmail ? ` · ${enq.tenantEmail}` : ''}
                      </p>
                      {enq.message && (
                        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#15221B]/85">
                          “{enq.message}”
                        </p>
                      )}
                    </div>

                    <div className="shrink-0">
                      <label className="block text-[11px] font-semibold text-[#15221B]/60">
                        Enquiry Status
                      </label>
                      <select
                        value={enq.status}
                        disabled={enq.status === 'Closed' && !isAdmin}
                        onChange={(e) => handleEnquiryStatusChange(enq.id, e.target.value)}
                        className="mt-1 rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3 py-2 text-xs font-semibold text-[#15221B] focus:border-[#143628] focus:outline-none disabled:opacity-60"
                      >
                        {ENQUIRY_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-2 border-t border-[#15221B]/10 pt-4 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={noteDrafts[enq.id] ?? ''}
                      disabled={enq.status === 'Closed' && !isAdmin}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [enq.id]: e.target.value }))
                      }
                      placeholder="Add private internal note..."
                      className="flex-1 rounded-lg border border-[#15221B]/15 bg-[#FAF7F0] px-3 py-2 text-xs text-[#15221B] focus:border-[#143628] focus:outline-none disabled:opacity-60"
                    />
                    <button
                      type="button"
                      disabled={enq.status === 'Closed' && !isAdmin}
                      onClick={() => handleSaveNote(enq.id)}
                      className="rounded-lg border border-[#15221B]/20 bg-white px-4 py-2 text-xs font-semibold text-[#15221B] hover:border-[#143628] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      {savedNoteId === enq.id ? 'Saved Note' : 'Save Note'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {modalOpen && (
        <ListingFormModal
          initialProperty={editingProperty}
          isAdmin={isAdmin}
          onClose={() => {
            setModalOpen(false)
            setEditingProperty(null)
          }}
          onSave={handleCreateOrUpdate}
        />
      )}
    </main>
  )
}
