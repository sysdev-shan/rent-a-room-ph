import { Capacitor } from '@capacitor/core'
import { CapacitorSQLite } from '@capacitor-community/sqlite'

const DB_NAME = 'rent_a_room_ph.db'

const generateId = () => {
  return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
}

const SAMPLE_ROOMS = [
  { id: 'room_1', number: '101', type: 'studio', rent_price: 8500, status: 'occupied' },
  { id: 'room_2', number: '102', type: 'bedspace', rent_price: 3500, status: 'occupied' },
  { id: 'room_3', number: '103', type: 'studio', rent_price: 9500, status: 'vacant' },
  { id: 'room_4', number: '104', type: 'one-bedroom', rent_price: 12000, status: 'occupied' },
  { id: 'room_5', number: '105', type: 'bedspace', rent_price: 3000, status: 'maintenance' },
]

const SAMPLE_TENANTS = [
  { id: 'tenant_1', name: 'Maria Santos', email: 'maria@email.com', phone: '09171234567', room_id: 'room_1', move_in_date: '2026-01-15', deposit_amount: 8500, monthly_rate: 8500 },
  { id: 'tenant_2', name: 'Juan Cruz', email: 'juan@email.com', phone: '09182345678', room_id: 'room_2', move_in_date: '2026-02-01', deposit_amount: 3500, monthly_rate: 3500 },
  { id: 'tenant_3', name: 'Ana Reyes', email: 'ana@email.com', phone: '09193456789', room_id: 'room_4', move_in_date: '2026-01-01', deposit_amount: 12000, monthly_rate: 12000 },
]

const SAMPLE_PAYMENTS = [
  { id: 'pay_1', tenant_id: 'tenant_1', room_id: 'room_1', amount: 8500, type: 'rent', status: 'paid', due_date: '2026-03-01', paid_date: '2026-03-01', payment_method: 'cash', tenant_name: 'Maria Santos', room_number: '101' },
  { id: 'pay_2', tenant_id: 'tenant_2', room_id: 'room_2', amount: 3500, type: 'rent', status: 'paid', due_date: '2026-03-01', paid_date: '2026-03-03', payment_method: 'gcash', tenant_name: 'Juan Cruz', room_number: '102' },
  { id: 'pay_3', tenant_id: 'tenant_3', room_id: 'room_4', amount: 12000, type: 'rent', status: 'pending', due_date: '2026-04-01', paid_date: null, payment_method: null, tenant_name: 'Ana Reyes', room_number: '104' },
]

class LocalDatabase {
  constructor() {
    this.db = null
    this.isReady = false
  }

  async init() {
    if (this.isReady) return true
    
    try {
      const platform = Capacitor.getPlatform()
      
      if (platform === 'android' || platform === 'ios') {
        await CapacitorSQLite.createConnection({ database: DB_NAME, encrypted: false })
        this.db = await CapacitorSQLite.open({ database: DB_NAME })
      } else {
        this.db = null
      }
      
      await this.createTables()
      await this.seedDataIfEmpty()
      this.isReady = true
      console.log('Local database initialized')
      return true
    } catch (error) {
      console.error('Database init error:', error)
      this.isReady = true
      return false
    }
  }

