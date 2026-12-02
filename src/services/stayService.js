import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  setDoc,
  query,
  where,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { db, storage, OperationType, handleFirestoreError } from '../lib/firebase'
import { PHOTO_CATEGORIES, PUBLISHED_STATUSES, REPORT_ISSUE_TYPES } from '../data/demoData'
import { PUBLIC_DIRECTORY_LISTINGS } from '../data/publicDirectoryListings'

const GUEST_SAVED_KEY = 'staywise_blr_guest_saved_v2'

function cleanStr(val, maxLen) {
  return String(val ?? '')
    .trim()
    .slice(0, maxLen)
}

function normalizeAmenities(input = {}) {
  return {
    meals: Boolean(input.meals),
    wifi: Boolean(input.wifi),
    laundry: Boolean(input.laundry),
    ac: Boolean(input.ac),
    attachedBathroom: Boolean(input.attachedBathroom),
    powerBackup: Boolean(input.powerBackup),
    housekeeping: Boolean(input.housekeeping),
    cctv: Boolean(input.cctv),
    parking: Boolean(input.parking),
  }
}

function normalizeImageLabels(labels, maxCount = 8) {
  if (!Array.isArray(labels) || maxCount <= 0) return []
  return labels
    .slice(0, maxCount)
    .map((label) => {
      const cleaned = cleanStr(label, 40)
      if (!cleaned) return ''
      return PHOTO_CATEGORIES.includes(cleaned) ? cleaned : cleaned
    })
}

function normalizeLocation(loc) {
  if (
    loc &&
    typeof loc.lat === 'number' &&
    typeof loc.lng === 'number' &&
    Number.isFinite(loc.lat) &&
    Number.isFinite(loc.lng)
  ) {
    return { lat: loc.lat, lng: loc.lng }
  }
  return null
}

function mapDoc(d) {
  const data = d.data()
  return {
    id: d.id,
    sourceUrl: '',
    sourceName: '',
    imageLabels: [],
    ...data,
    createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt || null,
    updatedAt: data.updatedAt?.toDate?.()?.toISOString() || data.updatedAt || null,
    reviewedAt: data.reviewedAt?.toDate?.()?.toISOString() || data.reviewedAt || null,
  }
}

function sortPublishedProperties(items) {
  return [...items].sort((a, b) => {
    const rankA = a.status === 'approved' ? 0 : 1
    const rankB = b.status === 'approved' ? 0 : 1
    if (rankA !== rankB) return rankA - rankB
    const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0
    const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0
    return tB - tA
  })
}

function sortByNewest(items) {
  return [...items].sort((a, b) => {
    const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0
    const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0
    return tB - tA
  })
}

async function uploadPropertyImages(files, userId) {
  if (!files || files.length === 0) return []
  const uploads = await Promise.all(
    files.map(async (file, index) => {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const storageRef = ref(
        storage,
        `properties/${userId}/${Date.now()}_${index}_${safeName}`
      )
      await uploadBytes(storageRef, file, { contentType: file.type || 'image/jpeg' })
      return getDownloadURL(storageRef)
    })
  )
  return uploads
}

function mergeWithoutDuplicates(firestoreItems, directoryItems) {
  const seenIds = new Set(firestoreItems.map((item) => item.id))
  const seenKeys = new Set(
    firestoreItems.flatMap((item) => {
      const keys = []
      if (item.sourceUrl) keys.push(`url:${item.sourceUrl.trim().toLowerCase()}`)
      if (item.title && item.locality) {
        keys.push(`name:${item.title.trim().toLowerCase()}::${item.locality.trim().toLowerCase()}`)
      }
      return keys
    })
  )

  const additional = directoryItems.filter((item) => {
    if (seenIds.has(item.id)) return false
    const urlKey = item.sourceUrl ? `url:${item.sourceUrl.trim().toLowerCase()}` : null
    const nameKey = `name:${item.title.trim().toLowerCase()}::${item.locality.trim().toLowerCase()}`
    if ((urlKey && seenKeys.has(urlKey)) || seenKeys.has(nameKey)) return false
    return true
  })

  return sortPublishedProperties([...firestoreItems, ...additional])
}

