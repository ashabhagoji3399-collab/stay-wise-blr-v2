import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, GitCompareArrows, X } from 'lucide-react'
import { MAX_COMPARE_ITEMS, useCompare } from '../context/CompareContext'

export default function CompareTray() {
  const { compareIds, limitNotice, clearCompare, dismissLimitNotice } = useCompare()
  const location = useLocation()

  if (location.pathname === '/compare' || (compareIds.length === 0 && !limitNotice)) {
    return null
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#15221B]/15 bg-[#15221B] text-[#FAF7F0] shadow-lg">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5 text-xs sm:text-sm">
          <GitCompareArrows className="h-4 w-4 shrink-0 text-[#FAF7F0]/80" />
          <span className="truncate font-medium tabular-nums">
            {limitNotice || `${compareIds.length} of ${MAX_COMPARE_ITEMS} PGs selected to compare`}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {limitNotice && (
            <button
              type="button"
              onClick={dismissLimitNotice}
              aria-label="Dismiss notice"
              className="rounded-md p-1 text-[#FAF7F0]/70 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          {compareIds.length > 0 && (
            <>
              <button
                type="button"
                onClick={clearCompare}
                className="rounded-lg border border-white/20 px-2.5 py-1.5 text-xs font-medium text-[#FAF7F0]/85 hover:bg-white/10 cursor-pointer"
              >
                Clear
              </button>
              <Link
                to="/compare"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAF7F0] px-3 py-1.5 text-xs font-semibold text-[#15221B] hover:bg-white"
              >
                <span>Compare ({compareIds.length})</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
