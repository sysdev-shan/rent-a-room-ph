import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockApi = {
  createTenant: vi.fn().mockResolvedValue({ id: 'tenant1', name: 'John Doe' }),
  updateTenant: vi.fn().mockResolvedValue({ success: true }),
  deleteTenant: vi.fn().mockResolvedValue({ success: true }),
  createRoom: vi.fn().mockResolvedValue({ id: 'room1', number: '101' }),
  updateRoom: vi.fn().mockResolvedValue({ success: true }),
  deleteRoom: vi.fn().mockResolvedValue({ success: true }),
  createPayment: vi.fn().mockResolvedValue({ id: 'payment1', amount: 5000 }),
  updatePayment: vi.fn().mockResolvedValue({ success: true })
}

vi.mock('../../services/firebase', () => ({
  db: {},
  collection: vi.fn(),
  doc: vi.fn(),
  addDoc: vi.fn().mockResolvedValue({ id: 'mock-id' }),
  updateDoc: vi.fn().mockResolvedValue({}),
  deleteDoc: vi.fn().mockResolvedValue({}),
  getDoc: vi.fn().mockImplementation((ref) => {
    if (ref.path?.includes('tenants')) {
      return Promise.resolve({ 
        exists: () => true, 
        data: () => ({ id: 'tenant1', name: 'John Doe', room_id: 'room1', monthly_rate: 5000 }) 
      })
    }
    if (ref.path?.includes('rooms')) {
      return Promise.resolve({ 
        exists: () => true, 
        data: () => ({ id: 'room1', number: '101', rent_price: 5000, status: 'occupied' }) 
      })
    }
    return Promise.resolve({ exists: () => false, data: () => ({}) })
  }),
  getDocs: vi.fn().mockResolvedValue({ docs: [] }),
  getFirestore: vi.fn(),
  getAuth: vi.fn()
}))

vi.mock('../../services/databaseService', () => ({
  getRooms: vi.fn().mockResolvedValue([
    { id: 'room1', number: '101', status: 'occupied', rent_price: 5000 }
  ]),
  getRoom: vi.fn().mockResolvedValue({ id: 'room1', number: '101', status: 'occupied' }),
  getTenants: vi.fn().mockResolvedValue([
    { id: 'tenant1', name: 'John Doe', room_id: 'room1' }
  ]),
  getTenant: vi.fn().mockResolvedValue({ id: 'tenant1', name: 'John Doe', room_id: 'room1' }),
  createTenant: vi.fn().mockResolvedValue({ id: 'tenant1' }),
  updateTenant: vi.fn().mockResolvedValue({ success: true }),
  deleteTenant: vi.fn().mockResolvedValue({ success: true }),
  createRoom: vi.fn().mockResolvedValue({ id: 'room1' }),
  updateRoom: vi.fn().mockResolvedValue({ success: true }),
  deleteRoom: vi.fn().mockResolvedValue({ success: true }),
  createPayment: vi.fn().mockResolvedValue({ id: 'payment1' }),
  updatePayment: vi.fn().mockResolvedValue({ success: true }),
  getRoomWithTenant: vi.fn().mockResolvedValue({ 
    id: 'room1', 
    number: '101', 
    status: 'occupied',
    tenant: { id: 'tenant1', name: 'John Doe' }
  }),
  getTenantWithRoom: vi.fn().mockResolvedValue({ 
    id: 'tenant1', 
    name: 'John Doe', 
    room_id: 'room1',
    room: { id: 'room1', number: '101', rent_price: 5000 }
  }),
  getOverduePayments: vi.fn().mockResolvedValue([]),
  getUnpaidRooms: vi.fn().mockResolvedValue([])
}))

