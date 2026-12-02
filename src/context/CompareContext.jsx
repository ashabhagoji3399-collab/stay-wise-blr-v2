import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const COMPARE_STORAGE_KEY = 'staywise_blr_compare_v1'
export const MAX_COMPARE_ITEMS = 3

const CompareContext = createContext({
  compareIds: [],
  limitNotice: '',
  toggleCompare: () => {},
  removeCompare: () => {},
  clearCompare: () => {},
  isCompared: () => false,
  dismissLimitNotice: () => {},
})

function loadStoredCompareIds() {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(COMPARE_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((id) => typeof id === 'string' && id.trim().length > 0).slice(0, MAX_COMPARE_ITEMS)
  } catch {
    return []
  }
}

export function CompareProvider({ children }) {
  const [compareIds, setCompareIds] = useState(() => loadStoredCompareIds())
  const [limitNotice, setLimitNotice] = useState('')

  useEffect(() => {
    try {
      window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareIds))
    } catch {
      // Ignore storage failures
    }
  }, [compareIds])

  useEffect(() => {
    if (!limitNotice) return undefined
    const timer = setTimeout(() => setLimitNotice(''), 4000)
    return () => clearTimeout(timer)
  }, [limitNotice])

  const toggleCompare = useCallback((propertyId) => {
    if (!propertyId) return
    setCompareIds((prev) => {
      if (prev.includes(propertyId)) {
        setLimitNotice('')
        return prev.filter((id) => id !== propertyId)
      }
      if (prev.length >= MAX_COMPARE_ITEMS) {
        setLimitNotice(`You can compare up to ${MAX_COMPARE_ITEMS} PGs at a time. Remove one first.`)
        return prev
      }
      setLimitNotice('')
      return [...prev, propertyId]
    })
  }, [])

  const removeCompare = useCallback((propertyId) => {
    setCompareIds((prev) => prev.filter((id) => id !== propertyId))
    setLimitNotice('')
  }, [])

  const clearCompare = useCallback(() => {
    setCompareIds([])
    setLimitNotice('')
  }, [])

  const isCompared = useCallback(
    (propertyId) => compareIds.includes(propertyId),
    [compareIds]
  )

  const dismissLimitNotice = useCallback(() => setLimitNotice(''), [])

  return (
    <CompareContext.Provider
      value={{
        compareIds,
        limitNotice,
        toggleCompare,
        removeCompare,
        clearCompare,
        isCompared,
        dismissLimitNotice,
      }}
    >
      {children}
    </CompareContext.Provider>
  )
}

export function useCompare() {
  return useContext(CompareContext)
}
