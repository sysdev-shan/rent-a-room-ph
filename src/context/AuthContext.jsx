import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { getApi } from '../api'
import { auth, onAuthStateChanged } from '../services/firebase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const api = getApi()
        api.setToken(firebaseUser.uid)
        
        const userData = {
          id: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName || firebaseUser.email.split('@')[0],
          role: 'admin'
        }
        
        const profile = await api.getUserProfile()
        if (profile) {
          userData.avatar = profile.avatar
          userData.phone = profile.phone
          userData.address = profile.address
        }
        
        setUser(userData)
        api.setUser(userData)
        
        try {
          await api.checkAndMarkOverduePayments()
          await api.migrateExistingData()
        } catch (e) {
          console.log('Background update check:', e.message)
        }
      } else {
        setUser(null)
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  const login = async (email, password) => {
    setError(null)
    try {
      const api = getApi()
      const data = await api.login(email, password)
      
      const userData = { ...data.user }
      const profile = await api.getUserProfile()
      if (profile) {
        userData.avatar = profile.avatar
        userData.phone = profile.phone
        userData.address = profile.address
      }
      
      setUser(userData)
      api.setUser(userData)
      
      try {
        await api.checkAndMarkOverduePayments()
        await api.migrateExistingData()
      } catch (e) {
        console.log('Background update check:', e.message)
      }
      
      return { success: true }
    } catch (err) {
      setError(err.message || 'Login failed')
      return { success: false, error: err.message || 'Login failed' }
    }
  }

  const logout = async () => {
    const api = getApi()
    await api.logout()
    setUser(null)
  }

  const updateUser = useCallback((userData) => {
    setUser(prev => prev ? { ...prev, ...userData } : userData)
    setRefreshKey(k => k + 1)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, error, login, logout, updateUser, refreshKey }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export { getApi }

