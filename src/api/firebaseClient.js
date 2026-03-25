import * as authService from '../services/authService'
import * as dbService from '../services/databaseService'
import * as cascadeService from '../services/cascadeService'
import { auth } from '../services/firebase'
import { reauthenticateWithCredential, updatePassword, EmailAuthProvider } from 'firebase/auth'

class FirebaseApiClient {
  constructor() {
    this.token = localStorage.getItem('firebase_token')
    this.user = JSON.parse(localStorage.getItem('firebase_user') || 'null')
  }

  setToken(token) {
    this.token = token
    if (token) {
      localStorage.setItem('firebase_token', token)
    } else {
      localStorage.removeItem('firebase_token')
    }
  }

  getToken() {
    return this.token || localStorage.getItem('firebase_token')
  }

  setUser(user) {
    this.user = user
    if (user) {
      localStorage.setItem('firebase_user', JSON.stringify(user))
    } else {
      localStorage.removeItem('firebase_user')
    }
  }

  getUser() {
    return this.user || JSON.parse(localStorage.getItem('firebase_user') || 'null')
  }

  async login(email, password) {
    const result = await authService.loginWithFirebase(email, password)
    this.setToken(result.token)
    this.setUser(result.user)
    return result
  }

  async logout() {
    try {
      await authService.logoutFromFirebase()
    } catch (error) {
      console.log('Logout error:', error)
    }
    this.setToken(null)
    this.setUser(null)
    localStorage.removeItem('firebase_user')
    return { success: true }
  }

  async getMe() {
    const user = this.getUser()
    return user || { id: this.token, email: 'admin', name: 'Admin', role: 'admin' }
  }

  async updateProfile(data) {
    try {
      await authService.updateUserProfile(data)
      const user = this.getUser()
      if (user) {
        const updatedUser = { ...user, ...data }
        this.setUser(updatedUser)
        return updatedUser
      }
      return data
    } catch (error) {
      console.error('Update profile error:', error)
      return data
    }
  }

  async changePassword(currentPassword, newPassword) {
    const user = auth.currentUser
    if (user && user.email) {
      const credential = EmailAuthProvider.credential(user.email, currentPassword)
      await reauthenticateWithCredential(user, credential)
      await updatePassword(user, newPassword)
      return { success: true }
    }
    throw new Error('User not authenticated')
  }

  async updateAvatar(avatar) {
    const userId = this.getToken()
    if (!userId) {
      throw new Error('User not authenticated')
    }
    
    try {
      await dbService.updateUserAvatar(userId, avatar)
      
      const user = this.getUser()
      if (user) {
        const updatedUser = { ...user, avatar }
        this.setUser(updatedUser)
        localStorage.setItem('firebase_user', JSON.stringify(updatedUser))
      }
      
      return { success: true, avatar }
    } catch (error) {
      console.error('Error updating avatar:', error)
      throw error
    }
  }

  async getUserProfile() {
    const userId = this.getToken()
    if (!userId) return null
    
    try {
      const profile = await dbService.getUserProfile(userId)
      if (profile) {
        const user = this.getUser()
        if (user) {
          const updatedUser = { ...user, ...profile }
          this.setUser(updatedUser)
          localStorage.setItem('firebase_user', JSON.stringify(updatedUser))
        }
      }
      return profile
    } catch (error) {
      console.error('Error getting user profile:', error)
      return null
    }
  }

  async updateUserProfile(data) {
    const userId = this.getToken()
    if (!userId) {
      throw new Error('User not authenticated')
    }
    
    try {
      await dbService.updateUserProfile(userId, data)
      const user = this.getUser()
      if (user) {
        const updatedUser = { ...user, ...data }
        this.setUser(updatedUser)
        localStorage.setItem('firebase_user', JSON.stringify(updatedUser))
      }
      return { success: true, ...data }
    } catch (error) {
      console.error('Error updating user profile:', error)
      throw error
    }
  }

  async getRooms(params = {}) {
    const rooms = await dbService.getRooms()
    if (params.status && params.status !== 'All') {
      return rooms.filter(r => r.status === params.status)
    }
    return rooms
  }