// Queries all published listings (verified, unverified public listings, and pending submissions).
// Only 'rejected' and 'unpublished' listings are excluded.
export async function fetchPublishedProperties() {
  const path = 'properties'
  try {
    const q = query(collection(db, path), where('status', 'in', PUBLISHED_STATUSES))
    const snap = await getDocs(q)
    return sortPublishedProperties(snap.docs.map(mapDoc))
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function fetchApprovedProperties() {
  return fetchPublishedProperties()
}

// Fetches published Firestore listings and reports whether Firestore has 0 published listings.
// When Firestore is empty (or has only a few individual owner submissions before full import),
// deduplicated genuine public directory records remain discoverable.
export async function fetchDirectoryCatalogWithStatus() {
  const firestoreItems = await fetchPublishedProperties()
  if (firestoreItems.length === 0) {
    return {
      properties: PUBLIC_DIRECTORY_LISTINGS,
      isFirestoreEmpty: true,
      firestoreCount: 0,
    }
  }

  // If the full directory hasn't been imported yet, keep remaining verified directory listings
  // visible alongside owner submissions so searches across all 15 localities remain populated.
  const combined =
    firestoreItems.length < 20
      ? mergeWithoutDuplicates(firestoreItems, PUBLIC_DIRECTORY_LISTINGS)
      : firestoreItems

  return {
    properties: combined,
    isFirestoreEmpty: false,
    firestoreCount: firestoreItems.length,
  }
}

export async function fetchOwnerProperties(ownerId) {
  if (!ownerId) return []
  const path = 'properties'
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId))
    const snap = await getDocs(q)
    return sortByNewest(snap.docs.map(mapDoc))
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function fetchAllPropertiesForAdmin() {
  const path = 'properties'
  try {
    const snap = await getDocs(collection(db, path))
    return sortByNewest(snap.docs.map(mapDoc))
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function fetchPropertyById(id) {
  if (!id) return null
  const path = `properties/${id}`
  try {
    const snap = await getDoc(doc(db, 'properties', id))
    if (snap.exists()) {
      return mapDoc(snap)
    }
  } catch (error) {
    if (!id.startsWith('public-')) {
      handleFirestoreError(error, OperationType.GET, path)
    }
  }
  if (id.startsWith('public-')) {
    return PUBLIC_DIRECTORY_LISTINGS.find((item) => item.id === id) || null
  }
  return null
}

export async function fetchPropertiesByIds(ids = []) {
  if (!Array.isArray(ids) || ids.length === 0) return []
  const results = await Promise.all(
    ids.map(async (id) => {
      try {
        return await fetchPropertyById(id)
      } catch {
        return null
      }
    })
  )
  return results.filter(Boolean)
}

function parseListingNumbers(propertyInput) {
  const parsedRent =
    propertyInput.monthlyRent === '' ||
    propertyInput.monthlyRent === null ||
    propertyInput.monthlyRent === undefined
      ? 0
      : Math.max(0, Math.min(500000, Number(propertyInput.monthlyRent) || 0))

  const parsedDeposit =
    propertyInput.deposit === '' ||
    propertyInput.deposit === null ||
    propertyInput.deposit === undefined
      ? -1
      : Math.max(-1, Math.min(1000000, Number(propertyInput.deposit)))

  const parsedAvailBeds =
    propertyInput.availableBeds === '' ||
    propertyInput.availableBeds === null ||
    propertyInput.availableBeds === undefined
      ? -1
      : Math.max(-1, Math.min(1000, Number(propertyInput.availableBeds)))

  const parsedTotalBeds =
    propertyInput.totalBeds === '' ||
    propertyInput.totalBeds === null ||
    propertyInput.totalBeds === undefined
      ? -1
      : Math.max(-1, Math.min(1000, Number(propertyInput.totalBeds)))

  return {
    monthlyRent: parsedRent,
    deposit: Number.isFinite(parsedDeposit) ? parsedDeposit : -1,
    availableBeds: Number.isFinite(parsedAvailBeds) ? parsedAvailBeds : -1,
    totalBeds: Number.isFinite(parsedTotalBeds) ? parsedTotalBeds : -1,
  }
}

export async function createPropertySubmission(
  propertyInput,
  newImageFiles = [],
  user,
  isAdmin = false
) {
  if (!user?.uid) throw new Error('You must be signed in to submit a PG listing.')

  let uploadedUrls = []
  if (newImageFiles.length > 0) {
    try {
      uploadedUrls = await uploadPropertyImages(newImageFiles, user.uid)
    } catch (err) {
      throw new Error(
        `Photo upload failed (${err?.message || 'Storage error'}). You can also paste direct image URLs or submit without photos.`
      )
    }
  }

  const manualUrls = Array.isArray(propertyInput.images)
    ? propertyInput.images.map((u) => cleanStr(u, 2048)).filter(Boolean)
    : []
  const finalImages = [...manualUrls, ...uploadedUrls].slice(0, 8)

  const existingLabels = Array.isArray(propertyInput.imageLabels) ? propertyInput.imageLabels : []
  const newFileLabels = Array.isArray(propertyInput.newFileLabels)
    ? propertyInput.newFileLabels
    : []
  const combinedLabels = [
    ...existingLabels.slice(0, manualUrls.length),
    ...newFileLabels.slice(0, uploadedUrls.length),
  ]
  const finalLabels = normalizeImageLabels(combinedLabels, finalImages.length)

  const nums = parseListingNumbers(propertyInput)

  let resolvedStatus = 'pending'
  if (isAdmin && propertyInput.autoApprove) {
    resolvedStatus = 'approved'
  } else if (propertyInput.status === 'public') {
    resolvedStatus = 'public'
  } else if (
    isAdmin &&
    ['approved', 'public', 'pending', 'rejected', 'unpublished'].includes(propertyInput.status)
  ) {
    resolvedStatus = propertyInput.status
  }

  const payload = {
    ownerId: cleanStr(propertyInput.ownerId || user.uid, 128),
    ownerName: cleanStr(propertyInput.ownerName || user.name || 'Owner', 100),
    ownerPhone: cleanStr(propertyInput.ownerPhone, 30),
    ownerWhatsapp: cleanStr(propertyInput.ownerWhatsapp || propertyInput.ownerPhone, 30),
    title: cleanStr(propertyInput.title, 140),
    locality: cleanStr(propertyInput.locality, 80),
    address: cleanStr(propertyInput.address, 300),
    landmark: cleanStr(propertyInput.landmark, 160),
    placeId: cleanStr(propertyInput.placeId, 200),
    location: normalizeLocation(propertyInput.location),
    monthlyRent: nums.monthlyRent,
    deposit: nums.deposit,
    noticePeriod: cleanStr(propertyInput.noticePeriod, 60),
    genderPreference: ['Boys', 'Girls', 'Co-living'].includes(propertyInput.genderPreference)
      ? propertyInput.genderPreference
      : 'Co-living',
    occupancies:
      Array.isArray(propertyInput.occupancies) && propertyInput.occupancies.length > 0
        ? propertyInput.occupancies
            .filter((o) => ['Single', 'Double', 'Triple', '4-Sharing'].includes(o))
            .slice(0, 6)
        : ['Single'],
    amenities: normalizeAmenities(propertyInput.amenities),
    availableBeds: nums.availableBeds,
    totalBeds: nums.totalBeds,
    images: finalImages,
    imageLabels: finalLabels,
    description: cleanStr(propertyInput.description, 2000),
    sourceUrl: cleanStr(propertyInput.sourceUrl, 2048),
    sourceName: cleanStr(propertyInput.sourceName, 120),
    status: resolvedStatus,
    rejectionReason: '',
    reviewedBy: resolvedStatus === 'approved' ? cleanStr(user.email, 160) : '',
    reviewedAt: resolvedStatus === 'approved' ? serverTimestamp() : null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }

  const path = 'properties'
  try {
    const docRef = await addDoc(collection(db, path), payload)
    return { id: docRef.id, ...payload }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path)
  }
}

export async function updatePropertyListing(propertyId, propertyInput, newImageFiles = [], user) {
  if (!user?.uid) throw new Error('You must be signed in to update this listing.')

  let uploadedUrls = []
  if (newImageFiles.length > 0) {
    try {
      uploadedUrls = await uploadPropertyImages(newImageFiles, user.uid)
    } catch (err) {
      throw new Error(`Photo upload failed (${err?.message || 'Storage error'}).`)
    }
  }

  const manualUrls = Array.isArray(propertyInput.images)
    ? propertyInput.images.map((u) => cleanStr(u, 2048)).filter(Boolean)
    : []
  const finalImages = [...manualUrls, ...uploadedUrls].slice(0, 8)
  const existingLabels = Array.isArray(propertyInput.imageLabels) ? propertyInput.imageLabels : []
  const newFileLabels = Array.isArray(propertyInput.newFileLabels)
    ? propertyInput.newFileLabels
    : []
  const finalLabels = normalizeImageLabels(
    [...existingLabels.slice(0, manualUrls.length), ...newFileLabels.slice(0, uploadedUrls.length)],
    finalImages.length
  )

  const nums = parseListingNumbers(propertyInput)

  const updates = {
    ownerName: cleanStr(propertyInput.ownerName || user.name || 'Owner', 100),
    ownerPhone: cleanStr(propertyInput.ownerPhone, 30),
    ownerWhatsapp: cleanStr(propertyInput.ownerWhatsapp || propertyInput.ownerPhone, 30),
    title: cleanStr(propertyInput.title, 140),
    locality: cleanStr(propertyInput.locality, 80),
    address: cleanStr(propertyInput.address, 300),
    landmark: cleanStr(propertyInput.landmark, 160),
    placeId: cleanStr(propertyInput.placeId, 200),
    location: normalizeLocation(propertyInput.location),
    monthlyRent: nums.monthlyRent,
    deposit: nums.deposit,
    noticePeriod: cleanStr(propertyInput.noticePeriod, 60),
    genderPreference: ['Boys', 'Girls', 'Co-living'].includes(propertyInput.genderPreference)
      ? propertyInput.genderPreference
      : 'Co-living',
    occupancies:
      Array.isArray(propertyInput.occupancies) && propertyInput.occupancies.length > 0
        ? propertyInput.occupancies
            .filter((o) => ['Single', 'Double', 'Triple', '4-Sharing'].includes(o))
            .slice(0, 6)
        : ['Single'],
    amenities: normalizeAmenities(propertyInput.amenities),
    availableBeds: nums.availableBeds,
    totalBeds: nums.totalBeds,
    images: finalImages,
    imageLabels: finalLabels,
    description: cleanStr(propertyInput.description, 2000),
    sourceUrl: cleanStr(propertyInput.sourceUrl, 2048),
    sourceName: cleanStr(propertyInput.sourceName, 120),
    status: 'pending',
    rejectionReason: '',
    reviewedBy: '',
    reviewedAt: null,
    updatedAt: serverTimestamp(),
  }

  const path = `properties/${propertyId}`
  try {
    await updateDoc(doc(db, 'properties', propertyId), updates)
    return { id: propertyId, ...updates }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path)
  }
}

export async function adminUpdatePropertyListing(
  propertyId,
  propertyInput,
  newImageFiles = [],
  user
) {
  if (!user?.uid) throw new Error('Administrator sign-in required.')

  let uploadedUrls = []
  if (newImageFiles.length > 0) {
    try {
      uploadedUrls = await uploadPropertyImages(newImageFiles, user.uid)
    } catch (err) {
      throw new Error(`Photo upload failed (${err?.message || 'Storage error'}).`)
    }
  }

  const manualUrls = Array.isArray(propertyInput.images)
    ? propertyInput.images.map((u) => cleanStr(u, 2048)).filter(Boolean)
    : []
  const finalImages = [...manualUrls, ...uploadedUrls].slice(0, 8)
  const existingLabels = Array.isArray(propertyInput.imageLabels) ? propertyInput.imageLabels : []
  const newFileLabels = Array.isArray(propertyInput.newFileLabels)
    ? propertyInput.newFileLabels
    : []
  const finalLabels = normalizeImageLabels(
    [...existingLabels.slice(0, manualUrls.length), ...newFileLabels.slice(0, uploadedUrls.length)],
    finalImages.length
  )

  const nums = parseListingNumbers(propertyInput)
  const validStatuses = ['approved', 'public', 'pending', 'rejected', 'unpublished']
  const nextStatus = validStatuses.includes(propertyInput.status)
    ? propertyInput.status
    : 'public'

  const updates = {
    ownerName: cleanStr(propertyInput.ownerName || 'Owner', 100),
    ownerPhone: cleanStr(propertyInput.ownerPhone, 30),
    ownerWhatsapp: cleanStr(propertyInput.ownerWhatsapp || propertyInput.ownerPhone, 30),
    title: cleanStr(propertyInput.title, 140),
    locality: cleanStr(propertyInput.locality, 80),
    address: cleanStr(propertyInput.address, 300),
    landmark: cleanStr(propertyInput.landmark, 160),
    placeId: cleanStr(propertyInput.placeId, 200),
    location: normalizeLocation(propertyInput.location),
    monthlyRent: nums.monthlyRent,
    deposit: nums.deposit,
    noticePeriod: cleanStr(propertyInput.noticePeriod, 60),
    genderPreference: ['Boys', 'Girls', 'Co-living'].includes(propertyInput.genderPreference)
      ? propertyInput.genderPreference
      : 'Co-living',
    occupancies:
      Array.isArray(propertyInput.occupancies) && propertyInput.occupancies.length > 0
        ? propertyInput.occupancies
            .filter((o) => ['Single', 'Double', 'Triple', '4-Sharing'].includes(o))
            .slice(0, 6)
        : ['Single'],
    amenities: normalizeAmenities(propertyInput.amenities),
    availableBeds: nums.availableBeds,
    totalBeds: nums.totalBeds,
    images: finalImages,
    imageLabels: finalLabels,
    description: cleanStr(propertyInput.description, 2000),
    sourceUrl: cleanStr(propertyInput.sourceUrl, 2048),
    sourceName: cleanStr(propertyInput.sourceName, 120),
    status: nextStatus,
    rejectionReason:
      nextStatus === 'rejected' ? cleanStr(propertyInput.rejectionReason, 500) : '',
    reviewedBy: cleanStr(user.email, 160),
    reviewedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }

  const path = `properties/${propertyId}`
  try {
    await updateDoc(doc(db, 'properties', propertyId), updates)
    return { id: propertyId, ...updates }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path)
  }
}

