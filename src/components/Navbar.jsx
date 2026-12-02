import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, isAdmin, savedIds, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()

  const linkClass = ({ isActive }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors underline-offset-4 hover:underline ${
      isActive ? 'text-[#143628] underline font-semibold' : 'text-[#15221B]/75 hover:text-[#15221B]'
    }`

  const handleSignOut = async () => {
    await logout()
    setMobileOpen(false)
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#15221B]/10 bg-[#FAF7F0]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-4 sm:px-6">
        {/* Zone 1: Brand wordmark */}
        <Link
          to="/"
          className="font-display text-xl font-semibold tracking-tight text-[#15221B] whitespace-nowrap shrink-0"
        >
          StayWise BLR
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/explore" className={linkClass}>
            Browse Stays
          </NavLink>
          <NavLink to="/localities" className={linkClass}>
            Localities
          </NavLink>
          <NavLink to="/saved" className={linkClass}>
            Saved{savedIds.length > 0 ? ` (${savedIds.length})` : ''}
          </NavLink>
          <NavLink to="/owner" className={linkClass}>
            List a PG
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={linkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        {/* Zone 3: Primary action */}
        <div className="hidden md:flex items-center gap-4 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-lg border border-[#15221B]/20 bg-white px-4 py-2 text-sm font-medium text-[#15221B] transition-colors hover:border-[#143628] hover:bg-[#143628] hover:text-[#FAF7F0] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign Out ({user.name?.split(' ')[0] || 'Account'})
            </button>
          ) : (
            <Link
              to="/auth"
              className="rounded-lg bg-[#143628] px-4 py-2 text-sm font-medium text-[#FAF7F0] transition-colors hover:bg-[#1D4B38] whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#15221B]/15 text-[#15221B] md:hidden cursor-pointer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#15221B]/10 bg-[#FAF7F0] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
            <NavLink
              to="/"
              end
              onClick={() => setMobileOpen(false)}
              className="py-2 text-base font-medium text-[#15221B]"
            >
              Home
            </NavLink>
            <NavLink
              to="/explore"
              onClick={() => setMobileOpen(false)}
              className="py-2 text-base font-medium text-[#15221B]"
            >
              Browse Stays
            </NavLink>
            <NavLink
              to="/localities"
              onClick={() => setMobileOpen(false)}
              className="py-2 text-base font-medium text-[#15221B]"
            >
              Locality Guide
            </NavLink>
            <NavLink
              to="/compare"
              onClick={() => setMobileOpen(false)}
              className="py-2 text-base font-medium text-[#15221B]"
            >
              Compare PGs
            </NavLink>
            <NavLink
              to="/saved"
              onClick={() => setMobileOpen(false)}
              className="py-2 text-base font-medium text-[#15221B]"
            >
              Saved ({savedIds.length})
            </NavLink>
            <NavLink
              to="/owner"
              onClick={() => setMobileOpen(false)}
              className="py-2 text-base font-medium text-[#15221B]"
            >
              List a PG
            </NavLink>
            {isAdmin && (
              <NavLink
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="py-2 text-base font-medium text-[#143628]"
              >
                Admin Review
              </NavLink>
            )}
            <div className="pt-2 border-t border-[#15221B]/10">
              {user ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full rounded-lg border border-[#15221B]/20 bg-white px-4 py-2.5 text-sm font-medium text-[#15221B] cursor-pointer"
                >
                  Sign Out ({user.name})
                </button>
              ) : (
                <Link
                  to="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="block w-full rounded-lg bg-[#143628] px-4 py-2.5 text-center text-sm font-medium text-[#FAF7F0]"
                >
                  Sign In
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
