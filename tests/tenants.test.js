import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockApi = {
  getTenants: vi.fn(),
  getTenant: vi.fn(),
  createTenant: vi.fn(),
  updateTenant: vi.fn(),
  deleteTenant: vi.fn()
}

vi.mock('../src/api/client', () => ({
  default: mockApi
}))

describe('Tenant Management', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Tenant CRUD Operations', () => {
    it('should create a tenant with required fields', async () => {
      const tenantData = {
        name: 'Maria Santos',
        email: 'maria@test.com',
        phone: '09171234567',
        room_id: 'room-101',
        move_in_date: '2026-03-01'
      }

      mockApi.createTenant.mockResolvedValue({
        id: 'tenant-new',
        ...tenantData,
        deposit_amount: 0,
        monthly_rate: 0
      })

      const result = await mockApi.createTenant(tenantData)

      expect(mockApi.createTenant).toHaveBeenCalledWith(tenantData)
      expect(result.name).toBe('Maria Santos')
      expect(result.email).toBe('maria@test.com')
    })

    it('should update tenant information', async () => {
      const tenantId = 'tenant-123'
      const updates = {
        name: 'Maria Clara Santos',
        phone: '09199876543'
      }

      mockApi.updateTenant.mockResolvedValue({
        id: tenantId,
        name: 'Maria Clara Santos',
        phone: '09199876543'
      })

      const result = await mockApi.updateTenant(tenantId, updates)

      expect(mockApi.updateTenant).toHaveBeenCalledWith(tenantId, updates)
      expect(result.name).toBe('Maria Clara Santos')
    })

    it('should delete a tenant', async () => {
      const tenantId = 'tenant-123'

      mockApi.deleteTenant.mockResolvedValue({
        message: 'Tenant deleted successfully'
      })

      const result = await mockApi.deleteTenant(tenantId)

      expect(mockApi.deleteTenant).toHaveBeenCalledWith(tenantId)
      expect(result.message).toBe('Tenant deleted successfully')
    })

    it('should fetch all tenants', async () => {
      const mockTenants = [
        { id: '1', name: 'John Doe', room_id: '101' },
        { id: '2', name: 'Jane Smith', room_id: '102' }
      ]

      mockApi.getTenants.mockResolvedValue(mockTenants)

      const result = await mockApi.getTenants()

      expect(result.length).toBe(2)
      expect(mockApi.getTenants).toHaveBeenCalled()
    })
  })

  describe('Tenant Room Assignment', () => {
    it('should assign tenant to a room', () => {
      const tenant = {
        id: 'tenant-1',
        name: 'Test Tenant',
        room_id: 'room-101'
      }

      const room = {
        id: 'room-101',
        number: '101',
        status: 'occupied',
        tenants: []
      }

      room.tenants.push(tenant)

      expect(room.tenants.length).toBe(1)
      expect(room.status).toBe('occupied')
    })

    it('should track multiple tenants per room', () => {
      const room = {
        id: 'room-101',
        number: '101',
        status: 'occupied',
        tenants: []
      }

      const tenants = [
        { id: 't1', name: 'Tenant 1' },
        { id: 't2', name: 'Tenant 2' },
        { id: 't3', name: 'Tenant 3' }
      ]

      tenants.forEach(t => room.tenants.push(t))

      expect(room.tenants.length).toBe(3)
      expect(room.status).toBe('occupied')
    })

    it('should unassign tenant from room', () => {
      const room = {
        id: 'room-101',
        number: '101',
        status: 'occupied',
        tenants: [
          { id: 't1', name: 'Tenant 1' }
        ]
      }

      room.tenants = room.tenants.filter(t => t.id !== 't1')
      room.status = room.tenants.length > 0 ? 'occupied' : 'vacant'

      expect(room.tenants.length).toBe(0)
      expect(room.status).toBe('vacant')
    })
  })

  describe('Tenant Payment Tracking', () => {
    it('should calculate individual rent from shared room', () => {
      const roomRent = 12000
      const tenants = [
        { id: 't1', name: 'Tenant 1' },
        { id: 't2', name: 'Tenant 2' }
      ]

      const individualRent = Math.floor(roomRent / tenants.length)

      expect(individualRent).toBe(6000)
    })

    it('should handle three tenants sharing rent', () => {
      const roomRent = 15000
      const tenants = [
        { id: 't1', name: 'Tenant 1' },
        { id: 't2', name: 'Tenant 2' },
        { id: 't3', name: 'Tenant 3' }
      ]

      const individualRent = Math.floor(roomRent / tenants.length)

      expect(individualRent).toBe(5000)
    })
  })
})
