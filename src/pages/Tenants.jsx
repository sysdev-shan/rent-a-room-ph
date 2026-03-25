import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import Input from '../components/ui/Input'
import Select from '../components/ui/Select'
import Textarea from '../components/ui/Textarea'
import EmptyState from '../components/ui/EmptyState'
import Skeleton from '../components/ui/Skeleton'
import ConfirmDialog from '../components/ui/ConfirmDialog'
import { useToast } from '../components/ui/Toast'
import { getApi } from '../api'

const Tenants = () => {
  const navigate = useNavigate()
  const { success, error } = useToast()
  const [tenants, setTenants] = useState([])
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [showFormModal, setShowFormModal] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [selectedTenant, setSelectedTenant] = useState(null)
  const [tenantPayments, setTenantPayments] = useState([])
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    room_id: '',
    move_in_date: '',
    deposit_amount: '',
    monthly_rate: '',
    emergency_contact: '',
    notes: ''
  })

  useEffect(() => {
    fetchTenants()
    fetchRooms()
  }, [])

  const fetchTenants = async () => {
    try {
      const api = getApi()
      const [tenantsData, roomsData] = await Promise.all([
        api.getTenants(),
        api.getRooms()
      ])
      
      const tenantsWithRoomNumbers = tenantsData.map(tenant => {
        if (!tenant.room_number && tenant.room_id) {
          const room = roomsData.find(r => r.id === tenant.room_id)
          return { ...tenant, room_number: room?.number || '' }
        }
        return tenant
      })
      
      setTenants(tenantsWithRoomNumbers)
    } catch (err) {
      error('Failed to load tenants')
    } finally {
      setLoading(false)
    }
  }

  const fetchRooms = async () => {
    try {
      const api = getApi()
      const data = await api.getRooms()
      setRooms(data.filter(r => r.number && (!r.status || r.status === 'vacant' || r.status === 'occupied')))
    } catch (err) {
      console.error('Failed to load rooms')
    }
  }

  const fetchTenantPayments = async (tenantId) => {
    try {
      const api = getApi()
      const data = await api.getPayments({ tenant_id: tenantId })
      setTenantPayments(data)
    } catch (err) {
      setTenantPayments([])
    }
  }

  const handleViewDetails = async (tenant) => {
    setSelectedTenant(tenant)
    await fetchTenantPayments(tenant.id)
    setShowDetailsModal(true)
  }

  const handleAddTenant = () => {
    setSelectedTenant(null)
    setFormData({
      name: '',
      email: '',
      phone: '',
      room_id: '',
      move_in_date: new Date().toISOString().split('T')[0],
      deposit_amount: '',
      monthly_rate: '',
      emergency_contact: '',
      notes: ''
    })
    setShowFormModal(true)
  }

  const handleEditTenant = () => {
    if (!selectedTenant) return
    setFormData({
      name: selectedTenant.name,
      email: selectedTenant.email || '',
      phone: selectedTenant.phone || '',
      room_id: selectedTenant.room_id || '',
      move_in_date: selectedTenant.move_in_date || '',
      deposit_amount: selectedTenant.deposit_amount || '',
      monthly_rate: selectedTenant.monthly_rate || '',
      emergency_contact: selectedTenant.emergency_contact || '',
      notes: selectedTenant.notes || ''
    })
    setShowFormModal(true)
    setShowDetailsModal(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const api = getApi()
      
      if (selectedTenant) {
        await api.updateTenantWithCascade(
          selectedTenant.id,
          formData,
          selectedTenant.room_id,
          formData.room_id
        )
        success('Tenant updated successfully')
      } else {
        await api.createTenantWithCascade(formData, formData.room_id)
        success('Tenant added successfully')
      }
      setShowFormModal(false)
      fetchTenants()
      fetchRooms()
    } catch (err) {
      error(err.message || 'Failed to save tenant')
    }
  }

  const handleDelete = async () => {
    if (!selectedTenant) return
    try {
      const api = getApi()
      await api.deleteTenantWithCascade(selectedTenant.id, selectedTenant.room_id)
      success('Tenant deleted successfully')
      setShowDeleteConfirm(false)
      setShowDetailsModal(false)
      setSelectedTenant(null)
      fetchTenants()
      fetchRooms()
    } catch (err) {
      error(err.message || 'Failed to delete tenant')
    }
  }

  const filteredTenants = tenants.filter(tenant => {
    const matchesSearch = tenant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tenant.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tenant.phone?.includes(searchQuery)
    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'active' && tenant.room_id) ||
      (statusFilter === 'inactive' && !tenant.room_id)
    return matchesSearch && matchesStatus
  })

  const getStatusBadge = (tenant) => {
    if (!tenant.room_id) return <Badge variant="warning">No Room</Badge>
    return <Badge variant="success">Active</Badge>
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton variant="text" width={150} height={32} />
          <Skeleton variant="rect" width={120} height={40} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Skeleton key={i} variant="card" height={180} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-on-surface font-headline">Tenants</h1>
          <p className="text-on-surface-variant mt-1">Manage your tenants and their information</p>
        </div>
        <Button icon="person_add" onClick={handleAddTenant}>Add Tenant</Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Input
            icon="search"
            placeholder="Search tenants..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Select
          options={[
            { value: 'all', label: 'All Status' },
            { value: 'active', label: 'Active' },
            { value: 'inactive', label: 'No Room' }
          ]}
          value={statusFilter}
          onChange={setStatusFilter}
          className="sm:w-40"
        />
      </div>

      {filteredTenants.length === 0 ? (
        <EmptyState
          icon="people"
          title="No tenants found"
          description={searchQuery ? 'Try adjusting your search terms' : 'Add your first tenant to get started'}
          action={!searchQuery ? { label: 'Add Tenant', onClick: handleAddTenant } : null}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTenants.map((tenant, index) => (
            <motion.div
              key={tenant.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card 
                className="cursor-pointer hover:shadow-ambient transition-shadow"
                onClick={() => handleViewDetails(tenant)}
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-primary-container flex items-center justify-center">
                    <span className="text-xl font-bold text-primary">
                      {tenant.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-on-surface truncate">{tenant.name}</h3>
                    <p className="text-sm text-on-surface-variant truncate">{tenant.room_number ? `Room ${tenant.room_number}` : 'No room assigned'}</p>
                    <div className="mt-2">
                      {getStatusBadge(tenant)}
                    </div>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-outline-variant/20 grid grid-cols-2 gap-2 text-sm">
                  {tenant.email && (
                    <div className="flex items-center gap-2 text-on-surface-variant">
                      <span className="material-symbols-outlined text-sm">mail</span>
                      <span className="truncate">{tenant.email}</span>
                    </div>
                  )}
                  {tenant.phone && (
                    <div className="flex items-center gap-2 text-on-surface-variant">
                      <span className="material-symbols-outlined text-sm">phone</span>
                      <span>{tenant.phone}</span>
                    </div>
                  )}
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Tenant Details"
        size="lg"
      >
        {selectedTenant && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-primary-container flex items-center justify-center">
                <span className="text-2xl font-bold text-primary">
                  {selectedTenant.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                </span>
              </div>
              <div>
                <h3 className="text-xl font-bold text-on-surface">{selectedTenant.name}</h3>
                {getStatusBadge(selectedTenant)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-on-surface-variant uppercase tracking-wider">Room</p>
                <p className="font-medium text-on-surface">{selectedTenant.room_number ? `Room ${selectedTenant.room_number}` : 'Not assigned'}</p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant uppercase tracking-wider">Monthly Rate</p>
                <p className="font-medium text-on-surface">
                  {selectedTenant.monthly_rate ? `₱${Number(selectedTenant.monthly_rate).toLocaleString()}` : '-'}
                </p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant uppercase tracking-wider">Move-in Date</p>
                <p className="font-medium text-on-surface">{selectedTenant.move_in_date || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant uppercase tracking-wider">Deposit</p>
                <p className="font-medium text-on-surface">
                  {selectedTenant.deposit_amount ? `₱${Number(selectedTenant.deposit_amount).toLocaleString()}` : '-'}
                </p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant uppercase tracking-wider">Email</p>
                <p className="font-medium text-on-surface">{selectedTenant.email || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant uppercase tracking-wider">Phone</p>
                <p className="font-medium text-on-surface">{selectedTenant.phone || '-'}</p>
              </div>
            </div>

            {selectedTenant.emergency_contact && (
              <div>
                <p className="text-xs text-on-surface-variant uppercase tracking-wider">Emergency Contact</p>
                <p className="font-medium text-on-surface">{selectedTenant.emergency_contact}</p>
              </div>
            )}

            {selectedTenant.notes && (
              <div>
                <p className="text-xs text-on-surface-variant uppercase tracking-wider">Notes</p>
                <p className="font-medium text-on-surface">{selectedTenant.notes}</p>
              </div>
            )}

            {tenantPayments.length > 0 && (
              <div>
                <h4 className="font-semibold text-on-surface mb-3">Payment History</h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {tenantPayments.slice(0, 10).map(payment => (
                    <div key={payment.id} className="flex items-center justify-between p-3 bg-surface-container-low rounded-xl">
                      <div>
                        <p className="font-medium text-on-surface">₱{Number(payment.amount).toLocaleString()}</p>
                        <p className="text-xs text-on-surface-variant">{payment.date}</p>
                      </div>
                      <Badge variant={payment.status === 'paid' ? 'success' : payment.status === 'partial' ? 'warning' : 'error'}>
                        {payment.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-4 border-t border-outline-variant/20">
              <Button variant="outline" icon="edit" onClick={handleEditTenant} className="flex-1">
                Edit
              </Button>
              <Button variant="ghost" icon="delete" onClick={() => setShowDeleteConfirm(true)} className="text-error hover:bg-error-container">
                Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={showFormModal}
        onClose={() => setShowFormModal(false)}
        title={selectedTenant ? 'Edit Tenant' : 'Add New Tenant'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Full Name"
            icon="person"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
          
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Email"
              type="email"
              icon="mail"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
            <Input
              label="Phone"
              icon="phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </div>

          <Select
            label="Room"
            icon="meeting_room"
            options={rooms.map(r => ({ value: r.id, label: `Room ${r.number}` }))}
            value={formData.room_id}
            onChange={(val) => setFormData({ ...formData, room_id: val })}
            placeholder="Select a room"
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Monthly Rate (₱)"
              type="number"
              icon="payments"
              value={formData.monthly_rate}
              onChange={(e) => setFormData({ ...formData, monthly_rate: e.target.value })}
            />
            <Input
              label="Deposit (₱)"
              type="number"
              icon="savings"
              value={formData.deposit_amount}
              onChange={(e) => setFormData({ ...formData, deposit_amount: e.target.value })}
            />
          </div>

          <Input
            label="Move-in Date"
            type="date"
            icon="calendar_today"
            value={formData.move_in_date}
            onChange={(e) => setFormData({ ...formData, move_in_date: e.target.value })}
          />

          <Input
            label="Emergency Contact"
            icon="emergency"
            value={formData.emergency_contact}
            onChange={(e) => setFormData({ ...formData, emergency_contact: e.target.value })}
          />

          <Textarea
            label="Notes"
            rows={3}
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          />

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setShowFormModal(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" className="flex-1">
              {selectedTenant ? 'Save Changes' : 'Add Tenant'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Tenant"
        message={`Are you sure you want to delete ${selectedTenant?.name}? This action cannot be undone.`}
        confirmLabel="Delete"
        danger
      />
    </div>
  )
}

export default Tenants