  async getRoom(id) {
    return dbService.getRoom(id)
  }

  async createRoom(data) {
    return dbService.createRoom(data)
  }

  async updateRoom(id, data) {
    return dbService.updateRoom(id, data)
  }

  async deleteRoom(id) {
    return dbService.deleteRoom(id)
  }

  async markRoomPaid(id, data) {
    const room = await dbService.getRoom(id)
    if (!room) throw new Error('Room not found')
    
    const payment = await dbService.createPayment({
      room_id: id,
      room_number: room.number,
      tenant_id: room.tenant_id,
      tenant_name: room.tenant_name,
      amount: room.rent_price,
      due_date: new Date().toISOString().split('T')[0],
      status: 'paid',
      paid_date: new Date().toISOString().split('T')[0],
      type: 'rent'
    })
    
    await dbService.updateRoom(id, { payment_status: 'paid' })
    
    return { success: true, payments_created: 1, room_number: room.number }
  }

  async getRoomStats() {
    const stats = await dbService.getDashboardStats()
    return {
      total: stats.rooms?.total || 0,
      occupied: stats.rooms?.total - (stats.rooms?.vacant || 0) || 0,
      vacant: stats.rooms?.vacant || 0,
      occupancyRate: stats.rooms?.occupancyRate || 0,
      monthlyRevenue: stats.monthlyRevenue || 0
    }
  }

  async getTenants(params = {}) {
    return dbService.getTenants()
  }

  async getTenant(id) {
    return dbService.getTenant(id)
  }

  async createTenant(data) {
    return dbService.createTenant(data)
  }

  async updateTenant(id, data) {
    return dbService.updateTenant(id, data)
  }

  async deleteTenant(id) {
    return dbService.deleteTenant(id)
  }

  async getPayments(params = {}) {
    return dbService.getPayments()
  }

  async getPayment(id) {
    const payments = await dbService.getPayments()
    return payments.find(p => p.id === id)
  }

  async createPayment(data) {
    return dbService.createPayment(data)
  }

  async updatePayment(id, data) {
    return dbService.updatePayment(id, data)
  }

  async updatePaymentWithCascade(paymentId, data) {
    const payments = await dbService.getPayments()
    const payment = payments.find(p => p.id === paymentId)
    if (!payment) {
      throw new Error('Payment not found')
    }
    return cascadeService.cascadeOnPaymentUpdated(this, paymentId, payment, data)
  }

  async recordPayment(id, data) {
    return dbService.recordPayment(id, data)
  }

  async deletePayment(id) {
    return dbService.updatePayment(id, { status: 'deleted' })
  }

  async getPaymentSummary() {
    const payments = await dbService.getPayments()
    const rooms = await dbService.getRooms()
    
    const totalCollected = payments
      .filter(p => p.status === 'paid')
      .reduce((sum, p) => sum + (p.amount || 0), 0)
    
    const expectedRent = rooms
      .filter(r => r.status === 'occupied')
      .reduce((sum, r) => sum + (r.rent_price || 0), 0)

    return {
      totalCollected,
      outstanding: expectedRent - totalCollected,
      pendingUtility: 0,
      collectionRate: expectedRent > 0 ? Math.round((totalCollected / expectedRent) * 100) : 0,
      goal: expectedRent,
      overdueRooms: payments.filter(p => p.status === 'pending').length
    }
  }

  async getPaymentHistory(limit = 10) {
    const payments = await dbService.getPayments()
    return payments
      .filter(p => p.status === 'paid')
      .slice(0, limit)
  }

