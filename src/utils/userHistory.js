const RECENTLY_VIEWED_KEY = 'staywise_blr_recently_viewed_v1'
const MAX_RECENTLY_VIEWED = 8

export function getRecentlyViewedIds() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(RECENTLY_VIEWED_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((id) => typeof id === 'string' && id.trim().length > 0).slice(0, MAX_RECENTLY_VIEWED)
  } catch {
    return []
  }
}

export function recordRecentlyViewed(propertyId) {
  if (typeof window === 'undefined' || !propertyId) return []
  const current = getRecentlyViewedIds()
  const next = [propertyId, ...current.filter((id) => id !== propertyId)].slice(0, MAX_RECENTLY_VIEWED)
  try {
    window.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota / private mode failures
  }
  return next
}

export function getTimestampMillis(value) {
  if (!value) return 0
  if (typeof value?.toMillis === 'function') return value.toMillis()
  if (typeof value?.seconds === 'number') return value.seconds * 1000
  if (typeof value === 'number') return value
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? 0 : parsed
}

export function formatLastUpdated(property) {
  const millis =
    getTimestampMillis(property?.updatedAt) ||
    getTimestampMillis(property?.lastUpdated) ||
    getTimestampMillis(property?.createdAt)

  if (!millis) return 'Not available'

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(millis))
}
