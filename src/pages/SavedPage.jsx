import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchDirectoryCatalogWithStatus, fetchTenantEnquiries } from '../services/stayService'
import { useAuth } from '../context/AuthContext'
import PropertyCard from '../components/PropertyCard'

export default function SavedPage() {
  const { user, savedIds } = useAuth()
  const [properties, setProperties] = useState([])
  const [enquiries, setEnquiries] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      fetchDirectoryCatalogWithStatus(),
      user?.uid ? fetchTenantEnquiries(user.uid) : Promise.resolve([]),
    ])
      .then(([catalogRes, myEnquiries]) => {
        if (active) {
          setProperties(catalogRes.properties)
          setEnquiries(myEnquiries)
          setLoading(false)
        }
      })
      .catch(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user])

  const savedProperties = properties.filter((item) => savedIds.includes(item.id))

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="border-b border-[#15221B]/10 pb-6">
        <h1 className="font-display text-3xl font-semibold text-[#15221B] sm:text-4xl">
          Saved Shortlist
        </h1>
        <p className="mt-1.5 text-sm text-[#15221B]/70">
          Your shortlisted Bengaluru PGs{user ? ` (${user.name})` : ''}.
        </p>
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-xl bg-[#F3EFE6]" />
          ))}
        </div>
      ) : savedProperties.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#15221B]/10 bg-white p-12 text-center">
          <h2 className="font-display text-2xl font-semibold text-[#15221B]">
            Your shortlist is empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#15221B]/70">
            Tap the heart icon on any verified PG listing while browsing to save it here.
          </p>
          <Link
            to="/explore"
            className="mt-5 inline-block rounded-lg bg-[#143628] px-5 py-2.5 text-sm font-medium text-[#FAF7F0] hover:bg-[#1D4B38]"
          >
            Browse Bengaluru PGs
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {savedProperties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      )}

      {user && enquiries.length > 0 && (
        <section className="mt-14 border-t border-[#15221B]/10 pt-10">
          <h2 className="font-display text-2xl font-semibold text-[#15221B]">
            Your Sent Enquiries
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {enquiries.map((enq) => (
              <div key={enq.id} className="rounded-xl border border-[#15221B]/10 bg-white p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link
                      to={`/stay/${enq.propertyId}`}
                      className="font-display text-lg font-semibold text-[#15221B] hover:text-[#143628]"
                    >
                      {enq.propertyTitle}
                    </Link>
                    <p className="mt-1 text-xs text-[#15221B]/65">
                      {enq.occupancyPreference} sharing
                      {enq.moveInDate ? ` · Move-in ${enq.moveInDate}` : ''}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#143628]">{enq.status}</span>
                </div>
                {enq.message && <p className="mt-3 text-sm text-[#15221B]/80">{enq.message}</p>}
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  )
}
