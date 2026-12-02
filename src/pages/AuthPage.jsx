import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Building2, ShieldCheck, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function AuthPage() {
  const {
    user,
    isAdmin,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    updateAccountProfile,
  } = useAuth()
  const navigate = useNavigate()

  const [role, setRole] = useState(user?.role || 'tenant')
  const [showEmailForm, setShowEmailForm] = useState(false)
  const [emailMode, setEmailMode] = useState('login')
  const [name, setName] = useState(user?.name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [profileSaved, setProfileSaved] = useState(false)

  const handleGoogleAuth = async () => {
    setError('')
    setSubmitting(true)
    try {
      const profile = await loginWithGoogle(role)
      navigate(profile?.role === 'owner' ? '/owner' : '/explore')
    } catch (err) {
      setError(err?.message || 'Google sign-in failed. Please allow popups and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEmailSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      if (emailMode === 'login') {
        await loginWithEmail(email, password)
        navigate('/explore')
      } else {
        if (!name.trim()) throw new Error('Please enter your full name.')
        const created = await registerWithEmail({ name, email, password, phone, role })
        navigate(created?.role === 'owner' ? '/owner' : '/explore')
      }
    } catch (err) {
      const msg = err?.message || ''
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password sign-in is not enabled in your Firebase Console. Use Google Sign-In above, or enable Email/Password under Firebase Console → Authentication → Sign-in method.'
        )
      } else {
        setError(msg || 'Authentication failed. Please verify your details.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleProfileSave = async (e) => {
    e.preventDefault()
    setError('')
    setProfileSaved(false)
    setSubmitting(true)
    try {
      await updateAccountProfile({
        name: name.trim() || user.name,
        phone: phone.trim(),
        role,
      })
      setProfileSaved(true)
    } catch (err) {
      setError(err?.message || 'Unable to update profile.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      {user ? (
        <div className="rounded-2xl border border-[#15221B]/10 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#15221B]/10 pb-5">
            <div>
              <p className="text-xs font-semibold text-[#143628]">Signed In Account</p>
              <h1 className="mt-1 font-display text-2xl font-semibold text-[#15221B]">
                {user.name}
              </h1>
              <p className="mt-0.5 text-xs text-[#15221B]/65">{user.email}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/owner"
                className="rounded-lg bg-[#143628] px-4 py-2 text-xs font-semibold text-[#FAF7F0] hover:bg-[#1D4B38]"
              >
                Open Owner Studio
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#143628] px-4 py-2 text-xs font-semibold text-[#143628]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin Dashboard
                </Link>
              )}
            </div>
          </div>

          <form onSubmit={handleProfileSave} className="mt-6 max-w-lg space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#15221B]">
              Update Profile &amp; Role
            </h2>

            {error && (
              <div className="rounded-lg border border-[#8C3D2B]/30 bg-[#8C3D2B]/10 px-4 py-3 text-xs text-[#8C3D2B]">
                {error}
              </div>
            )}
            {profileSaved && (
              <div className="rounded-lg border border-[#143628]/25 bg-[#143628]/5 px-4 py-3 text-xs text-[#143628]">
                Profile updated successfully.
              </div>
            )}

            <div>
              <span className="block text-xs font-semibold text-[#15221B]/75">Account Role</span>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('tenant')}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium cursor-pointer ${
                    role === 'tenant'
                      ? 'border-[#143628] bg-[#143628] text-[#FAF7F0]'
                      : 'border-[#15221B]/20 bg-[#FAF7F0] text-[#15221B]'
                  }`}
                >
                  <User className="h-4 w-4" />
                  Tenant
                </button>
                <button
                  type="button"
                  onClick={() => setRole('owner')}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium cursor-pointer ${
                    role === 'owner'
                      ? 'border-[#143628] bg-[#143628] text-[#FAF7F0]'
                      : 'border-[#15221B]/20 bg-[#FAF7F0] text-[#15221B]'
                  }`}
                >
                  <Building2 className="h-4 w-4" />
                  PG Owner
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold text-[#15221B]/75">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#15221B]"
              />
            </div>

            <div>
              <label htmlFor="prof-phone" className="block text-xs font-semibold text-[#15221B]/75">
                Phone / WhatsApp Number
              </label>
              <input
                id="prof-phone"
                type="tel"
                maxLength={30}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="mt-1 w-full rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#15221B]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-[#143628] px-5 py-2.5 text-sm font-semibold text-[#FAF7F0] hover:bg-[#1D4B38] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </div>
      ) : (
        <div className="mx-auto max-w-xl rounded-2xl border border-[#15221B]/10 bg-white p-6 sm:p-8">
          <h1 className="font-display text-2xl font-semibold text-[#15221B] sm:text-3xl">
            Sign In to StayWise BLR
          </h1>
          <p className="mt-1.5 text-sm text-[#15221B]/70">
            Select your account type and sign in with Google to save stays, submit PG listings, or
            review submissions.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-[#8C3D2B]/30 bg-[#8C3D2B]/10 px-4 py-3 text-xs text-[#8C3D2B]">
              {error}
            </div>
          )}

          <div className="mt-6">
            <span className="block text-xs font-semibold text-[#15221B]/75">
              I am continuing as
            </span>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('tenant')}
                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  role === 'tenant'
                    ? 'border-[#143628] bg-[#143628] text-[#FAF7F0]'
                    : 'border-[#15221B]/20 bg-[#FAF7F0] text-[#15221B]'
                }`}
              >
                <User className="h-4 w-4" />
                Tenant
              </button>
              <button
                type="button"
                onClick={() => setRole('owner')}
                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  role === 'owner'
                    ? 'border-[#143628] bg-[#143628] text-[#FAF7F0]'
                    : 'border-[#15221B]/20 bg-[#FAF7F0] text-[#15221B]'
                }`}
              >
                <Building2 className="h-4 w-4" />
                PG Owner
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleAuth}
            className="mt-5 flex w-full items-center justify-center gap-3 rounded-lg bg-[#143628] px-5 py-3 text-sm font-semibold text-[#FAF7F0] transition-colors hover:bg-[#1D4B38] disabled:opacity-60 cursor-pointer"
          >
            <span>{submitting ? 'Signing in...' : 'Continue with Google'}</span>
          </button>

          <div className="mt-6 border-t border-[#15221B]/10 pt-5">
            <button
              type="button"
              onClick={() => setShowEmailForm((prev) => !prev)}
              className="text-xs font-semibold text-[#143628] hover:underline underline-offset-4 cursor-pointer"
            >
              {showEmailForm ? 'Hide Email / Password form' : 'Use Email & Password instead'}
            </button>

            {showEmailForm && (
              <form onSubmit={handleEmailSubmit} className="mt-4 space-y-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEmailMode('login')}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      emailMode === 'login'
                        ? 'bg-[#143628] text-[#FAF7F0]'
                        : 'border border-[#15221B]/15 text-[#15221B]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmailMode('register')}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      emailMode === 'register'
                        ? 'bg-[#143628] text-[#FAF7F0]'
                        : 'border border-[#15221B]/15 text-[#15221B]'
                    }`}
                  >
                    Register
                  </button>
                </div>

                {emailMode === 'register' && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full Name"
                      className="rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3 py-2 text-sm text-[#15221B]"
                    />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Phone (+91...)"
                      className="rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3 py-2 text-sm text-[#15221B]"
                    />
                  </div>
                )}

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#15221B]"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 characters)"
                  className="w-full rounded-lg border border-[#15221B]/20 bg-[#FAF7F0] px-3.5 py-2.5 text-sm text-[#15221B]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg border border-[#143628] bg-white px-4 py-2.5 text-sm font-semibold text-[#143628] hover:bg-[#F3EFE6] cursor-pointer"
                >
                  {emailMode === 'login' ? 'Sign In with Email' : 'Create Account'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  )
}
