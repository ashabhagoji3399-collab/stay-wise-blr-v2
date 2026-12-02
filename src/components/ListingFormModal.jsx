import { useState } from 'react'
import { X, Upload, Plus } from 'lucide-react'
import {
  BENGALURU_LOCALITIES,
  GENDER_OPTIONS,
  OCCUPANCY_OPTIONS,
  AMENITY_DEFINITIONS,
  PHOTO_CATEGORIES,
} from '../data/demoData'
import AddressAutocompleteInput from './AddressAutocompleteInput'

const EMPTY_AMENITIES = {
  meals: false,
  wifi: false,
  laundry: false,
  ac: false,
  attachedBathroom: false,
  powerBackup: false,
  housekeeping: false,
  cctv: false,
  parking: false,
}

export default function ListingFormModal({ initialProperty, onClose, onSave, isAdmin = false }) {
  const isEditing = Boolean(initialProperty)

  const [title, setTitle] = useState(initialProperty?.title || '')
  const [locality, setLocality] = useState(initialProperty?.locality || BENGALURU_LOCALITIES[0])
  const [address, setAddress] = useState(initialProperty?.address || '')
  const [placeId, setPlaceId] = useState(initialProperty?.placeId || '')
  const [location, setLocation] = useState(initialProperty?.location || null)
  const [landmark, setLandmark] = useState(initialProperty?.landmark || '')
  const [monthlyRent, setMonthlyRent] = useState(
    initialProperty?.monthlyRent > 0 ? String(initialProperty.monthlyRent) : ''
  )
  const [deposit, setDeposit] = useState(
    initialProperty?.deposit >= 0 ? String(initialProperty.deposit) : ''
  )
  const [noticePeriod, setNoticePeriod] = useState(initialProperty?.noticePeriod || '')
  const [genderPreference, setGenderPreference] = useState(
    initialProperty?.genderPreference || 'Co-living'
  )
  const [occupancies, setOccupancies] = useState(initialProperty?.occupancies || ['Single'])
  const [amenities, setAmenities] = useState({
    ...EMPTY_AMENITIES,
    ...(initialProperty?.amenities || {}),
  })
  const [totalBeds, setTotalBeds] = useState(
    initialProperty?.totalBeds >= 0 ? String(initialProperty.totalBeds) : ''
  )
  const [availableBeds, setAvailableBeds] = useState(
    initialProperty?.availableBeds >= 0 ? String(initialProperty.availableBeds) : ''
  )
  const [description, setDescription] = useState(initialProperty?.description || '')
  const [sourceUrl, setSourceUrl] = useState(initialProperty?.sourceUrl || '')
  const [sourceName, setSourceName] = useState(initialProperty?.sourceName || '')
  const [ownerName, setOwnerName] = useState(initialProperty?.ownerName || '')
  const [ownerPhone, setOwnerPhone] = useState(initialProperty?.ownerPhone || '')
  const [ownerWhatsapp, setOwnerWhatsapp] = useState(initialProperty?.ownerWhatsapp || '')
  const [existingImages, setExistingImages] = useState(initialProperty?.images || [])
  const [imageLabels, setImageLabels] = useState(initialProperty?.imageLabels || [])
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [imageUrlCategory, setImageUrlCategory] = useState(PHOTO_CATEGORIES[0])
  const [newFiles, setNewFiles] = useState([])
  const [newFileLabels, setNewFileLabels] = useState([])
  const [adminStatus, setAdminStatus] = useState(initialProperty?.status || 'approved')
  const [autoApprove, setAutoApprove] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const toggleOccupancy = (occ) => {
    setOccupancies((prev) =>
      prev.includes(occ) ? prev.filter((item) => item !== occ) : [...prev, occ]
    )
  }

  const toggleAmenity = (key) => {
    setAmenities((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'))
    const remainingSlots = Math.max(0, 8 - existingImages.length - newFiles.length)
    const picked = files.slice(0, remainingSlots)
    setNewFiles((prev) => [...prev, ...picked])
    setNewFileLabels((prev) => [...prev, ...picked.map(() => 'Bedroom')])
  }

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim()
    if (!trimmed) return
    if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://')) {
      setError('Photo URL must begin with https:// or http://')
      return
    }
    if (!existingImages.includes(trimmed) && existingImages.length + newFiles.length < 8) {
      setExistingImages((prev) => [...prev, trimmed])
      setImageLabels((prev) => [...prev, imageUrlCategory])
    }
    setImageUrlInput('')
    setError('')
  }

  const updateExistingLabel = (idx, label) => {
    setImageLabels((prev) => {
      const next = [...prev]
      next[idx] = label
      return next
    })
  }

  const updateNewFileLabel = (idx, label) => {
    setNewFileLabels((prev) => {
      const next = [...prev]
      next[idx] = label
      return next
    })
  }

  const removeExistingImage = (idx) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== idx))
    setImageLabels((prev) => prev.filter((_, i) => i !== idx))
  }

  const removeNewFile = (idx) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== idx))
    setNewFileLabels((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!title.trim() || title.trim().length < 2) {
      setError('Please enter the official PG or hostel name.')
      return
    }
    if (!address.trim() || address.trim().length < 5) {
      setError('Please enter the genuine full Bengaluru street address.')
      return
    }
    if (occupancies.length === 0) {
      setError('Select at least one room occupancy option.')
      return
    }
    if (
      totalBeds !== '' &&
      availableBeds !== '' &&
      Number(availableBeds) > Number(totalBeds)
    ) {
      setError('Available beds cannot exceed total beds.')
      return
    }

    setSubmitting(true)
    try {
      await onSave(
        {
          title,
          locality,
          address,
          placeId,
          location,
          landmark,
          monthlyRent: monthlyRent === '' ? 0 : Number(monthlyRent),
          deposit: deposit === '' ? -1 : Number(deposit),
          noticePeriod,
          genderPreference,
          occupancies,
          amenities,
          totalBeds: totalBeds === '' ? -1 : Number(totalBeds),
          availableBeds: availableBeds === '' ? -1 : Number(availableBeds),
          description,
          sourceUrl,
          sourceName,
          ownerName,
          ownerPhone,
          ownerWhatsapp: ownerWhatsapp || ownerPhone,
          images: existingImages,
          imageLabels: existingImages.map((_, idx) => imageLabels[idx] || ''),
          newFileLabels,
          status: isAdmin && isEditing ? adminStatus : undefined,
          autoApprove: isAdmin && !isEditing && autoApprove,
        },
        newFiles
      )
      onClose()
    } catch (err) {
      setError(err?.message || 'Unable to save PG submission.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#15221B]/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="listing-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#15221B]/15 bg-[#FAF7F0] p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#15221B]/10 pb-4">
          <div>
            <h2 id="listing-modal-title" className="font-display text-2xl font-semibold text-[#15221B]">
              {isEditing
                ? isAdmin
                  ? 'Admin Edit PG Listing'
                  : 'Edit PG Submission'
                : 'Submit PG / Hostel Listing'}
            </h2>
            <p className="mt-1 text-xs text-[#15221B]/65">
              Provide accurate, verifiable property details. Leave optional fields blank if
              unavailable — missing fields display as “Not provided”.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#15221B]/15 bg-white text-[#15221B] hover:bg-[#F3EFE6] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {error && (
            <div className="rounded-lg border border-[#8C3D2B]/30 bg-[#8C3D2B]/10 px-4 py-3 text-sm text-[#8C3D2B]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#15221B]/80">
                PG / Hostel Name *
              </label>
              <input
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Official property name"
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3.5 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#15221B]/80">Locality *</label>
              <select
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3.5 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
              >
                {BENGALURU_LOCALITIES.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#15221B]/80">
                Accommodation Category *
              </label>
              <select
                value={genderPreference}
                onChange={(e) => setGenderPreference(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3.5 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
              >
                {GENDER_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#15221B]/80 mb-1.5">
                Full Bengaluru Address &amp; Map Location *
              </label>
              <AddressAutocompleteInput
                address={address}
                location={location}
                onAddressChange={(val) => setAddress(val)}
                onSelectPlace={(place) => {
                  setAddress(place.address)
                  setPlaceId(place.placeId)
                  setLocation(place.location)
                }}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#15221B]/80">
                Nearby Landmark / Metro Station
              </label>
              <input
                type="text"
                maxLength={160}
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="Leave blank if not specified"
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3.5 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#15221B]/80">Owner Name</label>
              <input
                type="text"
                maxLength={100}
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Your name"
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#15221B]/80">
                Call Phone Number
              </label>
              <input
                type="tel"
                maxLength={30}
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
                placeholder="e.g. +91 98XXXXXXXX"
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#15221B]/80">
                WhatsApp Number
              </label>
              <input
                type="tel"
                maxLength={30}
                value={ownerWhatsapp}
                onChange={(e) => setOwnerWhatsapp(e.target.value)}
                placeholder="Same as phone if blank"
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-[#15221B]/80">
                Monthly Rent (INR)
              </label>
              <input
                type="number"
                min={0}
                max={500000}
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(e.target.value)}
                placeholder="Optional"
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3 py-2.5 text-sm tabular-nums text-[#15221B] focus:border-[#143628] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#15221B]/80">
                Deposit (INR)
              </label>
              <input
                type="number"
                min={0}
                max={1000000}
                value={deposit}
                onChange={(e) => setDeposit(e.target.value)}
                placeholder="Optional"
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3 py-2.5 text-sm tabular-nums text-[#15221B] focus:border-[#143628] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#15221B]/80">
                Available Beds
              </label>
              <input
                type="number"
                min={0}
                max={1000}
                value={availableBeds}
                onChange={(e) => setAvailableBeds(e.target.value)}
                placeholder="Optional"
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3 py-2.5 text-sm tabular-nums text-[#15221B] focus:border-[#143628] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#15221B]/80">Total Beds</label>
              <input
                type="number"
                min={0}
                max={1000}
                value={totalBeds}
                onChange={(e) => setTotalBeds(e.target.value)}
                placeholder="Optional"
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3 py-2.5 text-sm tabular-nums text-[#15221B] focus:border-[#143628] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#15221B]/80">Notice Period</label>
              <input
                type="text"
                maxLength={60}
                value={noticePeriod}
                onChange={(e) => setNoticePeriod(e.target.value)}
                placeholder="e.g. 30 days (leave blank if unknown)"
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3.5 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#15221B]/80">
                Occupancy Types *
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {OCCUPANCY_OPTIONS.map((occ) => {
                  const active = occupancies.includes(occ)
                  return (
                    <button
                      key={occ}
                      type="button"
                      onClick={() => toggleOccupancy(occ)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-[#143628] bg-[#143628] text-[#FAF7F0]'
                          : 'border-[#15221B]/20 bg-white text-[#15221B]'
                      }`}
                    >
                      {occ}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#15221B]/80">
              Verified Facilities Provided
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {AMENITY_DEFINITIONS.map((item) => (
                <label
                  key={item.key}
                  className="flex items-center gap-2 rounded-lg border border-[#15221B]/15 bg-white px-3 py-2 text-xs text-[#15221B] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(amenities[item.key])}
                    onChange={() => toggleAmenity(item.key)}
                    className="h-4 w-4 accent-[#143628]"
                  />
                  <span className="truncate">{item.label.split(' /')[0]}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#15221B]/80">
              Property Description
            </label>
            <textarea
              rows={3}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Share accurate details about room setup, house rules, and food timings..."
              className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3.5 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#15221B]/80">
                Original Source URL (Optional)
              </label>
              <input
                type="url"
                maxLength={2048}
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://..."
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3.5 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#15221B]/80">
                Source Name (Optional)
              </label>
              <input
                type="text"
                maxLength={120}
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder="e.g. Official Website, Google Maps"
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3.5 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
              />
            </div>
          </div>

          {/* Genuine Photos Upload or URL with room category labels */}
          <div className="space-y-3">
            <span className="block text-xs font-semibold text-[#15221B]/80">
              Genuine Property Photos &amp; Room Labels (Max 8, Optional)
            </span>

            <div className="flex flex-wrap items-start gap-3">
              {existingImages.map((img, idx) => (
                <div
                  key={`${img}-${idx}`}
                  className="w-24 space-y-1"
                >
                  <div className="relative h-16 w-24 overflow-hidden rounded-lg border border-[#15221B]/15 bg-white">
                    <img
                      src={img}
                      alt={`Property ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeExistingImage(idx)}
                      aria-label="Remove photo"
                      className="absolute right-1 top-1 rounded-full bg-[#15221B]/80 p-0.5 text-white cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                  <select
                    value={imageLabels[idx] || ''}
                    onChange={(e) => updateExistingLabel(idx, e.target.value)}
                    aria-label={`Category for photo ${idx + 1}`}
                    className="w-full rounded border border-[#15221B]/15 bg-white px-1 py-0.5 text-[10px] text-[#15221B]"
                  >
                    <option value="">Label (opt.)</option>
                    {PHOTO_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              ))}

              {newFiles.map((file, idx) => (
                <div key={`${file.name}-${idx}`} className="w-24 space-y-1">
                  <div className="relative flex h-16 w-24 items-center justify-center rounded-lg border border-[#143628]/30 bg-white px-1 text-center text-[11px] text-[#15221B]">
                    <span className="line-clamp-2">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => removeNewFile(idx)}
                      aria-label="Remove uploaded file"
                      className="absolute right-1 top-1 rounded-full bg-[#15221B]/80 p-0.5 text-white cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                  <select
                    value={newFileLabels[idx] || 'Bedroom'}
                    onChange={(e) => updateNewFileLabel(idx, e.target.value)}
                    aria-label={`Category for uploaded photo ${idx + 1}`}
                    className="w-full rounded border border-[#15221B]/15 bg-white px-1 py-0.5 text-[10px] text-[#15221B]"
                  >
                    {PHOTO_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              ))}

              {existingImages.length + newFiles.length < 8 && (
                <label className="inline-flex h-16 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#15221B]/30 bg-white px-4 text-xs font-medium text-[#15221B] hover:border-[#143628]">
                  <Upload className="h-4 w-4 text-[#143628]" />
                  <span>Upload Real Photos</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={imageUrlCategory}
                onChange={(e) => setImageUrlCategory(e.target.value)}
                aria-label="Room category for URL"
                className="rounded-lg border border-[#15221B]/20 bg-white px-2.5 py-2 text-xs text-[#15221B] focus:border-[#143628] focus:outline-none"
              >
                {PHOTO_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Or paste genuine photo URL (https://...)"
                className="min-w-[200px] flex-1 rounded-lg border border-[#15221B]/20 bg-white px-3 py-2 text-xs text-[#15221B] focus:border-[#143628] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="inline-flex items-center gap-1 rounded-lg border border-[#15221B]/20 bg-white px-3 py-2 text-xs font-medium text-[#15221B] hover:border-[#143628] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add URL
              </button>
            </div>
          </div>

          {isAdmin && isEditing && (
            <div>
              <label className="block text-xs font-semibold text-[#15221B]/80">
                Verification / Publication Status
              </label>
              <select
                value={adminStatus}
                onChange={(e) => setAdminStatus(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#15221B]/20 bg-white px-3.5 py-2.5 text-sm text-[#15221B] focus:border-[#143628] focus:outline-none"
              >
                <option value="approved">Verified by Stay Wise BLR (approved)</option>
                <option value="public">Public listing – details need confirmation (public)</option>
                <option value="pending">Pending review (pending)</option>
                <option value="unpublished">Unpublished / Hidden (unpublished)</option>
                <option value="rejected">Rejected / Hidden (rejected)</option>
              </select>
            </div>
          )}

          {isAdmin && !isEditing && (
            <label className="flex items-center gap-2 rounded-lg border border-[#143628]/25 bg-white px-3.5 py-2.5 text-xs font-medium text-[#15221B] cursor-pointer">
              <input
                type="checkbox"
                checked={autoApprove}
                onChange={(e) => setAutoApprove(e.target.checked)}
                className="h-4 w-4 accent-[#143628]"
              />
              <span>Publish immediately as Admin-Verified Listing</span>
            </label>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-[#15221B]/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#15221B]/20 bg-white px-4 py-2.5 text-sm font-medium text-[#15221B] hover:bg-[#F3EFE6] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#143628] px-5 py-2.5 text-sm font-medium text-[#FAF7F0] hover:bg-[#1D4B38] disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? 'Saving...'
                : isEditing
                  ? isAdmin
                    ? 'Save Listing Changes'
                    : 'Save & Re-submit for Review'
                  : 'Submit for Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