export async function updateApprovedBedAvailability(propertyId, availableBeds) {
  const path = `properties/${propertyId}`
  try {
    await updateDoc(doc(db, 'properties', propertyId), {
      availableBeds: Math.max(-1, Math.min(1000, Number(availableBeds))),
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path)
  }
}

export async function moderatePropertyListing(
  propertyId,
  { status, rejectionReason = '', adminEmail }
) {
  const path = `properties/${propertyId}`
  try {
    await updateDoc(doc(db, 'properties', propertyId), {
      status,
      rejectionReason: status === 'rejected' ? cleanStr(rejectionReason, 500) : '',
      reviewedBy: cleanStr(adminEmail, 160),
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path)
  }
}

export async function deletePropertyListing(propertyId) {
  const path = `properties/${propertyId}`
  try {
    await deleteDoc(doc(db, 'properties', propertyId))
    return true
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path)
  }
}

// Imports genuine public directory PG records into Cloud Firestore with status 'public'
// preserving only verified scraped/sourced fields without inventing missing details.
export async function importPublicDirectoryListings(
  records,
  user,
  existingProperties = [],
  placesLib = null
) {
  if (!user?.uid) {
    throw new Error('Sign in with Google to import public directory listings into Firebase.')
  }

  const existingKeys = new Set(
    existingProperties.flatMap((item) => {
      const keys = []
      if (item.sourceUrl) keys.push(`url:${item.sourceUrl.trim().toLowerCase()}`)
      if (item.title && item.locality) {
        keys.push(`name:${item.title.trim().toLowerCase()}::${item.locality.trim().toLowerCase()}`)
      }
      return keys
    })
  )

  let importedCount = 0
  let skippedCount = 0
  const importedItems = []

  for (const record of records) {
    const urlKey = record.sourceUrl ? `url:${record.sourceUrl.trim().toLowerCase()}` : null
    const nameKey = `name:${record.title.trim().toLowerCase()}::${record.locality.trim().toLowerCase()}`

    if ((urlKey && existingKeys.has(urlKey)) || existingKeys.has(nameKey)) {
      skippedCount += 1
      continue
    }

    let resolvedLocation = normalizeLocation(record.location)
    let resolvedPlaceId = cleanStr(record.placeId, 200)

    if (!resolvedLocation && placesLib?.Place && record.address) {
      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: `${record.title}, ${record.address}`,
          fields: ['location', 'id'],
          maxResultCount: 1,
        })
        const match = places?.[0]
        if (match?.location) {
          resolvedLocation = {
            lat: match.location.lat(),
            lng: match.location.lng(),
          }
          resolvedPlaceId = cleanStr(match.id || resolvedPlaceId, 200)
        }
      } catch {
        // Non-fatal: keep location null if Places quota/network prevents resolution
      }
    }

    const created = await createPropertySubmission(
      {
        ownerName: record.ownerName || 'Public Directory Record',
        ownerPhone: record.ownerPhone || '',
        ownerWhatsapp: record.ownerWhatsapp || record.ownerPhone || '',
        title: record.title,
        locality: record.locality,
        address: record.address,
        landmark: record.landmark || '',
        placeId: resolvedPlaceId,
        location: resolvedLocation,
        monthlyRent: Number(record.monthlyRent) > 0 ? Number(record.monthlyRent) : 0,
        deposit: Number(record.deposit) >= 0 ? Number(record.deposit) : -1,
        noticePeriod: record.noticePeriod || '',
        genderPreference: record.genderPreference || 'Co-living',
        occupancies: record.occupancies?.length ? record.occupancies : ['Single'],
        amenities: normalizeAmenities(record.amenities || {}),
        availableBeds: Number(record.availableBeds) >= 0 ? Number(record.availableBeds) : -1,
        totalBeds: Number(record.totalBeds) >= 0 ? Number(record.totalBeds) : -1,
        images: Array.isArray(record.images) ? record.images : [],
        imageLabels: Array.isArray(record.imageLabels) ? record.imageLabels : [],
        description: record.description || '',
        sourceUrl: record.sourceUrl || '',
        sourceName: record.sourceName || 'Public Directory',
        status: 'public',
      },
      [],
      user,
      false
    )

    if (urlKey) existingKeys.add(urlKey)
    existingKeys.add(nameKey)
    importedCount += 1
    importedItems.push(created)
  }

  return { importedCount, skippedCount, importedItems }
}

