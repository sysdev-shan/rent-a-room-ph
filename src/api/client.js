const API_BASE_URL = 'http://localhost:3001/api'

class ApiClient {
  constructor() {
    this.token = localStorage.getItem('token')
  }

  setToken(token) {
    this.token = token
    if (token) {
      localStorage.setItem('token', token)
    } else {
      localStorage.removeItem('token')
    }
  }

  getToken() {
    return this.token || localStorage.getItem('token')
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    }

    const token = this.getToken()
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Request failed')
      }

      return data
    } catch (error) {
      console.error('API Error:', error)
      throw error
    }
  }

  // Auth
  async login(email, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    })
    this.setToken(data.token)
    return data
  }

  async logout() {
    try {
      await this.request('/auth/logout', { method: 'POST' })
    } finally {
      this.setToken(null)
    }
  }

  async getMe() {
    return this.request('/auth/me')
  }

  async updateProfile(data) {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(data)
    })
  }

  async changePassword(currentPassword, newPassword) {
    return this.request('/auth/change-password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword })
    })
  }

  async updateAvatar(avatar) {
    return this.request('/auth/avatar', {
      method: 'PUT',
      body: JSON.stringify({ avatar })
    })
  }

  async get(endpoint, params = {}) {
    const query = new URLSearchParams(params).toString()
    return this.request(`${endpoint}${query ? `?${query}` : ''}`)
  }

  // Rooms
  async getRooms(params = {}) {
    const query = new URLSearchParams(params).toString()
    return this.request(`/rooms${query ? `?${query}` : ''}`)
  }

  async getRoom(id) {
    return this.request(`/rooms/${id}`)
  }

  async createRoom(data) {
    return this.request('/rooms', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }

  async updateRoom(id, data) {
    return this.request(`/rooms/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    })
  }

  async deleteRoom(id) {
    return this.request(`/rooms/${id}`, { method: 'DELETE' })
  }

  async markRoomPaid(id, data) {
    return this.request(`/rooms/${id}/mark-paid`, {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }

  async getRoomStats() {
    return this.request('/rooms/stats/summary')
  }

  // Tenants
  async getTenants(params = {}) {
    const query = new URLSearchParams(params).toString()
    return this.request(`/tenants${query ? `?${query}` : ''}`)
  }

  async getTenant(id) {
    return this.request(`/tenants/${id}`)
  }

  async createTenant(data) {
    return this.request('/tenants', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }

  async updateTenant(id, data) {
    return this.request(`/tenants/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    })
  }

  async deleteTenant(id) {
    return this.request(`/tenants/${id}`, { method: 'DELETE' })
  }

  // Payments
  async getPayments(params = {}) {
    const query = new URLSearchParams(params).toString()
    return this.request(`/payments${query ? `?${query}` : ''}`)
  }

  async getPayment(id) {
    return this.request(`/payments/${id}`)
  }

  async createPayment(data) {
    return this.request('/payments', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }

  async updatePayment(id, data) {
    return this.request(`/payments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    })
  }

  async recordPayment(id, data) {
    return this.request(`/payments/${id}/record`, {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }

  async deletePayment(id) {
    return this.request(`/payments/${id}`, { method: 'DELETE' })
  }

  async getPaymentSummary() {
    return this.request('/payments/summary')
  }

  async getPaymentHistory(limit = 10) {
    return this.request(`/payments/history/recent?limit=${limit}`)
  }

  async getQuarterlyPayments() {
    return this.request('/payments/quarterly')
  }

  // Maintenance
  async getMaintenance(params = {}) {
    const query = new URLSearchParams(params).toString()
    return this.request(`/maintenance${query ? `?${query}` : ''}`)
  }

  async getMaintenanceRequest(id) {
    return this.request(`/maintenance/${id}`)
  }

  async createMaintenance(data) {
    return this.request('/maintenance', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }

  async updateMaintenance(id, data) {
    return this.request(`/maintenance/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    })
  }

  async updateMaintenanceStatus(id, status) {
    return this.request(`/maintenance/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    })
  }

  async deleteMaintenance(id) {
    return this.request(`/maintenance/${id}`, { method: 'DELETE' })
  }

  async getMaintenanceSummary() {
    return this.request('/maintenance/summary')
  }

  // Dashboard
  async getDashboardStats() {
    return this.request('/dashboard/stats')
  }

  async getOccupancyTrend(period = '6months') {
    return this.request(`/dashboard/occupancy-trend?period=${period}`)
  }

  async getRevenueMix() {
    return this.request('/dashboard/revenue-mix')
  }

  async getActivity(limit = 10) {
    return this.request(`/dashboard/activity?limit=${limit}`)
  }

  async getUnits() {
    return this.request('/dashboard/units')
  }

  // Search
  async search(query) {
    return this.request(`/search?q=${encodeURIComponent(query)}`)
  }

  // Notifications
  async getNotifications() {
    return this.request('/notifications')
  }

  async markNotificationRead(id) {
    return this.request(`/notifications/${id}/read`, { method: 'PUT' })
  }

  async markAllNotificationsRead() {
    return this.request('/notifications/read-all', { method: 'PUT' })
  }

  async deleteNotification(id) {
    return this.request(`/notifications/${id}`, { method: 'DELETE' })
  }
}

export const api = new ApiClient()
export default api
