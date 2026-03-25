import { db, collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, setDoc } from './firebase'

const ROOMS = 'rooms'
const TENANTS = 'tenants'
const PAYMENTS = 'payments'
const NOTIFICATIONS = 'notifications'
const ACTIVITIES = 'activities'
const USER_PROFILES = 'user_profiles'

export const getRooms = async () => {
  try {
    const snapshot = await getDocs(collection(db, ROOMS))
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() }))
  } catch (error) {
    console.error('Error getting rooms:', error)
    return []
  }
}

export const getRoom = async (id) => {
  try {
    const docRef = doc(db, ROOMS, id)
    const docSnap = await getDoc(docRef)
    return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null
  } catch (error) {
    console.error('Error getting room:', error)
    return null
  }
}

export const createRoom = async (data) => {
  try {
    const docRef = await addDoc(collection(db, ROOMS), {
      ...data,
      created_at: new Date().toISOString()
    })
    return { id: docRef.id, ...data }
  } catch (error) {
    console.error('Error creating room:', error)
    throw error
  }
}

export const updateRoom = async (id, data) => {
  try {
    const docRef = doc(db, ROOMS, id)
    await updateDoc(docRef, data)
    return { id, ...data }
  } catch (error) {
    console.error('Error updating room:', error)
    throw error
  }
}

export const deleteRoom = async (id) => {
  try {
    await deleteDoc(doc(db, ROOMS, id))
    return { success: true }
  } catch (error) {
    console.error('Error deleting room:', error)
    throw error
  }
}

export const getTenants = async () => {
  try {
    const snapshot = await getDocs(collection(db, TENANTS))
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() }))
  } catch (error) {
    console.error('Error getting tenants:', error)
    return []
  }
}

export const getTenant = async (id) => {
  try {
    const docRef = doc(db, TENANTS, id)
    const docSnap = await getDoc(docRef)
    return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null
  } catch (error) {
    console.error('Error getting tenant:', error)
    return null
  }
}

export const createTenant = async (data) => {
  try {
    const docRef = await addDoc(collection(db, TENANTS), {
      ...data,
      created_at: new Date().toISOString()
    })
    return { id: docRef.id, ...data }
  } catch (error) {
    console.error('Error creating tenant:', error)
    throw error
  }
}

export const updateTenant = async (id, data) => {
  try {
    const docRef = doc(db, TENANTS, id)
    await updateDoc(docRef, data)
    return { id, ...data }
  } catch (error) {
    console.error('Error updating tenant:', error)
    throw error
  }
}

export const deleteTenant = async (id) => {
  try {
    await deleteDoc(doc(db, TENANTS, id))
    return { success: true }
  } catch (error) {
    console.error('Error deleting tenant:', error)
    throw error
  }
}

export const getPayments = async () => {
  try {
    const snapshot = await getDocs(collection(db, PAYMENTS))
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() }))
  } catch (error) {
    console.error('Error getting payments:', error)
    return []
  }
}

export const createPayment = async (data) => {
  try {
    const docRef = await addDoc(collection(db, PAYMENTS), {
      ...data,
      status: data.status || 'pending',
      created_at: new Date().toISOString()
    })
    return { id: docRef.id, ...data }
  } catch (error) {
    console.error('Error creating payment:', error)
    throw error
  }
}

export const updatePayment = async (id, data) => {
  try {
    const docRef = doc(db, PAYMENTS, id)
    await updateDoc(docRef, data)
    return { id, ...data }
  } catch (error) {
    console.error('Error updating payment:', error)
    throw error
  }
}

export const recordPayment = async (id, data) => {
  try {
    const docRef = doc(db, PAYMENTS, id)
    await updateDoc(docRef, {
      status: 'paid',
      paid_date: new Date().toISOString().split('T')[0],
      ...data
    })
    return { success: true }
  } catch (error) {
    console.error('Error recording payment:', error)
    throw error
  }
}