export async function getSavedPropertyIds(user) {
  if (user?.uid) {
    const path = `users/${user.uid}`
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid))
      if (userDoc.exists()) {
        return userDoc.data().savedIds || []
      }
      return []
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path)
    }
  }

  try {
    const raw = localStorage.getItem(GUEST_SAVED_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export async function toggleSavedProperty(user, propertyId, currentSavedIds = []) {
  const exists = currentSavedIds.includes(propertyId)
  const nextIds = exists
    ? currentSavedIds.filter((id) => id !== propertyId)
    : [...currentSavedIds, propertyId]

  if (user?.uid) {
    const path = `users/${user.uid}`
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        savedIds: exists ? arrayRemove(propertyId) : arrayUnion(propertyId),
        updatedAt: serverTimestamp(),
      })
      return nextIds
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path)
    }
  }

  try {
    localStorage.setItem(GUEST_SAVED_KEY, JSON.stringify(nextIds))
  } catch {
    // Ignore storage errors
  }
  return nextIds
}

export async function createEnquiry(enquiryInput, user) {
  if (!user?.uid) {
    throw new Error('Please sign in to send a tracked enquiry, or use Call / WhatsApp directly.')
  }

  const payload = {
    propertyId: cleanStr(enquiryInput.propertyId, 128),
    propertyTitle: cleanStr(enquiryInput.propertyTitle, 140),
    ownerId: cleanStr(enquiryInput.ownerId, 128),
    tenantId: user.uid,
    tenantName: cleanStr(enquiryInput.tenantName, 100),
    tenantPhone: cleanStr(enquiryInput.tenantPhone, 30),
    tenantEmail: cleanStr(enquiryInput.tenantEmail || user.email, 160),
    occupancyPreference: cleanStr(enquiryInput.occupancyPreference || 'Single', 40),
    moveInDate: cleanStr(enquiryInput.moveInDate, 30),
    message: cleanStr(enquiryInput.message, 1000),
    status: 'New',
    internalNotes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }

  const path = 'enquiries'
  try {
    const docRef = await addDoc(collection(db, path), payload)
    return { id: docRef.id, ...payload, createdAt: new Date().toISOString() }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path)
  }
}

