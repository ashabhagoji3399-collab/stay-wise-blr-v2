import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from '../lib/firebase'
import { ADMIN_EMAIL } from '../data/demoData'
import {
  ensureUserProfileDoc,
  getSavedPropertyIds,
  saveUserProfileFields,
  toggleSavedProperty,
} from '../services/stayService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [savedIds, setSavedIds] = useState([])
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    let active = true

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return
      if (fbUser) {
        try {
          const profile = await ensureUserProfileDoc(fbUser)
          let adminMatch =
            Boolean(fbUser.emailVerified) &&
            fbUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()

          if (!adminMatch) {
            try {
              const adminDoc = await getDoc(doc(db, 'admins', fbUser.uid))
              if (adminDoc.exists()) adminMatch = true
            } catch {
              // Ignore non-admin check failure
            }
          }

          if (!active) return
          setUser({
            uid: fbUser.uid,
            email: fbUser.email || profile.email || '',
            emailVerified: Boolean(fbUser.emailVerified),
            name: profile.name || fbUser.displayName || 'StayWise User',
            phone: profile.phone || '',
            role: profile.role === 'owner' ? 'owner' : 'tenant',
          })
          setIsAdmin(adminMatch)
          setSavedIds(profile.savedIds || [])
        } catch (err) {
          console.error('Auth profile initialization error:', err)
          if (active) {
            setUser({
              uid: fbUser.uid,
              email: fbUser.email || '',
              emailVerified: Boolean(fbUser.emailVerified),
              name: fbUser.displayName || 'StayWise User',
              phone: '',
              role: 'tenant',
            })
            setIsAdmin(
              Boolean(fbUser.emailVerified) &&
                fbUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()
            )
          }
        }
      } else {
        setUser(null)
        setIsAdmin(false)
        const guestSaved = await getSavedPropertyIds(null)
        if (active) setSavedIds(guestSaved)
      }
      if (active) setLoading(false)
    })

    return () => {
      active = false
      unsub()
    }
  }, [])

  const loginWithGoogle = useCallback(async (preferredRole = 'tenant') => {
    const provider = new GoogleAuthProvider()
    const cred = await signInWithPopup(auth, provider)
    const profile = await ensureUserProfileDoc(cred.user, preferredRole)
    if (preferredRole === 'owner' && profile.role !== 'owner') {
      await saveUserProfileFields(cred.user.uid, { role: 'owner' })
      profile.role = 'owner'
    }
    setUser((prev) => ({
      ...(prev || {}),
      uid: cred.user.uid,
      email: cred.user.email || '',
      emailVerified: Boolean(cred.user.emailVerified),
      name: profile.name || cred.user.displayName || 'StayWise User',
      phone: profile.phone || '',
      role: profile.role || preferredRole,
    }))
    return profile
  }, [])

  const loginWithEmail = useCallback(async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
    return cred.user
  }, [])

  const registerWithEmail = useCallback(async ({ name, email, password, phone, role }) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
    await updateProfile(cred.user, { displayName: name.trim() })
    const profile = await ensureUserProfileDoc(cred.user, role, { name, phone })
    return profile
  }, [])

  const updateAccountProfile = useCallback(
    async (fields) => {
      if (!user?.uid) return
      await saveUserProfileFields(user.uid, fields)
      setUser((prev) => (prev ? { ...prev, ...fields } : prev))
    },
    [user]
  )

  const logout = useCallback(async () => {
    await signOut(auth)
    setUser(null)
    setIsAdmin(false)
    const guestIds = await getSavedPropertyIds(null)
    setSavedIds(guestIds)
  }, [])

  const toggleSaved = useCallback(
    async (propertyId) => {
      const next = await toggleSavedProperty(user, propertyId, savedIds)
      setSavedIds(next)
      return next
    },
    [user, savedIds]
  )

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin,
        savedIds,
        toggleSaved,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        updateAccountProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
