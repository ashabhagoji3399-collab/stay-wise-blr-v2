import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Building2,
  Check,
  Edit3,
  EyeOff,
  ExternalLink,
  Flag,
  Globe,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { ADMIN_EMAIL, LISTING_STATUS_LABELS } from '../data/demoData'
import {
  adminUpdatePropertyListing,
  createPropertySubmission,
  deletePropertyListing,
  fetchAllClaimsForAdmin,
  fetchAllPropertiesForAdmin,
  fetchAllReportsForAdmin,
  moderateOwnershipClaim,
  moderatePropertyListing,
  updateListingReportStatus,
} from '../services/stayService'
import { useAuth } from '../context/AuthContext'
import PropertyImage from '../components/PropertyImage'
import ListingFormModal from '../components/ListingFormModal'
import PublicDirectoryImportPanel from '../components/PublicDirectoryImportPanel'
import {
  formatBedsLabel,
  formatDepositLabel,
  formatRentLabel,
  getCallHref,
  getWhatsAppHref,
} from '../utils/contactLinks'

export default function AdminDashboardPage() {
  const { user, isAdmin, loginWithGoogle } = useAuth()
  const [sectionTab, setSectionTab] = useState('listings')
  const [submissions, setSubmissions] = useState([])
  const [reports, setReports] = useState([])
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusTab, setStatusTab] = useState('all')
  const [showImporter, setShowImporter] = useState(false)
  const [rejectDraftId, setRejectDraftId] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingProperty, setEditingProperty] = useState(null)
  const [reportNoteDrafts, setReportNoteDrafts] = useState({})
  const [claimNoteDrafts, setClaimNoteDrafts] = useState({})
  const [error, setError] = useState('')

  const loadAll = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const [propsData, reportsData, claimsData] = await Promise.all([
        fetchAllPropertiesForAdmin(),
        fetchAllReportsForAdmin(),
        fetchAllClaimsForAdmin(),
      ])
      setSubmissions(propsData)
      setReports(reportsData)
      setClaims(claimsData)

      const rDrafts = {}
      reportsData.forEach((r) => {
        rDrafts[r.id] = r.adminNotes || ''
      })
      setReportNoteDrafts(rDrafts)

      const cDrafts = {}
      claimsData.forEach((c) => {
        cDrafts[c.id] = c.adminNotes || ''
      })
      setClaimNoteDrafts(cDrafts)
    } catch (err) {
      setError(err?.message || 'Unable to fetch moderation data.')
    } finally {
      setLoading(false)
    }
  }, [isAdmin])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const handleModerateStatus = async (propertyId, status, reason = '') => {
    setError('')
    try {
      await moderatePropertyListing(propertyId, {
        status,
        rejectionReason: reason,
        adminEmail: user?.email || ADMIN_EMAIL,
      })
      setSubmissions((prev) =>
        prev.map((item) =>
          item.id === propertyId
            ? {
                ...item,
                status,
                rejectionReason: status === 'rejected' ? reason : '',
              }
            : item
        )
      )
      if (status === 'rejected') {
        setRejectDraftId(null)
        setRejectReason('')
      }
    } catch (err) {
      setError(err?.message || 'Unable to update listing status.')
    }
  }

  const handleDelete = async (propertyId) => {
    setError('')
    try {
      await deletePropertyListing(propertyId)
      setConfirmDeleteId(null)
      setSubmissions((prev) => prev.filter((item) => item.id !== propertyId))
    } catch (err) {
      setError(err?.message || 'Unable to delete listing.')
    }
  }

  const handleSaveListingModal = async (formData, newFiles) => {
    if (editingProperty) {
      await adminUpdatePropertyListing(editingProperty.id, formData, newFiles, user)
    } else {
      await createPropertySubmission(formData, newFiles, user, true)
    }
    setEditingProperty(null)
    await loadAll()
  }

  const handleUpdateReport = async (reportId, status) => {
    setError('')
    try {
      const adminNotes = reportNoteDrafts[reportId] || ''
      await updateListingReportStatus(reportId, { status, adminNotes })
      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status, adminNotes } : r))
      )
    } catch (err) {
      setError(err?.message || 'Unable to update report status.')
    }
  }

  const handleModerateClaim = async (claim, status) => {
    setError('')
    try {
      const adminNotes = claimNoteDrafts[claim.id] || ''
      await moderateOwnershipClaim(claim, {
        status,
        adminNotes,
        adminEmail: user?.email || ADMIN_EMAIL,
      })
      await loadAll()
    } catch (err) {
      setError(err?.message || 'Unable to process ownership claim.')
    }
  }

  if (!user || !isAdmin) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-[#15221B]/10 bg-white p-8 text-center sm:p-10">
          <ShieldCheck className="mx-auto h-10 w-10 text-[#143628]" />
          <h1 className="mt-4 font-display text-3xl font-semibold text-[#15221B]">
            Admin Moderation &amp; Import Dashboard
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#15221B]/75">
            {user
              ? `Signed in as ${user.email}. Only the authorized platform administrator (${ADMIN_EMAIL}) can verify, edit, publish, unpublish, reject listings, or moderate reports and ownership claims.`
              : `Sign in with the authorized administrator account (${ADMIN_EMAIL}) to moderate listings, reports, and ownership claims.`}
          </p>
          {!user && (
            <button
              type="button"
              onClick={() => loginWithGoogle('owner')}
              className="mt-6 rounded-lg bg-[#143628] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] hover:bg-[#1D4B38] cursor-pointer"
            >
              Sign in with Google
            </button>
          )}
        </div>
      </main>
    )
  }

  const pendingList = submissions.filter((s) => s.status === 'pending')
  const publicList = submissions.filter((s) => s.status === 'public')
  const approvedList = submissions.filter((s) => s.status === 'approved')
  const unpublishedList = submissions.filter((s) => s.status === 'unpublished')
  const rejectedList = submissions.filter((s) => s.status === 'rejected')

  const openReportsCount = reports.filter((r) => r.status === 'Open').length
  const pendingClaimsCount = claims.filter((c) => c.status === 'Pending').length

  const displayed =
    statusTab === 'pending'
      ? pendingList
      : statusTab === 'public'
        ? publicList
        : statusTab === 'approved'
          ? approvedList
          : statusTab === 'unpublished'
            ? unpublishedList
            : statusTab === 'rejected'
              ? rejectedList
              : submissions

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-col gap-4 border-b border-[#15221B]/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#143628]">Admin Review · {user.email}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#15221B]">
            Verify, Edit &amp; Moderate Listings
          </h1>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setShowImporter((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#143628] bg-white px-4 py-2.5 text-sm font-medium text-[#143628] hover:bg-[#F3EFE6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="h-4 w-4" />
            {showImporter ? 'Hide Directory Importer' : 'Import Public Listings'}
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingProperty(null)
              setModalOpen(true)
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#143628] px-5 py-2.5 text-sm font-medium text-[#FAF7F0] hover:bg-[#1D4B38] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Verified Listing
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#8C3D2B]/30 bg-[#8C3D2B]/10 px-4 py-3 text-xs text-[#8C3D2B]">
          {error}
        </div>
      )}

      {(showImporter || (!loading && submissions.length === 0)) && (
        <PublicDirectoryImportPanel existingProperties={submissions} onImported={loadAll} />
      )}

      {/* 4-Column Summary */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#15221B]/10 bg-white p-5">
          <p className="text-xs font-medium text-[#15221B]/65">Verified by StayWise</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#143628] tabular-nums">
            {approvedList.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#15221B]/10 bg-white p-5">
          <p className="text-xs font-medium text-[#15221B]/65">Public / Owner Pending</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#15221B] tabular-nums">
            {publicList.length + pendingList.length}
          </p>
        </div>
        <div className="rounded-xl border border-[#15221B]/10 bg-white p-5">
          <p className="text-xs font-medium text-[#15221B]/65">Open Reports</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#8C3D2B] tabular-nums">
            {openReportsCount}
          </p>
        </div>
        <div className="rounded-xl border border-[#15221B]/10 bg-white p-5">
          <p className="text-xs font-medium text-[#15221B]/65">Pending Ownership Claims</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[#15221B] tabular-nums">
            {pendingClaimsCount}
          </p>
        </div>
      </div>

      {/* Top Section Switcher */}
      <div className="inline-flex flex-wrap rounded-lg bg-[#EAE3D5] p-1">
        <button
          type="button"
          onClick={() => setSectionTab('listings')}
          className={`rounded-md px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
            sectionTab === 'listings'
              ? 'bg-white text-[#15221B] shadow-xs'
              : 'text-[#15221B]/70 hover:text-[#15221B]'
          }`}
        >
          PG Listings ({submissions.length})
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('reports')}
          className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
            sectionTab === 'reports'
              ? 'bg-white text-[#15221B] shadow-xs'
              : 'text-[#15221B]/70 hover:text-[#15221B]'
          }`}
        >
          <Flag className="h-3.5 w-3.5 text-[#8C3D2B]" />
          Reports ({reports.length})
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('claims')}
          className={`inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
            sectionTab === 'claims'
              ? 'bg-white text-[#15221B] shadow-xs'
              : 'text-[#15221B]/70 hover:text-[#15221B]'
          }`}
        >
          <Building2 className="h-3.5 w-3.5 text-[#143628]" />
          Ownership Claims ({claims.length})
        </button>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl bg-[#F3EFE6]" />
      ) : sectionTab === 'reports' ? (
        reports.length === 0 ? (
          <div className="rounded-2xl border border-[#15221B]/10 bg-white p-12 text-center">
            <p className="text-sm text-[#15221B]/70">No accuracy or safety reports submitted.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reports.map((report) => (
              <article
                key={report.id}
                className="rounded-2xl border border-[#15221B]/10 bg-white p-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#8C3D2B]">{report.issueType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#15221B]">{report.status}</span>
                      <span aria-hidden="true">·</span>
                      <Link
                        to={`/stay/${report.propertyId}`}
                        className="font-semibold text-[#143628] hover:underline"
                      >
                        {report.propertyTitle}
                      </Link>
                    </div>
                    <p className="mt-2 text-sm text-[#15221B]/85">{report.details}</p>
                    <p className="mt-1.5 text-xs text-[#15221B]/60">
                      Reported by {report.reporterName} ({report.reporterEmail})
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 shrink-0">
                    {report.status !== 'Resolved' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateReport(report.id, 'Resolved')}
                        className="rounded-lg bg-[#143628] px-3.5 py-2 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38] cursor-pointer"
                      >
                        Mark Resolved
                      </button>
                    )}
                    {report.status !== 'Dismissed' && (
                      <button
                        type="button"
                        onClick={() => handleUpdateReport(report.id, 'Dismissed')}
                        className="rounded-lg border border-[#15221B]/20 px-3.5 py-2 text-xs font-medium text-[#15221B] hover:bg-[#F3EFE6] cursor-pointer"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2 border-t border-[#15221B]/10 pt-3 sm:flex-row">
                  <input
                    type="text"
                    value={reportNoteDrafts[report.id] ?? ''}
                    onChange={(e) =>
                      setReportNoteDrafts((prev) => ({ ...prev, [report.id]: e.target.value }))
                    }
                    placeholder="Moderator resolution note..."
                    className="flex-1 rounded-lg border border-[#15221B]/15 bg-[#FAF7F0] px-3 py-2 text-xs text-[#15221B]"
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdateReport(report.id, report.status)}
                    className="rounded-lg border border-[#15221B]/20 bg-white px-3.5 py-2 text-xs font-semibold text-[#15221B] hover:border-[#143628] cursor-pointer"
                  >
                    Save Note
                  </button>
                </div>
              </article>
            ))}
          </div>
        )
      ) : sectionTab === 'claims' ? (
        claims.length === 0 ? (
          <div className="rounded-2xl border border-[#15221B]/10 bg-white p-12 text-center">
            <p className="text-sm text-[#15221B]/70">No PG ownership claims submitted yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {claims.map((claim) => (
              <article
                key={claim.id}
                className="rounded-2xl border border-[#15221B]/10 bg-white p-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          claim.status === 'Approved'
                            ? 'text-[#143628]'
                            : claim.status === 'Rejected'
                              ? 'text-[#8C3D2B]'
                              : 'text-[#15221B]'
                        }`}
                      >
                        Status: {claim.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <Link
                        to={`/stay/${claim.propertyId}`}
                        className="font-semibold text-[#143628] hover:underline"
                      >
                        {claim.propertyTitle}
                      </Link>
                    </div>
                    <h2 className="mt-1.5 font-display text-lg font-semibold text-[#15221B]">
                      {claim.claimantName} ({claim.claimantPhone})
                    </h2>
                    <p className="text-xs text-[#15221B]/65">{claim.claimantEmail}</p>
                    <p className="mt-2 text-sm text-[#15221B]/85">{claim.verificationNote}</p>
                  </div>

                  {claim.status === 'Pending' && (
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleModerateClaim(claim, 'Approved')}
                        className="rounded-lg bg-[#143628] px-3.5 py-2 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38] cursor-pointer"
                      >
                        Approve &amp; Transfer Ownership
                      </button>
                      <button
                        type="button"
                        onClick={() => handleModerateClaim(claim, 'Rejected')}
                        className="rounded-lg border border-[#8C3D2B]/40 px-3.5 py-2 text-xs font-semibold text-[#8C3D2B] hover:bg-[#8C3D2B]/10 cursor-pointer"
                      >
                        Reject Claim
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-col gap-2 border-t border-[#15221B]/10 pt-3 sm:flex-row">
                  <input
                    type="text"
                    value={claimNoteDrafts[claim.id] ?? ''}
                    onChange={(e) =>
                      setClaimNoteDrafts((prev) => ({ ...prev, [claim.id]: e.target.value }))
                    }
                    placeholder="Admin review note for owner..."
                    className="flex-1 rounded-lg border border-[#15221B]/15 bg-[#FAF7F0] px-3 py-2 text-xs text-[#15221B]"
                  />
                </div>
              </article>
            ))}
          </div>
        )
      ) : (
        <>
          {/* Listing Status Tabs */}
          <div className="inline-flex flex-wrap rounded-lg bg-[#EAE3D5] p-1">
            {[
              { key: 'all', label: `All (${submissions.length})` },
              { key: 'public', label: `Public Directory (${publicList.length})` },
              { key: 'pending', label: `Owner Pending (${pendingList.length})` },
              { key: 'approved', label: `Verified (${approvedList.length})` },
              { key: 'unpublished', label: `Unpublished (${unpublishedList.length})` },
              { key: 'rejected', label: `Rejected (${rejectedList.length})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusTab(tab.key)}
                className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  statusTab === tab.key
                    ? 'bg-white text-[#15221B] shadow-xs'
                    : 'text-[#15221B]/70 hover:text-[#15221B]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {displayed.length === 0 ? (
            <div className="rounded-2xl border border-[#15221B]/10 bg-white p-12 text-center">
              <p className="text-sm text-[#15221B]/70">No PG listings in this queue.</p>
            </div>
          ) : (
            <div className="space-y-5">
              {displayed.map((item) => {
                const callHref = getCallHref(item.ownerPhone)
                const waHref = getWhatsAppHref(item.ownerWhatsapp || item.ownerPhone, item.title)

                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-[#15221B]/10 bg-white p-6"
                  >
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex flex-col gap-4 sm:flex-row">
                        <div className="h-28 w-40 shrink-0 overflow-hidden rounded-xl bg-[#EAE3D5]">
                          <PropertyImage
                            src={item.images?.[0]}
                            alt={item.title}
                            emptyLabel="Photos not available"
                            className="h-full w-full object-cover"
                          />
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#15221B]/65">
                            <span>{item.locality}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.genderPreference}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-semibold ${
                                item.status === 'approved' ? 'text-[#143628]' : 'text-[#8C3D2B]'
                              }`}
                            >
                              {LISTING_STATUS_LABELS[item.status] || item.status}
                            </span>
                          </div>

                          <h2 className="mt-1 font-display text-xl font-semibold text-[#15221B]">
                            {item.title}
                          </h2>

                          <p className="mt-1.5 flex items-start gap-1.5 text-xs text-[#15221B]/75">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#143628]" />
                            <span>
                              {item.address}
                              {item.location?.lat ? ' (Map Pin Verified)' : ' (No map coordinates)'}
                            </span>
                          </p>

                          {item.sourceUrl && (
                            <p className="mt-1.5 text-xs">
                              <a
                                href={item.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-[#143628] hover:underline"
                              >
                                <span>Source: {item.sourceName || item.sourceUrl}</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#15221B]/75 tabular-nums">
                            <span>Rent: {formatRentLabel(item.monthlyRent)}</span>
                            <span>Deposit: {formatDepositLabel(item.deposit)}</span>
                            <span>Beds: {formatBedsLabel(item.availableBeds, item.totalBeds)}</span>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#15221B]/70">
                            <span>Contact: {item.ownerName}</span>
                            {item.ownerPhone && <span className="tabular-nums">{item.ownerPhone}</span>}
                            {callHref && (
                              <a href={callHref} className="font-semibold text-[#143628] underline">
                                Call
                              </a>
                            )}
                            {waHref && (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-semibold text-[#143628] underline"
                              >
                                WhatsApp
                              </a>
                            )}
                          </div>

                          {item.rejectionReason && (
                            <p className="mt-2 text-xs text-[#8C3D2B]">
                              Rejection reason: {item.rejectionReason}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Moderation & Edit Actions */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Link
                          to={`/stay/${item.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#15221B]/20 px-3 py-2 text-xs font-medium text-[#15221B] hover:bg-[#F3EFE6]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Inspect
                        </Link>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingProperty(item)
                            setModalOpen(true)
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#15221B]/20 bg-white px-3 py-2 text-xs font-medium text-[#15221B] hover:bg-[#F3EFE6] cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>

                        {item.status !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleModerateStatus(item.id, 'approved')}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#143628] px-3.5 py-2 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38] cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Verify Listing
                          </button>
                        )}

                        {item.status !== 'public' && (
                          <button
                            type="button"
                            onClick={() => handleModerateStatus(item.id, 'public')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#143628]/40 bg-white px-3 py-2 text-xs font-semibold text-[#143628] hover:bg-[#F3EFE6] cursor-pointer"
                          >
                            <Globe className="h-3.5 w-3.5" />
                            Publish Public
                          </button>
                        )}

                        {item.status !== 'unpublished' && (
                          <button
                            type="button"
                            onClick={() => handleModerateStatus(item.id, 'unpublished')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#15221B]/20 bg-white px-3 py-2 text-xs font-medium text-[#15221B] hover:bg-[#F3EFE6] cursor-pointer"
                          >
                            <EyeOff className="h-3.5 w-3.5" />
                            Unpublish
                          </button>
                        )}

                        {item.status !== 'rejected' && (
                          <button
                            type="button"
                            onClick={() => {
                              setRejectDraftId(item.id)
                              setRejectReason(item.rejectionReason || '')
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#8C3D2B]/40 bg-white px-3 py-2 text-xs font-semibold text-[#8C3D2B] hover:bg-[#8C3D2B]/10 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        )}

                        {confirmDeleteId === item.id ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              className="rounded-lg bg-[#8C3D2B] px-3 py-2 text-xs font-semibold text-white cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-[#15221B]/20 px-2.5 py-2 text-xs text-[#15221B] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Delete ${item.title}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#15221B]/15 px-3 py-2 text-xs text-[#15221B]/75 hover:text-[#8C3D2B] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {rejectDraftId === item.id && (
                      <div className="mt-4 flex flex-col gap-2 border-t border-[#15221B]/10 pt-4 sm:flex-row sm:items-center">
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Reason for rejection (visible to submitting owner)..."
                          className="flex-1 rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3 py-2 text-xs text-[#15221B]"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleModerateStatus(
                                item.id,
                                'rejected',
                                rejectReason.trim() || 'Incomplete or unverified details.'
                              )
                            }
                            className="rounded-lg bg-[#8C3D2B] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                          >
                            Confirm Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectDraftId(null)}
                            className="rounded-lg border border-[#15221B]/20 px-3 py-2 text-xs text-[#15221B] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </>
      )}

      {modalOpen && (
        <ListingFormModal
          initialProperty={editingProperty}
          isAdmin={true}
          onClose={() => {
            setModalOpen(false)
            setEditingProperty(null)
          }}
          onSave={handleSaveListingModal}
        />
      )}
    </main>
  )
}