export async function fetchOwnerEnquiries(ownerId) {
  if (!ownerId) return []
  const path = 'enquiries'
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId))
    const snap = await getDocs(q)
    return sortByNewest(snap.docs.map(mapDoc))
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function fetchTenantEnquiries(tenantId) {
  if (!tenantId) return []
  const path = 'enquiries'
  try {
    const q = query(collection(db, path), where('tenantId', '==', tenantId))
    const snap = await getDocs(q)
    return sortByNewest(snap.docs.map(mapDoc))
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function updateEnquiry(enquiryId, updates) {
  const path = `enquiries/${enquiryId}`
  try {
    const payload = { updatedAt: serverTimestamp() }
    if (updates.status !== undefined) payload.status = cleanStr(updates.status, 30)
    if (updates.internalNotes !== undefined) {
      payload.internalNotes = cleanStr(updates.internalNotes, 500)
    }
    await updateDoc(doc(db, 'enquiries', enquiryId), payload)
    return true
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path)
  }
}

// Listing Reports (Report Incorrect Information / Suspicious Listing)
export async function createListingReport(reportInput, user) {
  if (!user?.uid) {
    throw new Error('Please sign in with Google to submit a listing accuracy report.')
  }

  const issueType = REPORT_ISSUE_TYPES.includes(reportInput.issueType)
    ? reportInput.issueType
    : 'Other'

  const payload = {
    propertyId: cleanStr(reportInput.propertyId, 128),
    propertyTitle: cleanStr(reportInput.propertyTitle, 140),
    reporterId: user.uid,
    reporterName: cleanStr(reportInput.reporterName || user.name || 'StayWise User', 100),
    reporterEmail: cleanStr(user.email || '', 160),
    issueType,
    details: cleanStr(reportInput.details, 1000),
    status: 'Open',
    adminNotes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }

  const path = 'reports'
  try {
    const docRef = await addDoc(collection(db, path), payload)
    return { id: docRef.id, ...payload, createdAt: new Date().toISOString() }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path)
  }
}

