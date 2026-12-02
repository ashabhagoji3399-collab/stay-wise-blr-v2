import { Link } from 'react-router-dom'
import { POPULAR_LOCALITIES } from '../data/demoData'

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-[#15221B]/10 bg-[#F3EFE6]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="font-display text-xl font-semibold text-[#15221B]">
              StayWise BLR
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#15221B]/70">
              Bengaluru PG and hostel discovery platform connecting residents directly with verified
              property owners across key neighbourhoods.
            </p>
            <p className="mt-4 text-xs text-[#15221B]/60">
              Displays StayWise BLR verified listings alongside clearly badged public directory
              records. Rejected and unpublished listings are hidden.
            </p>
          </div>

          <div>
            <h3 className="font-sans text-sm font-semibold text-[#15221B]">Bengaluru Localities</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#15221B]/75">
              {POPULAR_LOCALITIES.map((loc) => (
                <li key={loc.name}>
                  <Link
                    to={`/explore?locality=${encodeURIComponent(loc.name)}`}
                    className="hover:text-[#143628] hover:underline underline-offset-4"
                  >
                    {loc.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/localities"
                  className="font-semibold text-[#143628] hover:underline underline-offset-4"
                >
                  All 15 Locality Guides →
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-sans text-sm font-semibold text-[#15221B]">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#15221B]/75">
              <li>
                <Link to="/explore" className="hover:text-[#143628] hover:underline underline-offset-4">
                  Browse All Stays
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-[#143628] hover:underline underline-offset-4">
                  Compare PGs
                </Link>
              </li>
              <li>
                <Link to="/saved" className="hover:text-[#143628] hover:underline underline-offset-4">
                  Saved Shortlist
                </Link>
              </li>
              <li>
                <Link to="/owner" className="hover:text-[#143628] hover:underline underline-offset-4">
                  Owner Submission Studio
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-[#143628] hover:underline underline-offset-4">
                  Admin Moderation
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[#15221B]/10 pt-6 text-xs text-[#15221B]/60 sm:flex-row sm:items-center sm:justify-between">
          <span>StayWise BLR — Bengaluru PG &amp; Hostel Directory</span>
          <span>Powered by Cloud Firestore &amp; Google Maps Platform</span>
        </div>
      </div>
    </footer>
  )
}
