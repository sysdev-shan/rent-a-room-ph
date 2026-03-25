import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockFirestoreData = {
  rooms: [
    { id: 'room1', number: '101', type: 'studio', rent_price: 5000, status: 'vacant' },
    { id: 'room2', number: '102', type: '1bedroom', rent_price: 8000, status: 'occupied', tenant_name: 'John Doe', tenant_id: 'tenant1' }
  ],
  tenants: [
    { id: 'tenant1', name: 'John Doe', room_id: 'room2', room_number: '102', email: 'john@test.com' },
    { id: 'tenant2', name: 'Jane Smith', room_id: '', room_number: '', email: 'jane@test.com' }
  ],
  payments: [
    { id: 'payment1', tenant_id: 'tenant1', room_id: 'room2', amount: 8000, status: 'paid', paid_date: '2024-01-15' },
    { id: 'payment2', tenant_id: 'tenant2', room_id: '', amount: 5000, status: 'pending' }
  ],
  notifications: [
    { id: 'notif1', title: 'Payment received', type: 'payment', read: false }
  ]
}

vi.mock('../../services/firebase', () => ({
  db: {},
  auth: { currentUser: { uid: 'test-user', email: 'test@test.com' } },
  collection: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  addDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  getFirestore: vi.fn(),
  getAuth: vi.fn()
}))

vi.mock('../../services/databaseService', () => ({
  getRooms: vi.fn().mockResolvedValue(mockFirestoreData.rooms),
  getRoom: vi.fn().mockImplementation((id) => 
    Promise.resolve(mockFirestoreData.rooms.find(r => r.id === id) || null)
  ),
  createRoom: vi.fn().mockImplementation((data) => 
    Promise.resolve({ id: 'new-room-id', ...data })
  ),
  updateRoom: vi.fn().mockResolvedValue({ success: true }),
  deleteRoom: vi.fn().mockResolvedValue({ success: true }),
  getTenants: vi.fn().mockResolvedValue(mockFirestoreData.tenants),
  getTenant: vi.fn().mockImplementation((id) => 
    Promise.resolve(mockFirestoreData.tenants.find(t => t.id === id) || null)
  ),
  createTenant: vi.fn().mockImplementation((data) => 
    Promise.resolve({ id: 'new-tenant-id', ...data })
  ),
  updateTenant: vi.fn().mockResolvedValue({ success: true }),
  deleteTenant: vi.fn().mockResolvedValue({ success: true }),
  getPayments: vi.fn().mockResolvedValue(mockFirestoreData.payments),
  createPayment: vi.fn().mockImplementation((data) => 
    Promise.resolve({ id: 'new-payment-id', ...data })
  ),
  updatePayment: vi.fn().mockResolvedValue({ success: true }),
  recordPayment: vi.fn().mockResolvedValue({ success: true }),
  getNotifications: vi.fn().mockResolvedValue(mockFirestoreData.notifications),
  createNotification: vi.fn().mockImplementation((data) => 
    Promise.resolve({ id: 'new-notif-id', ...data })
  ),
  markNotificationRead: vi.fn().mockResolvedValue({ success: true }),
  markAllNotificationsRead: vi.fn().mockResolvedValue({ success: true }),
  deleteNotification: vi.fn().mockResolvedValue({ success: true }),
  getDashboardStats: vi.fn().mockResolvedValue({
    rooms: { total: 2, occupancyRate: 50, vacant: 1 },
    tenants: { total: 2, newThisMonth: 0 },
    payments: { pendingBills: 1, totalCollected: 8000 },
    maintenance: { active: 0 },
    monthlyRevenue: 8000
  }),
  getUserProfile: vi.fn().mockResolvedValue({ avatar: null, name: 'Admin' }),
  saveUserProfile: vi.fn().mockResolvedValue({ success: true }),
  updateUserAvatar: vi.fn().mockResolvedValue({ success: true }),
  updateUserProfile: vi.fn().mockResolvedValue({ success: true })
}))

vi.mock('../../services/authService', () => ({
  loginWithFirebase: vi.fn().mockResolvedValue({
    user: { id: 'test-user', email: 'admin@rentaroom.ph', name: 'Admin', role: 'admin' },
    token: 'test-token'
  }),
  logoutFromFirebase: vi.fn().mockResolvedValue({ success: true }),
  onAuthChange: vi.fn(),
  updateUserProfile: vi.fn().mockResolvedValue({ success: true }),
  updatePassword: vi.fn(),
  reauthenticateWithCredential: vi.fn(),
  EmailAuthProvider: { credential: vi.fn() }
}))