export async function fetchAllReportsForAdmin() {
  const path = 'reports'
  try {
    const snap = await getDocs(collection(db, path))
    return sortByNewest(snap.docs.map(mapDoc))
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function updateListingReportStatus(reportId, { status, adminNotes = '' }) {
  const path = `reports/${reportId}`
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status: ['Open', 'Resolved', 'Dismissed'].includes(status) ? status : 'Open',
      adminNotes: cleanStr(adminNotes, 500),
      updatedAt: serverTimestamp(),
    })
    return true
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path)
  }
}

// Ownership Claims (Claim This PG)
export async function createOwnershipClaim(claimInput, user) {
  if (!user?.uid) {
    throw new Error('Please sign in with Google to request ownership control of this PG.')
  }

  const payload = {
    propertyId: cleanStr(claimInput.propertyId, 128),
    propertyTitle: cleanStr(claimInput.propertyTitle, 140),
    claimantUid: user.uid,
    claimantName: cleanStr(claimInput.claimantName || user.name || 'Property Owner', 100),
    claimantEmail: cleanStr(user.email || '', 160),
    claimantPhone: cleanStr(claimInput.claimantPhone, 30),
    verificationNote: cleanStr(claimInput.verificationNote, 1000),
    status: 'Pending',
    adminNotes: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }

  const path = 'claims'
  try {
    const docRef = await addDoc(collection(db, path), payload)
    return { id: docRef.id, ...payload, createdAt: new Date().toISOString() }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path)
  }
}