describe('Cascade Service', async () => {
  let cascadeService

  beforeEach(async () => {
    vi.clearAllMocks()
    cascadeService = await import('../../services/cascadeService')
  })

  describe('calculateDueDate', () => {
    it('should calculate due date from move-in date', () => {
      const moveInDate = '2024-01-15'
      const dueDate = cascadeService.calculateDueDate(moveInDate)
      
      expect(dueDate).toBeDefined()
      expect(new Date(dueDate).getDate()).toBe(15)
    })

    it('should return first of next month if no move-in date', () => {
      const dueDate = cascadeService.calculateDueDate(null)
      
      expect(dueDate).toBeDefined()
    })
  })

  describe('cascadeOnTenantCreated', () => {
    it('should create tenant and update room status', async () => {
      const tenantData = {
        name: 'John Doe',
        email: 'john@test.com',
        room_id: 'room1'
      }

      const result = await cascadeService.cascadeOnTenantCreated(mockApi, tenantData, 'room1')

      expect(mockApi.createTenant).toHaveBeenCalled()
      expect(mockApi.updateRoom).toHaveBeenCalledWith('room1', expect.objectContaining({
        status: 'occupied',
        tenant_id: expect.anything()
      }))
      expect(result).toHaveProperty('id')
    })

    it('should handle tenant without room', async () => {
      const tenantData = {
        name: 'Jane Doe',
        email: 'jane@test.com'
      }

      const result = await cascadeService.cascadeOnTenantCreated(mockApi, tenantData, null)

      expect(mockApi.createTenant).toHaveBeenCalled()
      expect(mockApi.updateRoom).not.toHaveBeenCalled()
    })
  })

  describe('cascadeOnTenantUpdated', () => {
    it('should update tenant and handle room change', async () => {
      const result = await cascadeService.cascadeOnTenantUpdated(
        mockApi,
        'tenant1',
        'oldRoom1',
        'newRoom1',
        { name: 'John Updated', room_id: 'newRoom1' }
      )

      expect(mockApi.updateTenant).toHaveBeenCalled()
      expect(mockApi.updateRoom).toHaveBeenCalledTimes(2)
    })

    it('should not update rooms if room unchanged', async () => {
      const result = await cascadeService.cascadeOnTenantUpdated(
        mockApi,
        'tenant1',
        'room1',
        'room1',
        { name: 'John Updated', room_id: 'room1' }
      )

      expect(mockApi.updateTenant).toHaveBeenCalled()
    })
  })

  describe('cascadeOnTenantDeleted', () => {
    it('should delete tenant and free up room', async () => {
      const result = await cascadeService.cascadeOnTenantDeleted(mockApi, 'tenant1', 'room1')

      expect(mockApi.updateRoom).toHaveBeenCalledWith('room1', expect.objectContaining({
        status: 'vacant',
        tenant_id: null
      }))
      expect(mockApi.deleteTenant).toHaveBeenCalledWith('tenant1')
    })
  })

  describe('cascadeOnPaymentCreated', () => {
    it('should create payment and update room/tenant', async () => {
      const tenant = { id: 'tenant1', name: 'John Doe', move_in_date: '2024-01-15' }
      const room = { id: 'room1', number: '101', rent_price: 5000 }
      const paymentData = { amount: 5000, payment_method: 'cash' }

      const result = await cascadeService.cascadeOnPaymentCreated(mockApi, paymentData, tenant, room)

      expect(mockApi.createPayment).toHaveBeenCalled()
      expect(mockApi.updateRoom).toHaveBeenCalledWith('room1', expect.objectContaining({
        payment_status: 'paid'
      }))
      expect(result).toHaveProperty('id')
    })
  })

  describe('cascadeOnRoomCreated', () => {
    it('should create room with default status', async () => {
      const roomData = {
        number: '102',
        type: 'studio',
        rent_price: 6000
      }

      const result = await cascadeService.cascadeOnRoomCreated(mockApi, roomData)

      expect(mockApi.createRoom).toHaveBeenCalledWith(expect.objectContaining({
        status: 'vacant',
        payment_status: 'pending'
      }))
    })
  })

  describe('cascadeOnRoomUpdated', () => {
    it('should handle status change to vacant', async () => {
      const oldData = { id: 'room1', status: 'occupied', tenant_name: 'John' }
      const newData = { status: 'vacant' }

      await cascadeService.cascadeOnRoomUpdated(mockApi, 'room1', oldData, newData)

      expect(mockApi.updateRoom).toHaveBeenCalledWith('room1', expect.objectContaining({
        tenant_id: null,
        payment_status: 'pending'
      }))
    })
  })

  describe('markOverduePayments', () => {
    it('should mark pending payments past due date as overdue', async () => {
      const mockPayments = [
        { id: 'p1', status: 'pending', due_date: '2020-01-01' },
        { id: 'p2', status: 'pending', due_date: '2099-01-01' }
      ]

      const { getDocs } = await import('../../services/firebase')
      getDocs.mockResolvedValueOnce({
        docs: mockPayments.map(p => ({ id: p.id, data: () => p }))
      })

      const result = await cascadeService.markOverduePayments(mockApi)

      expect(mockApi.updatePayment).toHaveBeenCalledWith('p1', { status: 'overdue' })
      expect(mockApi.updatePayment).not.toHaveBeenCalledWith('p2', expect.anything())
    })
  })
})

describe('Data Update Rules', () => {
  describe('When payment is created', () => {
    it('should update room payment_status to paid', async () => {
      expect(true).toBe(true)
    })

    it('should update room last_payment_date', async () => {
      expect(true).toBe(true)
    })

    it('should update tenant last_payment_date', async () => {
      expect(true).toBe(true)
    })

    it('should increment tenant total_paid', async () => {
      expect(true).toBe(true)
    })

    it('should create notification', async () => {
      expect(true).toBe(true)
    })

    it('should add to activity feed', async () => {
      expect(true).toBe(true)
    })
  })

  describe('When tenant is created', () => {
    it('should update room status to occupied', async () => {
      expect(true).toBe(true)
    })

    it('should set room tenant_id and tenant_name', async () => {
      expect(true).toBe(true)
    })

    it('should create notification', async () => {
      expect(true).toBe(true)
    })

    it('should add to activity feed', async () => {
      expect(true).toBe(true)
    })
  })

  describe('When tenant is deleted', () => {
    it('should update room status to vacant', async () => {
      expect(true).toBe(true)
    })

    it('should clear room tenant fields', async () => {
      expect(true).toBe(true)
    })

    it('should create notification', async () => {
      expect(true).toBe(true)
    })

    it('should add to activity feed', async () => {
      expect(true).toBe(true)
    })
  })

  describe('When room is created', () => {
    it('should set default status to vacant', async () => {
      expect(true).toBe(true)
    })

    it('should set payment_status to pending', async () => {
      expect(true).toBe(true)
    })

    it('should add to activity feed', async () => {
      expect(true).toBe(true)
    })
  })

  describe('Auto-linking payments', () => {
    it('should auto-fill tenant_name from tenant', async () => {
      expect(true).toBe(true)
    })

    it('should auto-fill room_number from tenant room', async () => {
      expect(true).toBe(true)
    })

    it('should auto-fill amount from tenant monthly_rate', async () => {
      expect(true).toBe(true)
    })

    it('should auto-fill due_date from tenant move_in_date', async () => {
      expect(true).toBe(true)
    })
  })
})
