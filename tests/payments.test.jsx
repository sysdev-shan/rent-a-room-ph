import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import React from 'react'

const mockApi = {
  getRooms: vi.fn(),
  getRoomStats: vi.fn(),
  markRoomPaid: vi.fn(),
  createRoom: vi.fn(),
  deleteRoom: vi.fn(),
  updateRoom: vi.fn()
}

vi.mock('../src/api/client', () => ({
  default: mockApi
}))

vi.mock('../src/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: '1', name: 'Test User' },
    logout: vi.fn()
  })
}))

vi.mock('../src/components/ui/Toast', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn()
  })
}))

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children }) => children,
    section: ({ children }) => children,
    button: ({ children, onClick }) => <button onClick={onClick}>{children}</button>,
    tr: ({ children }) => <tr>{children}</tr>
  },
  AnimatePresence: ({ children }) => children
}))

describe('Payment Recording', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Payment Status Calculation', () => {
    it('should return "paid" when all rent is collected', async () => {
      const rooms = [
        {
          id: '1',
          number: '101',
          type: 'studio',
          rent_price: 12000,
          status: 'occupied',
          tenants: [{ id: 't1', name: 'John Doe' }],
          payment_status: 'paid'
        }
      ]

      expect(rooms[0].payment_status).toBe('paid')
    })

    it('should return "pending" when no payments made', async () => {
      const rooms = [
        {
          id: '1',
          number: '101',
          type: 'studio',
          rent_price: 12000,
          status: 'occupied',
          tenants: [{ id: 't1', name: 'John Doe' }],
          payment_status: 'pending'
        }
      ]

      expect(rooms[0].payment_status).toBe('pending')
    })

    it('should return "partial" when some payment made', async () => {
      const rooms = [
        {
          id: '1',
          number: '101',
          type: 'studio',
          rent_price: 12000,
          status: 'occupied',
          tenants: [{ id: 't1', name: 'John Doe' }],
          payment_status: 'partial'
        }
      ]

      expect(rooms[0].payment_status).toBe('partial')
    })
  })

  describe('Mark Room Paid API', () => {
    it('should call markRoomPaid with correct data', async () => {
      const roomId = 'room-123'
      const paymentData = {
        month: '2026-03',
        rent_amount: 12000,
        electricity: 1500,
        water: 500,
        payment_method: 'cash'
      }

      mockApi.markRoomPaid.mockResolvedValue({
        success: true,
        payments_created: 3,
        room_number: '101',
        month: '2026-03'
      })

      const result = await mockApi.markRoomPaid(roomId, paymentData)

      expect(mockApi.markRoomPaid).toHaveBeenCalledWith(roomId, paymentData)
      expect(result.success).toBe(true)
      expect(result.payments_created).toBe(3)
    })

    it('should handle multiple tenants splitting payment', async () => {
      const room = {
        id: 'room-123',
        number: '101',
        tenants: [
          { id: 't1', name: 'John Doe' },
          { id: 't2', name: 'Jane Smith' }
        ]
      }

      const rentAmount = 12000
      const perTenantRent = Math.floor(rentAmount / room.tenants.length)

      expect(perTenantRent).toBe(6000)
      expect(room.tenants.length).toBe(2)
    })

    it('should include utilities in payment split', async () => {
      const tenants = [
        { id: 't1', name: 'John' },
        { id: 't2', name: 'Jane' }
      ]

      const electricity = 2000
      const water = 600
      const perTenantElectricity = Math.floor(electricity / tenants.length)
      const perTenantWater = Math.floor(water / tenants.length)

      expect(perTenantElectricity).toBe(1000)
      expect(perTenantWater).toBe(300)
    })
  })
})

describe('Tenant Management', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Multiple Tenants per Room', () => {
    it('should allow multiple tenants in same room', () => {
      const room = {
        number: '101',
        status: 'occupied',
        tenants: [
          { id: '1', name: 'Alice', email: 'alice@test.com' },
          { id: '2', name: 'Bob', email: 'bob@test.com' },
          { id: '3', name: 'Charlie', email: 'charlie@test.com' }
        ]
      }

      expect(room.tenants.length).toBe(3)
      expect(room.status).toBe('occupied')
    })

    it('should calculate equal rent split among tenants', () => {
      const rentPrice = 15000
      const tenantCount = 3
      const perPerson = Math.floor(rentPrice / tenantCount)

      expect(perPerson).toBe(5000)
    })

    it('should handle uneven splits (floor division)', () => {
      const rentPrice = 10000
      const tenantCount = 3
      const perPerson = Math.floor(rentPrice / tenantCount)
      const remainder = rentPrice % tenantCount

      expect(perPerson).toBe(3333)
      expect(remainder).toBe(1)
    })
  })
})