export async function fetchUserClaims(uid) {
  if (!uid) return []
  const path = 'claims'
  try {
    const q = query(collection(db, path), where('claimantUid', '==', uid))
    const snap = await getDocs(q)
    return sortByNewest(snap.docs.map(mapDoc))
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function fetchAllClaimsForAdmin() {
  const path = 'claims'
  try {
    const snap = await getDocs(collection(db, path))
    return sortByNewest(snap.docs.map(mapDoc))
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path)
  }
}

export async function moderateOwnershipClaim(
  claim,
  { status, adminNotes = '', adminEmail = '' }
) {
  if (!claim?.id) throw new Error('Invalid claim record.')
  const nextStatus = ['Pending', 'Approved', 'Rejected'].includes(status) ? status : 'Pending'

  const path = `claims/${claim.id}`
  try {
    await updateDoc(doc(db, 'claims', claim.id), {
      status: nextStatus,
      adminNotes: cleanStr(adminNotes, 500),
      updatedAt: serverTimestamp(),
    })

    if (nextStatus === 'Approved' && claim.propertyId) {
      const propRef = doc(db, 'properties', claim.propertyId)
      const propSnap = await getDoc(propRef)
      if (propSnap.exists()) {
        await updateDoc(propRef, {
          ownerId: cleanStr(claim.claimantUid, 128),
          ownerName: cleanStr(claim.claimantName, 100),
          ownerPhone: cleanStr(claim.claimantPhone, 30),
          ownerWhatsapp: cleanStr(claim.claimantPhone, 30),
          reviewedBy: cleanStr(adminEmail, 160),
          reviewedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      } else if (claim.propertyId.startsWith('public-')) {
        const template = PUBLIC_DIRECTORY_LISTINGS.find((p) => p.id === claim.propertyId)
        if (template) {
          await setDoc(propRef, {
            ownerId: cleanStr(claim.claimantUid, 128),
            ownerName: cleanStr(claim.claimantName, 100),
            ownerPhone: cleanStr(claim.claimantPhone, 30),
            ownerWhatsapp: cleanStr(claim.claimantPhone, 30),
            title: cleanStr(template.title, 140),
            locality: cleanStr(template.locality, 80),
            address: cleanStr(template.address, 300),
            landmark: cleanStr(template.landmark, 160),
            placeId: cleanStr(template.placeId, 200),
            location: normalizeLocation(template.location),
            monthlyRent: Number(template.monthlyRent) || 0,
            deposit: Number(template.deposit) >= 0 ? Number(template.deposit) : -1,
            noticePeriod: cleanStr(template.noticePeriod, 60),
            genderPreference: template.genderPreference || 'Co-living',
            occupancies: template.occupancies?.length ? template.occupancies : ['Single'],
            amenities: normalizeAmenities(template.amenities),
            availableBeds: -1,
            totalBeds: -1,
            images: Array.isArray(template.images) ? template.images.slice(0, 8) : [],
            imageLabels: Array.isArray(template.imageLabels) ? template.imageLabels.slice(0, 8) : [],
            description: cleanStr(template.description, 2000),
            sourceUrl: cleanStr(template.sourceUrl, 2048),
            sourceName: cleanStr(template.sourceName, 120),
            status: 'approved',
            rejectionReason: '',
            reviewedBy: cleanStr(adminEmail, 160),
            reviewedAt: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        }
      }
    }

    return true
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path)
  }
}

export async function saveUserProfileFields(uid, fields) {
  const path = `users/${uid}`
  try {
    const payload = {
      updatedAt: serverTimestamp(),
    }
    if (fields.name !== undefined) payload.name = cleanStr(fields.name, 100)
    if (fields.phone !== undefined) payload.phone = cleanStr(fields.phone, 30)
    if (fields.role !== undefined) {
      payload.role = fields.role === 'owner' ? 'owner' : 'tenant'
    }
    await updateDoc(doc(db, 'users', uid), payload)
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path)
  }
}

export async function ensureUserProfileDoc(fbUser, preferredRole = 'tenant', extra = {}) {
  const path = `users/${fbUser.uid}`
  try {
    const userRef = doc(db, 'users', fbUser.uid)
    const snap = await getDoc(userRef)
    if (snap.exists()) {
      return { uid: fbUser.uid, ...snap.data() }
    }
    const profile = {
      uid: fbUser.uid,
      name: cleanStr(extra.name || fbUser.displayName || 'StayWise User', 100),
      email: cleanStr(fbUser.email || '', 160),
      phone: cleanStr(extra.phone || '', 30),
      role: preferredRole === 'owner' ? 'owner' : 'tenant',
      savedIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
    await setDoc(userRef, profile)
    return profile
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path)
  }
}