  async getQuarterlyPayments() {
    try {
      const payments = await dbService.getPayments()
      const rooms = await dbService.getRooms()
      
      const now = new Date()
      const currentYear = now.getFullYear()
      const currentQuarter = Math.floor(now.getMonth() / 3)
      
      const quarters = []
      
      for (let q = 2; q >= 0; q--) {
        const quarterIndex = currentQuarter - q
        const year = quarterIndex >= 0 ? currentYear : currentYear - 1
        const adjustedQuarter = ((quarterIndex % 4) + 4) % 4
        
        const startMonth = adjustedQuarter * 3
        const months = []
        let totalCollected = 0
        let totalExpected = 0
        let paymentCount = 0
        
        for (let m = 0; m < 3; m++) {
          const month = (startMonth + m) % 12
          const monthYear = startMonth + m >= 12 ? year + 1 : year
          const monthName = new Date(monthYear, month).toLocaleString('default', { month: 'short' })
          
          const monthPayments = payments.filter(p => {
            if (p.status !== 'paid') return false
            const payDate = new Date(p.paid_date || p.due_date)
            return payDate.getMonth() === month && payDate.getFullYear() === monthYear
          })
          
          const collected = monthPayments.reduce((sum, p) => sum + (p.amount || 0), 0)
          totalCollected += collected
          paymentCount += monthPayments.length
          
          months.push({
            name: monthName,
            collected
          })
        }
        
        const occupiedRooms = rooms.filter(r => r.status === 'occupied')
        totalExpected = occupiedRooms.reduce((sum, r) => sum + (r.rent_price || 0) * 3, 0)
        
        quarters.push({
          quarter: `Q${adjustedQuarter + 1} ${year}`,
          months,
          totalCollected,
          totalExpected,
          paymentCount,
          collectionRate: totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0
        })
      }
      
      return quarters
    } catch (error) {
      console.error('Error getting quarterly payments:', error)
      return []
    }
  }

  async getMaintenance(params = {}) {
    return []
  }

  async getMaintenanceRequest(id) {
    return null
  }

  async createMaintenance(data) {
    return { id: 'maint_' + Date.now(), ...data }
  }

  async updateMaintenance(id, data) {
    return { id, ...data }
  }

  async updateMaintenanceStatus(id, status) {
    return { id, status }
  }

  async deleteMaintenance(id) {
    return { success: true }
  }

  async getMaintenanceSummary() {
    return { pending: 0, inProgress: 0, completed: 0 }
  }

  async getDashboardStats() {
    return dbService.getDashboardStats()
  }

  async getOccupancyTrend(period = '6months') {
    try {
      const months = period === '6months' ? 6 : 12
      const rooms = await dbService.getRooms()
      const tenants = await dbService.getTenants()
      
      const data = []
      const now = new Date()
      
      for (let i = months - 1; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
        const monthLabel = date.toLocaleString('default', { month: 'short' })
        
        const totalRooms = rooms.length
        const occupiedRooms = rooms.filter(r => r.status === 'occupied').length
        
        data.push({
          month: monthLabel,
          value: totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0
        })
      }
      
      return data
    } catch (error) {
      console.error('Error getting occupancy trend:', error)
      return []
    }
  }