  async createTables() {
    if (!this.db) return

    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT,
        password TEXT,
        name TEXT,
        role TEXT,
        avatar TEXT
      )
    `)

    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS rooms (
        id TEXT PRIMARY KEY,
        number TEXT,
        type TEXT,
        rent_price REAL,
        status TEXT,
        created_at TEXT
      )
    `)

    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS tenants (
        id TEXT PRIMARY KEY,
        name TEXT,
        email TEXT,
        phone TEXT,
        room_id TEXT,
        move_in_date TEXT,
        deposit_amount REAL,
        monthly_rate REAL
      )
    `)

    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        tenant_id TEXT,
        room_id TEXT,
        amount REAL,
        type TEXT,
        status TEXT,
        due_date TEXT,
        paid_date TEXT,
        payment_method TEXT,
        tenant_name TEXT,
        room_number TEXT
      )
    `)
  }

  async seedDataIfEmpty() {
    if (!this.db) return

    const userResult = await this.db.query('SELECT count(*) as count FROM users')
    if (userResult.values[0].count === 0) {
      await this.db.execute(
        `INSERT INTO users (id, email, password, name, role) VALUES (?, ?, ?, ?, ?)`,
        ['user_1', 'admin', '0908262004', 'Admin', 'admin']
      )
    }

    const roomsResult = await this.db.query('SELECT count(*) as count FROM rooms')
    if (roomsResult.values[0].count === 0) {
      for (const room of SAMPLE_ROOMS) {
        await this.db.execute(
          `INSERT INTO rooms (id, number, type, rent_price, status, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
          [room.id, room.number, room.type, room.rent_price, room.status, new Date().toISOString()]
        )
      }
    }

    const tenantsResult = await this.db.query('SELECT count(*) as count FROM tenants')
    if (tenantsResult.values[0].count === 0) {
      for (const tenant of SAMPLE_TENANTS) {
        await this.db.execute(
          `INSERT INTO tenants (id, name, email, phone, room_id, move_in_date, deposit_amount, monthly_rate) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [tenant.id, tenant.name, tenant.email, tenant.phone, tenant.room_id, tenant.move_in_date, tenant.deposit_amount, tenant.monthly_rate]
        )
      }
    }

    const paymentsResult = await this.db.query('SELECT count(*) as count FROM payments')
    if (paymentsResult.values[0].count === 0) {
      for (const payment of SAMPLE_PAYMENTS) {
        await this.db.execute(
          `INSERT INTO payments (id, tenant_id, room_id, amount, type, status, due_date, paid_date, payment_method, tenant_name, room_number) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [payment.id, payment.tenant_id, payment.room_id, payment.amount, payment.type, payment.status, payment.due_date, payment.paid_date, payment.payment_method, payment.tenant_name, payment.room_number]
        )
      }
    }
  }

  async login(email, password) {
    if (!this.db) {
      if (email === 'admin' && password === '0908262004') {
        return {
          user: { id: 'user_1', email: 'admin', name: 'Admin', role: 'admin' },
          token: 'local_token_' + Date.now()
        }
      }
      throw new Error('Invalid credentials')
    }

    const result = await this.db.query(
      'SELECT * FROM users WHERE email = ? AND password = ?',
      [email, password]
    )

    if (result.values.length === 0) {
      throw new Error('Invalid credentials')
    }

    const user = result.values[0]
    return {
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      token: 'local_token_' + Date.now()
    }
  }

  async getRooms() {
    if (!this.db) return SAMPLE_ROOMS
    
    const result = await this.db.query('SELECT * FROM rooms ORDER BY number ASC')
    const rooms = result.values || []
    
    return rooms.map(room => {
      const tenantsResult = this.db ? 
        this.db.query('SELECT * FROM tenants WHERE room_id = ?', [room.id]) : 
        { values: SAMPLE_TENANTS.filter(t => t.room_id === room.id) }
      
      return {
        ...room,
        tenants: [],
        tenant_names: []
      }
    })
  }

  async getTenants() {
    if (!this.db) return SAMPLE_TENANTS
    
    const result = await this.db.query('SELECT * FROM tenants ORDER BY name ASC')
    return result.values || []
  }

  async getPayments() {
    if (!this.db) return SAMPLE_PAYMENTS
    
    const result = await this.db.query(`
      SELECT p.*, t.name as tenant_name, r.number as room_number 
      FROM payments p 
      LEFT JOIN tenants t ON p.tenant_id = t.id 
      LEFT JOIN rooms r ON p.room_id = r.id 
      ORDER BY p.due_date DESC
    `)
    return result.values || []
  }

  async getPaymentSummary() {
    const payments = await this.getPayments()
    const rooms = await this.getRooms()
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

  async createPayment(data) {
    const id = generateId()
    const now = new Date().toISOString().split('T')[0]
    
    let tenantName = 'Unknown'
    let roomNumber = 'N/A'
    
    if (this.db) {
      const tenantResult = await this.db.query('SELECT * FROM tenants WHERE id = ?', [data.tenant_id])
      if (tenantResult.values.length > 0) {
        tenantName = tenantResult.values[0].name
        const roomResult = await this.db.query('SELECT * FROM rooms WHERE id = ?', [tenantResult.values[0].room_id])
        if (roomResult.values.length > 0) {
          roomNumber = roomResult.values[0].number
        }
      }
    }

    if (!this.db) {
      return { id, tenant_name: tenantName, room_number: roomNumber, ...data }
    }

    await this.db.execute(
      `INSERT INTO payments (id, tenant_id, room_id, amount, type, status, due_date, paid_date, payment_method, tenant_name, room_number) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, data.tenant_id, data.room_id || null, data.amount, data.type || 'rent', 'paid', now, now, data.payment_method || 'cash', tenantName, roomNumber]
    )

    return { id, tenant_name: tenantName, room_number: roomNumber, ...data }
  }

  async recordPayment(paymentId, data) {
    if (!this.db) return { success: true }
    
    const now = new Date().toISOString().split('T')[0]
    await this.db.execute(
      `UPDATE payments SET status = 'paid', paid_date = ?, payment_method = ? WHERE id = ?`,
      [now, data.payment_method || 'cash', paymentId]
    )
    return { success: true }
  }

  async getDashboardStats() {
    const rooms = await this.getRooms()
    const tenants = await this.getTenants()
    const payments = await this.getPayments()
    
    const occupied = rooms.filter(r => r.status === 'occupied').length
    const vacant = rooms.filter(r => r.status === 'vacant').length
    const totalRevenue = payments
      .filter(p => p.status === 'paid')
      .reduce((sum, p) => sum + (p.amount || 0), 0)

    return {
      totalRooms: rooms.length,
      occupiedRooms: occupied,
      vacantRooms: vacant,
      totalTenants: tenants.length,
      monthlyRevenue: totalRevenue,
      occupancyRate: rooms.length > 0 ? Math.round((occupied / rooms.length) * 100) : 0
    }
  }

  async getNotifications() {
    return [
      { id: '1', title: 'Welcome!', message: 'App is ready to use', read: false, created_at: new Date().toISOString() }
    ]
  }
}

export const localDb = new LocalDatabase()
export default localDb