export const getNotifications = async () => {
  try {
    const snapshot = await getDocs(collection(db, NOTIFICATIONS))
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() }))
  } catch (error) {
    console.error('Error getting notifications:', error)
    return []
  }
}

export const createNotification = async (data) => {
  try {
    const docRef = await addDoc(collection(db, NOTIFICATIONS), {
      ...data,
      read: false,
      created_at: new Date().toISOString()
    })
    return { id: docRef.id, ...data }
  } catch (error) {
    console.error('Error creating notification:', error)
    throw error
  }
}

export const markNotificationRead = async (id) => {
  try {
    const docRef = doc(db, NOTIFICATIONS, id)
    await updateDoc(docRef, { read: true })
    return { success: true }
  } catch (error) {
    console.error('Error marking notification read:', error)
    throw error
  }
}

export const markAllNotificationsRead = async () => {
  try {
    const notifications = await getNotifications()
    for (const n of notifications) {
      if (!n.read) {
        const docRef = doc(db, NOTIFICATIONS, n.id)
        await updateDoc(docRef, { read: true })
      }
    }
    return { success: true }
  } catch (error) {
    console.error('Error marking all notifications read:', error)
    throw error
  }
}

export const deleteNotification = async (id) => {
  try {
    await deleteDoc(doc(db, NOTIFICATIONS, id))
    return { success: true }
  } catch (error) {
    console.error('Error deleting notification:', error)
    throw error
  }
}

export const getActivities = async () => {
  try {
    const snapshot = await getDocs(collection(db, ACTIVITIES))
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() }))
  } catch (error) {
    console.error('Error getting activities:', error)
    return []
  }
}

export const getDashboardStats = async () => {
  try {
    const [rooms, tenants, payments] = await Promise.all([
      getRooms(),
      getTenants(),
      getPayments()
    ])
    
    const occupied = rooms.filter(r => r.status === 'occupied').length
    const vacant = rooms.filter(r => !r.status || r.status === 'vacant').length
    const totalRevenue = payments
      .filter(p => p.status === 'paid')
      .reduce((sum, p) => sum + (p.amount || 0), 0)
    const pendingBills = payments.filter(p => p.status === 'pending' || p.status === 'partial' || p.status === 'overdue').length
    
    return {
      rooms: {
        total: rooms.length,
        occupancyRate: rooms.length > 0 ? Math.round((occupied / rooms.length) * 100) : 0,
        vacant: vacant
      },
      tenants: {
        total: tenants.length,
        newThisMonth: tenants.filter(t => {
          if (!t.created_at) return false
          const created = new Date(t.created_at)
          const now = new Date()
          return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear()
        }).length
      },
      payments: {
        pendingBills: pendingBills,
        totalCollected: totalRevenue
      },
      maintenance: {
        active: 0
      },
      monthlyRevenue: totalRevenue
    }
  } catch (error) {
    console.error('Error getting dashboard stats:', error)
    return {
      rooms: { total: 0, occupancyRate: 0, vacant: 0 },
      tenants: { total: 0, newThisMonth: 0 },
      payments: { pendingBills: 0, totalCollected: 0 },
      maintenance: { active: 0 },
      monthlyRevenue: 0
    }
  }
}

export const getUserProfile = async (userId) => {
  try {
    const docRef = doc(db, USER_PROFILES, userId)
    const docSnap = await getDoc(docRef)
    return docSnap.exists() ? docSnap.data() : null
  } catch (error) {
    console.error('Error getting user profile:', error)
    return null
  }
}