  async getRevenueMix() {
    try {
      const payments = await dbService.getPayments()
      const now = new Date()
      const currentMonth = now.toISOString().slice(0, 7)
      
      const monthPayments = payments.filter(p => {
        const payMonth = (p.paid_date || p.due_date || '').slice(0, 7)
        return payMonth === currentMonth || !p.paid_date
      })
      
      const byType = {
        rent: 0,
        electricity: 0,
        water: 0,
        other: 0
      }
      
      monthPayments.forEach(p => {
        const type = p.type || 'other'
        if (byType.hasOwnProperty(type)) {
          byType[type] += p.amount || 0
        } else {
          byType.other += p.amount || 0
        }
      })
      
      const total = Object.values(byType).reduce((sum, val) => sum + val, 0)
      
      if (total === 0) {
        return [
          { name: 'Rent', value: 100, color: '#4CAF50' },
          { name: 'No bills', value: 0, color: '#9E9E9E' }
        ]
      }
      
      const colors = {
        rent: '#4CAF50',
        electricity: '#FFC107',
        water: '#2196F3',
        other: '#9E9E9E'
      }
      
      return Object.entries(byType).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value: total > 0 ? Math.round((value / total) * 100) : 0,
        amount: value,
        color: colors[name] || '#9E9E9E'
      })).filter(item => item.value > 0)
    } catch (error) {
      console.error('Error getting revenue mix:', error)
      return []
    }
  }

  async getActivity(limit = 10) {
    try {
      const [tenants, payments, rooms, activities] = await Promise.all([
        dbService.getTenants(),
        dbService.getPayments(),
        dbService.getRooms(),
        dbService.getActivities()
      ])
      
      const activityList = []
      
      activities.forEach(a => {
        activityList.push({
          id: a.id,
          title: a.title,
          description: a.description,
          icon: a.icon,
          color: a.color,
          time: this.formatTimeAgo(a.timestamp),
          timestamp: new Date(a.timestamp).getTime()
        })
      })
      
      tenants.forEach(t => {
        if (t.created_at) {
          activityList.push({
            id: t.id,
            title: 'New Tenant',
            description: `${t.name} moved in`,
            icon: 'person_add',
            color: 'primary-container',
            time: this.formatTimeAgo(t.created_at),
            timestamp: new Date(t.created_at).getTime()
          })
        }
      })
      
      payments.forEach(p => {
        if ((p.status === 'paid' && p.paid_date) || p.status === 'overdue') {
          activityList.push({
            id: p.id,
            title: p.status === 'overdue' ? 'Payment Overdue' : 'Payment Received',
            description: `₱${Number(p.amount || 0).toLocaleString()} ${p.status === 'overdue' ? 'overdue for' : 'paid by'} Room ${p.room_number || 'N/A'}`,
            icon: p.status === 'overdue' ? 'warning' : 'payments',
            color: p.status === 'overdue' ? 'error-container' : 'secondary-container',
            time: this.formatTimeAgo(p.paid_date || p.due_date),
            timestamp: new Date(p.paid_date || p.due_date || Date.now()).getTime()
          })
        }
      })
      
      rooms.forEach(r => {
        if (r.created_at) {
          activityList.push({
            id: r.id,
            title: 'Room Added',
            description: `Room ${r.number} is now available`,
            icon: 'meeting_room',
            color: 'tertiary-container',
            time: this.formatTimeAgo(r.created_at),
            timestamp: new Date(r.created_at).getTime()
          })
        }
      })
      
      return activityList
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, limit)
    } catch (error) {
      console.error('Error getting activity:', error)
      return []
    }
  }
  
  formatTimeAgo(dateStr) {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now - date
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)
    
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString()
  }

  async getUnits() {
    const rooms = await dbService.getRooms()
    return rooms.filter(r => !r.status || r.status === 'vacant')
  }

  async search(query) {
    const [rooms, tenants] = await Promise.all([
      dbService.getRooms(),
      dbService.getTenants()
    ])
    return {
      rooms: rooms.filter(r => r.number?.includes(query)),
      tenants: tenants.filter(t => t.name?.toLowerCase().includes(query.toLowerCase()))
    }
  }

  async getNotifications() {
    return dbService.getNotifications()
  }

  async markNotificationRead(id) {
    return dbService.markNotificationRead(id)
  }

  async markAllNotificationsRead() {
    return dbService.markAllNotificationsRead()
  }

  async deleteNotification(id) {
    return dbService.deleteNotification(id)
  }

  async createTenantWithCascade(data, roomId) {
    return cascadeService.cascadeOnTenantCreated(this, data, roomId)
  }

  async updateTenantWithCascade(tenantId, data, oldRoomId, newRoomId) {
    return cascadeService.cascadeOnTenantUpdated(this, tenantId, oldRoomId, newRoomId, data)
  }

  async deleteTenantWithCascade(tenantId, roomId) {
    return cascadeService.cascadeOnTenantDeleted(this, tenantId, roomId)
  }

  async createPaymentAutoLinked(tenantId, data) {
    const tenant = await dbService.getTenantWithRoom(tenantId)
    if (!tenant) {
      throw new Error('Tenant not found')
    }
    
    const room = tenant.room
    
    const paymentData = {
      tenant_id: tenantId,
      tenant_name: tenant.name,
      room_id: room?.id,
      room_number: room?.number || '',
      amount: data.amount || tenant.monthly_rate || room?.rent_price || 0,
      due_date: data.due_date || cascadeService.calculateDueDate(tenant.move_in_date),
      type: data.type || 'rent',
      payment_method: data.payment_method || 'cash',
      notes: data.notes || ''
    }
    
    return cascadeService.cascadeOnPaymentCreated(this, paymentData, tenant, room)
  }

  async markRoomPaidWithCascade(roomId, paymentData = {}) {
    const room = await dbService.getRoomWithTenant(roomId)
    if (!room) {
      throw new Error('Room not found')
    }
    
    const tenant = room.tenant
    
    const data = {
      amount: paymentData.amount || room.rent_price,
      payment_method: paymentData.payment_method || 'cash',
      type: 'rent'
    }
    
    return cascadeService.cascadeOnPaymentCreated(this, data, tenant, room)
  }

  async createRoomWithCascade(data) {
    return cascadeService.cascadeOnRoomCreated(this, data)
  }

  async updateRoomWithCascade(roomId, data) {
    const oldRoom = await dbService.getRoom(roomId)
    return cascadeService.cascadeOnRoomUpdated(this, roomId, oldRoom, data)
  }

  async deleteRoomWithCascade(roomId) {
    const room = await dbService.getRoom(roomId)
    return cascadeService.cascadeOnRoomDeleted(this, roomId, room)
  }

  async checkAndMarkOverduePayments() {
    return cascadeService.markOverduePayments(this)
  }

  async migrateExistingData() {
    return cascadeService.migrateExistingData(this)
  }

  async getRoomWithTenant(roomId) {
    return dbService.getRoomWithTenant(roomId)
  }

  async getTenantWithRoom(tenantId) {
    return dbService.getTenantWithRoom(tenantId)
  }

  async getPaymentsByTenant(tenantId) {
    return dbService.getPaymentsByTenant(tenantId)
  }

  async getPaymentsByRoom(roomId) {
    return dbService.getPaymentsByRoom(roomId)
  }

  async getUnpaidRooms() {
    return dbService.getUnpaidRooms()
  }

  async getOverduePayments() {
    return dbService.getOverduePayments()
  }

  async deleteAllData() {
    try {
      const results = {
        rooms: 0,
        tenants: 0,
        payments: 0,
        notifications: 0,
        activities: 0,
        maintenance: 0
      }

      const rooms = await dbService.getRooms()
      for (const room of rooms) {
        await dbService.deleteRoom(room.id)
        results.rooms++
      }

      const tenants = await dbService.getTenants()
      for (const tenant of tenants) {
        await dbService.deleteTenant(tenant.id)
        results.tenants++
      }

      const payments = await dbService.getPayments()
      for (const payment of payments) {
        await dbService.updatePayment(payment.id, { status: 'deleted' })
        results.payments++
      }

      const notifications = await dbService.getNotifications()
      for (const notif of notifications) {
        await dbService.deleteNotification(notif.id)
        results.notifications++
      }

      await cascadeService.clearActivities()
      results.activities = -1

      return {
        success: true,
        message: 'All data deleted successfully',
        results
      }
    } catch (error) {
      console.error('Error deleting all data:', error)
      throw error
    }
  }

  async getDataStats() {
    try {
      const [rooms, tenants, payments, notifications] = await Promise.all([
        dbService.getRooms(),
        dbService.getTenants(),
        dbService.getPayments(),
        dbService.getNotifications()
      ])

      return {
        rooms: rooms.length,
        tenants: tenants.length,
        payments: payments.filter(p => p.status !== 'deleted').length,
        notifications: notifications.length
      }
    } catch (error) {
      console.error('Error getting data stats:', error)
      return { rooms: 0, tenants: 0, payments: 0, notifications: 0 }
    }
  }
}

export const firebaseApi = new FirebaseApiClient()
export default firebaseApi
