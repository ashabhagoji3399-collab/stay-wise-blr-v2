export function sanitizeDigits(raw) {
  return String(raw || '').replace(/[^\d]/g, '')
}

export function hasGenuineContact(phone) {
  return sanitizeDigits(phone).length >= 7
}

export function getCallHref(phone) {
  const raw = String(phone || '').trim()
  const digits = sanitizeDigits(raw)
  if (digits.length < 7) return null
  if (raw.startsWith('+')) return `tel:+${digits}`
  if (digits.length === 10) return `tel:+91${digits}`
  return `tel:+${digits}`
}

export function getWhatsAppHref(phone, propertyTitle = '') {
  const digits = sanitizeDigits(phone)
  if (digits.length < 7) return null
  const normalized = digits.length === 10 ? `91${digits}` : digits
  const msg = propertyTitle
    ? `Hi, I found your PG listing "${propertyTitle}" on StayWise BLR and would like to know more about availability.`
    : 'Hi, I found your PG listing on StayWise BLR and would like to know more about availability.'
  return `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`
}

export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0)
}

export function formatRentLabel(monthlyRent) {
  const num = Number(monthlyRent)
  if (!Number.isFinite(num) || num <= 0) return 'Contact owner to confirm'
  return `${formatINR(num)} / month`
}

export function formatDepositLabel(deposit) {
  if (deposit === null || deposit === undefined || Number(deposit) < 0) {
    return 'Not provided'
  }
  const num = Number(deposit)
  if (num === 0) return 'No deposit'
  return formatINR(num)
}

export function formatBedsLabel(availableBeds, totalBeds) {
  if (availableBeds === null || availableBeds === undefined || Number(availableBeds) < 0) {
    return 'Contact owner to confirm'
  }
  const avail = Number(availableBeds)
  if (avail === 0) return 'Waitlist / Full'
  if (totalBeds !== null && totalBeds !== undefined && Number(totalBeds) > 0) {
    return `${avail} of ${Number(totalBeds)} beds open`
  }
  return `${avail} ${avail === 1 ? 'bed' : 'beds'} open`
}

function getDestinationParam(property) {
  if (!property) return ''
  const loc = property.location
  if (loc && typeof loc.lat === 'number' && typeof loc.lng === 'number') {
    return `${loc.lat},${loc.lng}`
  }
  const parts = [property.title, property.address, property.locality, 'Bengaluru']
    .map((s) => String(s || '').trim())
    .filter(Boolean)
  if (parts.length === 0) return ''
  return encodeURIComponent(parts.join(', '))
}

export function getGoogleMapsSearchUrl(property) {
  if (!property) return null
  const loc = property.location
  if (loc && typeof loc.lat === 'number' && typeof loc.lng === 'number') {
    const placeParam = property.placeId
      ? `&query_place_id=${encodeURIComponent(property.placeId)}`
      : ''
    return `https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}${placeParam}`
  }
  const dest = getDestinationParam(property)
  if (!dest) return null
  return `https://www.google.com/maps/search/?api=1&query=${dest}`
}

export function getGoogleMapsDirectionsUrl(property, origin = '') {
  const dest = getDestinationParam(property)
  if (!dest) return null
  const trimmedOrigin = String(origin || '').trim()
  const originParam = trimmedOrigin ? `&origin=${encodeURIComponent(trimmedOrigin)}` : ''
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}${originParam}`
}