export const saveUserProfile = async (userId, data) => {
  try {
    const docRef = doc(db, USER_PROFILES, userId)
    await updateDoc(docRef, {
      ...data,
      updated_at: new Date().toISOString()
    })
    return { success: true }
  } catch (error) {
    try {
      const docRef = doc(db, USER_PROFILES, userId)
      await setDoc(docRef, {
        id: userId,
        ...data,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, { merge: true })
      return { success: true }
    } catch (createError) {
      console.error('Error saving user profile:', createError)
      throw createError
    }
  }
}

export const updateUserAvatar = async (userId, avatar) => {
  return saveUserProfile(userId, { avatar })
}

export const updateUserProfile = async (userId, data) => {
  return saveUserProfile(userId, data)
}

export const getRoomWithTenant = async (roomId) => {
  try {
    const roomDoc = await getDoc(doc(db, ROOMS, roomId))
    if (!roomDoc.exists()) return null
    
    const room = { id: roomDoc.id, ...roomDoc.data() }
    
    if (room.tenant_id) {
      const tenantDoc = await getDoc(doc(db, TENANTS, room.tenant_id))
      if (tenantDoc.exists()) {
        room.tenant = { id: tenantDoc.id, ...tenantDoc.data() }
      }
    }
    
    return room
  } catch (error) {
    console.error('Error getting room with tenant:', error)
    return null
  }
}

export const getTenantWithRoom = async (tenantId) => {
  try {
    const tenantDoc = await getDoc(doc(db, TENANTS, tenantId))
    if (!tenantDoc.exists()) return null
    
    const tenant = { id: tenantDoc.id, ...tenantDoc.data() }
    
    if (tenant.room_id) {
      const roomDoc = await getDoc(doc(db, ROOMS, tenant.room_id))
      if (roomDoc.exists()) {
        tenant.room = { id: roomDoc.id, ...roomDoc.data() }
      }
    }
    
    return tenant
  } catch (error) {
    console.error('Error getting tenant with room:', error)
    return null
  }
}

export const getPaymentsByTenant = async (tenantId) => {
  try {
    const snapshot = await getDocs(collection(db, PAYMENTS))
    return snapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => p.tenant_id === tenantId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  } catch (error) {
    console.error('Error getting payments by tenant:', error)
    return []
  }
}

export const getPaymentsByRoom = async (roomId) => {
  try {
    const snapshot = await getDocs(collection(db, PAYMENTS))
    return snapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => p.room_id === roomId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  } catch (error) {
    console.error('Error getting payments by room:', error)
    return []
  }
}

export const getPaymentsByMonth = async (month) => {
  try {
    const snapshot = await getDocs(collection(db, PAYMENTS))
    return snapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => p.month === month)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  } catch (error) {
    console.error('Error getting payments by month:', error)
    return []
  }
}

export const getUnpaidRooms = async () => {
  try {
    const snapshot = await getDocs(collection(db, ROOMS))
    return snapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(r => r.status === 'occupied' && r.payment_status !== 'paid')
  } catch (error) {
    console.error('Error getting unpaid rooms:', error)
    return []
  }
}

export const getOverduePayments = async () => {
  try {
    const snapshot = await getDocs(collection(db, PAYMENTS))
    const today = new Date().toISOString().split('T')[0]
    
    return snapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => p.status === 'pending' && p.due_date && p.due_date < today)
  } catch (error) {
    console.error('Error getting overdue payments:', error)
    return []
  }
}

export const getLastPaymentForRoom = async (roomId) => {
  try {
    const snapshot = await getDocs(collection(db, PAYMENTS))
    const payments = snapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => p.room_id === roomId && p.status === 'paid')
      .sort((a, b) => new Date(b.paid_date) - new Date(a.paid_date))
    
    return payments[0] || null
  } catch (error) {
    console.error('Error getting last payment for room:', error)
    return null
  }
}

export const getTenantTotalPaid = async (tenantId) => {
  try {
    const snapshot = await getDocs(collection(db, PAYMENTS))
    const payments = snapshot.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(p => p.tenant_id === tenantId && p.status === 'paid')
    
    return payments.reduce((sum, p) => sum + (p.amount || 0), 0)
  } catch (error) {
    console.error('Error getting tenant total paid:', error)
    return 0
  }
}
