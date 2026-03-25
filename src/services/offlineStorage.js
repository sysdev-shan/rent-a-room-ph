import { Capacitor } from '@capacitor/core'
import { CapacitorSQLite } from '@capacitor-community/sqlite'

const DB_NAME = 'rent_a_room.db'

class OfflineStorage {
  constructor() {
    this.db = null
    this.isInitialized = false
  }

  async init() {
    if (this.isInitialized) return

    try {
      if (Capacitor.getPlatform() === 'android' || Capacitor.getPlatform() === 'ios') {
        await CapacitorSQLite.createConnection(DB_NAME, false, 'no-encryption', 1)
        this.db = await CapacitorSQLite.openConnection(DB_NAME, false)
        await this.createTables()
        this.isInitialized = true
        console.log('Offline database initialized')
      }
    } catch (error) {
      console.error('Failed to initialize offline database:', error)
    }
  }

  async createTables() {
    if (!this.db) return

    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        email TEXT,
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
        status TEXT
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
        payment_method TEXT
      )
    `)

    await this.db.execute(`
      CREATE TABLE IF NOT EXISTS sync_queue (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action TEXT,
        table_name TEXT,
        data TEXT,
        created_at TEXT
      )
    `)
  }

  async saveRooms(rooms) {
    if (!this.db) return

    for (const room of rooms) {
      await this.db.run(
        `INSERT OR REPLACE INTO rooms (id, number, type, rent_price, status) VALUES (?, ?, ?, ?, ?)`,
        [room.id, room.number, room.type, room.rent_price, room.status]
      )
    }
  }

  async getRooms() {
    if (!this.db) return []
    const result = await this.db.query('SELECT * FROM rooms ORDER BY number ASC')
    return result.values || []
  }

  async saveTenants(tenants) {
    if (!this.db) return

    for (const tenant of tenants) {
      await this.db.run(
        `INSERT OR REPLACE INTO tenants (id, name, email, phone, room_id, move_in_date, deposit_amount, monthly_rate) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [tenant.id, tenant.name, tenant.email, tenant.phone, tenant.room_id, tenant.move_in_date, tenant.deposit_amount, tenant.monthly_rate]
      )
    }
  }

  async getTenants() {
    if (!this.db) return []
    const result = await this.db.query('SELECT * FROM tenants ORDER BY name ASC')
    return result.values || []
  }

  async savePayments(payments) {
    if (!this.db) return

    for (const payment of payments) {
      await this.db.run(
        `INSERT OR REPLACE INTO payments (id, tenant_id, room_id, amount, type, status, due_date, paid_date, payment_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [payment.id, payment.tenant_id, payment.room_id, payment.amount, payment.type, payment.status, payment.due_date, payment.paid_date, payment.payment_method]
      )
    }
  }

  async getPayments() {
    if (!this.db) return []
    const result = await this.db.query('SELECT * FROM payments ORDER BY due_date DESC')
    return result.values || []
  }

  async saveUser(user) {
    if (!this.db) return
    await this.db.run(
      `INSERT OR REPLACE INTO users (id, email, name, role, avatar) VALUES (?, ?, ?, ?, ?)`,
      [user.id, user.email, user.name, user.role, user.avatar]
    )
  }

  async getUser() {
    if (!this.db) return null
    const result = await this.db.query('SELECT * FROM users LIMIT 1')
    return result.values?.[0] || null
  }

  async addToSyncQueue(action, tableName, data) {
    if (!this.db) return
    await this.db.run(
      `INSERT INTO sync_queue (action, table_name, data, created_at) VALUES (?, ?, ?, ?)`,
      [action, tableName, JSON.stringify(data), new Date().toISOString()]
    )
  }

  async getSyncQueue() {
    if (!this.db) return []
    const result = await this.db.query('SELECT * FROM sync_queue ORDER BY created_at ASC')
    return result.values || []
  }

  async clearSyncQueue() {
    if (!this.db) return
    await this.db.run('DELETE FROM sync_queue')
  }

  async clearAll() {
    if (!this.db) return
    await this.db.run('DELETE FROM rooms')
    await this.db.run('DELETE FROM tenants')
    await this.db.run('DELETE FROM payments')
    await this.db.run('DELETE FROM users')
  }
}

export const offlineStorage = new OfflineStorage()
export default offlineStorage