describe('Firebase API Client', () => {
  let firebaseApi

  beforeEach(async () => {
    vi.clearAllMocks()
    const module = await import('../../api/firebaseClient')
    firebaseApi = module.firebaseApi
  })

  describe('Authentication', () => {
    it('should login with email and password', async () => {
      const result = await firebaseApi.login('admin@rentaroom.ph', 'password123')
      
      expect(result).toHaveProperty('user')
      expect(result).toHaveProperty('token')
      expect(firebaseApi.getToken()).toBe('test-token')
    })

    it('should logout and clear token', async () => {
      firebaseApi.setToken('test-token')
      firebaseApi.setUser({ id: 'test' })
      
      await firebaseApi.logout()
      
      expect(firebaseApi.getToken()).toBeNull()
      expect(firebaseApi.getUser()).toBeNull()
    })

    it('should get current user', async () => {
      firebaseApi.setUser({ id: 'test', name: 'Test' })
      const user = await firebaseApi.getMe()
      
      expect(user).toHaveProperty('name', 'Test')
    })
  })

  describe('Rooms CRUD', () => {
    it('should fetch all rooms', async () => {
      const rooms = await firebaseApi.getRooms()
      
      expect(rooms).toHaveLength(2)
      expect(rooms[0]).toHaveProperty('number', '101')
    })

    it('should fetch a single room', async () => {
      const room = await firebaseApi.getRoom('room1')
      
      expect(room).toHaveProperty('number', '101')
      expect(room).toHaveProperty('status', 'vacant')
    })

    it('should create a new room', async () => {
      const newRoom = {
        number: '103',
        type: 'studio',
        rent_price: 6000,
        status: 'vacant'
      }
      
      const result = await firebaseApi.createRoom(newRoom)
      
      expect(result).toHaveProperty('id', 'new-room-id')
      expect(result).toHaveProperty('number', '103')
    })

    it('should update a room', async () => {
      const result = await firebaseApi.updateRoom('room1', { status: 'occupied' })
      
      expect(result).toHaveProperty('success', true)
    })

    it('should delete a room', async () => {
      const result = await firebaseApi.deleteRoom('room1')
      
      expect(result).toHaveProperty('success', true)
    })

    it('should filter rooms by status', async () => {
      const vacantRooms = await firebaseApi.getRooms({ status: 'vacant' })
      
      expect(vacantRooms).toHaveLength(1)
      expect(vacantRooms[0]).toHaveProperty('status', 'vacant')
    })
  })

  describe('Tenants CRUD', () => {
    it('should fetch all tenants', async () => {
      const tenants = await firebaseApi.getTenants()
      
      expect(tenants).toHaveLength(2)
    })

    it('should fetch a single tenant', async () => {
      const tenant = await firebaseApi.getTenant('tenant1')
      
      expect(tenant).toHaveProperty('name', 'John Doe')
      expect(tenant).toHaveProperty('room_number', '102')
    })

    it('should create a new tenant', async () => {
      const newTenant = {
        name: 'Bob Wilson',
        email: 'bob@test.com',
        room_id: 'room1',
        room_number: '101'
      }
      
      const result = await firebaseApi.createTenant(newTenant)
      
      expect(result).toHaveProperty('id', 'new-tenant-id')
      expect(result).toHaveProperty('name', 'Bob Wilson')
    })

    it('should update a tenant', async () => {
      const result = await firebaseApi.updateTenant('tenant2', { name: 'Jane Updated' })
      
      expect(result).toHaveProperty('success', true)
    })

    it('should delete a tenant', async () => {
      const result = await firebaseApi.deleteTenant('tenant2')
      
      expect(result).toHaveProperty('success', true)
    })

    it('should fetch vacant units', async () => {
      const units = await firebaseApi.getUnits()
      
      expect(units.length).toBeGreaterThan(0)
      expect(units[0]).toHaveProperty('status', 'vacant')
    })
  })

  describe('Payments CRUD', () => {
    it('should fetch all payments', async () => {
      const payments = await firebaseApi.getPayments()
      
      expect(payments).toHaveLength(2)
    })

    it('should create a payment', async () => {
      const newPayment = {
        tenant_id: 'tenant1',
        room_id: 'room2',
        amount: 8000,
        status: 'paid'
      }
      
      const result = await firebaseApi.createPayment(newPayment)
      
      expect(result).toHaveProperty('id', 'new-payment-id')
    })

    it('should record a payment', async () => {
      const result = await firebaseApi.recordPayment('payment2', { payment_method: 'cash' })
      
      expect(result).toHaveProperty('success', true)
    })

    it('should get payment summary', async () => {
      const summary = await firebaseApi.getPaymentSummary()
      
      expect(summary).toHaveProperty('totalCollected')
      expect(summary).toHaveProperty('outstanding')
      expect(summary).toHaveProperty('collectionRate')
    })

    it('should get payment history', async () => {
      const history = await firebaseApi.getPaymentHistory(5)
      
      expect(history.length).toBeGreaterThan(0)
      expect(history[0]).toHaveProperty('status', 'paid')
    })
  })

  describe('Notifications CRUD', () => {
    it('should fetch all notifications', async () => {
      const notifications = await firebaseApi.getNotifications()
      
      expect(notifications).toHaveLength(1)
    })

    it('should mark notification as read', async () => {
      const result = await firebaseApi.markNotificationRead('notif1')
      
      expect(result).toHaveProperty('success', true)
    })

    it('should mark all notifications as read', async () => {
      const result = await firebaseApi.markAllNotificationsRead()
      
      expect(result).toHaveProperty('success', true)
    })

    it('should delete a notification', async () => {
      const result = await firebaseApi.deleteNotification('notif1')
      
      expect(result).toHaveProperty('success', true)
    })
  })

  describe('Dashboard', () => {
    it('should get dashboard stats', async () => {
      const stats = await firebaseApi.getDashboardStats()
      
      expect(stats).toHaveProperty('rooms')
      expect(stats).toHaveProperty('tenants')
      expect(stats).toHaveProperty('payments')
      expect(stats.rooms).toHaveProperty('total', 2)
    })

    it('should get room stats', async () => {
      const stats = await firebaseApi.getRoomStats()
      
      expect(stats).toHaveProperty('total', 2)
      expect(stats).toHaveProperty('occupied', 1)
      expect(stats).toHaveProperty('vacant', 1)
      expect(stats).toHaveProperty('occupancyRate', 50)
    })

    it('should get occupancy trend', async () => {
      const trend = await firebaseApi.getOccupancyTrend('6months')
      
      expect(trend.length).toBe(6)
      expect(trend[0]).toHaveProperty('month')
      expect(trend[0]).toHaveProperty('value')
    })

    it('should get activity feed', async () => {
      const activity = await firebaseApi.getActivity(10)
      
      expect(activity.length).toBeGreaterThan(0)
      expect(activity[0]).toHaveProperty('id')
      expect(activity[0]).toHaveProperty('title')
    })
  })

  describe('User Profile', () => {
    it('should get user profile', async () => {
      const profile = await firebaseApi.getUserProfile()
      
      expect(profile).toHaveProperty('name')
    })

    it('should update user avatar', async () => {
      firebaseApi.setToken('test-token')
      const result = await firebaseApi.updateAvatar('data:image/png;base64,...')
      
      expect(result).toHaveProperty('avatar')
    })

    it('should update user profile', async () => {
      firebaseApi.setToken('test-token')
      const result = await firebaseApi.updateUserProfile({ name: 'New Name', phone: '123' })
      
      expect(result).toHaveProperty('name', 'New Name')
    })
  })

  describe('Search', () => {
    it('should search rooms and tenants', async () => {
      const results = await firebaseApi.search('John')
      
      expect(results).toHaveProperty('rooms')
      expect(results).toHaveProperty('tenants')
      expect(results.tenants.length).toBe(1)
      expect(results.tenants[0].name).toContain('John')
    })
  })
})

describe('Data Integrity', () => {
  it('should correctly link tenant to room', () => {
    const tenant = mockFirestoreData.tenants[0]
    const room = mockFirestoreData.rooms.find(r => r.id === tenant.room_id)
    
    expect(tenant.room_number).toBe(room.number)
    expect(room.tenant_name).toBe(tenant.name)
  })

  it('should have correct payment amounts', () => {
    const tenant = mockFirestoreData.tenants[0]
    const room = mockFirestoreData.rooms.find(r => r.id === tenant.room_id)
    const payment = mockFirestoreData.payments.find(p => p.tenant_id === tenant.id)
    
    expect(payment.amount).toBe(room.rent_price)
  })

  it('should calculate stats correctly', () => {
    const totalRooms = mockFirestoreData.rooms.length
    const occupiedRooms = mockFirestoreData.rooms.filter(r => r.status === 'occupied').length
    const occupancyRate = Math.round((occupiedRooms / totalRooms) * 100)
    
    expect(totalRooms).toBe(2)
    expect(occupiedRooms).toBe(1)
    expect(occupancyRate).toBe(50)
  })
})
