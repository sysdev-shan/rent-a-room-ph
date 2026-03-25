import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import Input from '../components/ui/Input'
import Select from '../components/ui/Select'
import CountUp from '../components/ui/CountUp'
import MarkPaidModal from '../components/ui/MarkPaidModal'
import { useToast } from '../components/ui/Toast'
import { getApi } from '../api'

const filterOptions = ['All', 'occupied', 'vacant', 'maintenance']

const roomTypes = [
  { value: 'studio', label: 'Studio' },
  { value: 'shared', label: 'Shared' },
  { value: 'loft', label: 'Loft' },
  { value: 'premium', label: 'Premium' },
  { value: 'penthouse', label: 'Penthouse' }
]

const Rooms = () => {
  const { success, error } = useToast()
  const [rooms, setRooms] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState('All')
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [viewMode, setViewMode] = useState('list')
  const [formData, setFormData] = useState({ number: '', type: 'studio', rent_price: '' })
  const [editFormData, setEditFormData] = useState({ number: '', type: 'studio', rent_price: '', status: '' })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [editFormError, setEditFormError] = useState('')
  const [markPaidModal, setMarkPaidModal] = useState({ isOpen: false, room: null })
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

  useEffect(() => {
    loadRooms()
    loadStats()
  }, [activeFilter])

  const loadRooms = async () => {
    try {
      setLoading(true)
      const api = getApi()
      const filter = activeFilter === 'All' ? {} : { status: activeFilter }
      const data = await api.getRooms(filter)
      setRooms(data)
    } catch (error) {
      console.error('Failed to load rooms:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadStats = async () => {
    try {
      const api = getApi()
      const data = await api.getRoomStats()
      setStats(data)
    } catch (error) {
      console.error('Failed to load stats:', error)
    }
  }

  const handleAddRoom = async (e) => {
    e.preventDefault()
    setFormError('')
    
    if (!formData.number.trim()) {
      setFormError('Room number is required')
      return
    }
    if (!formData.rent_price || formData.rent_price <= 0) {
      setFormError('Please enter a valid rent price')
      return
    }
    
    try {
      setSaving(true)
      const api = getApi()
      await api.createRoomWithCascade({
        number: formData.number.trim(),
        type: formData.type,
        rent_price: parseFloat(formData.rent_price),
        status: 'vacant'
      })
      success('Room added successfully')
      setFormData({ number: '', type: 'studio', rent_price: '' })
      setIsAddModalOpen(false)
      loadRooms()
      loadStats()
    } catch (err) {
      error(err.response?.data?.error || 'Failed to add room')
    } finally {
      setSaving(false)
    }
  }

  const handleEditRoom = (room) => {
    setSelectedRoom(room)
    setEditFormData({
      number: room.number || '',
      type: room.type || 'studio',
      rent_price: room.rent_price || '',
      status: room.status || 'vacant'
    })
    setEditFormError('')
    setIsEditModalOpen(true)
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    setEditFormError('')
    
    if (!editFormData.number.trim()) {
      setEditFormError('Room number is required')
      return
    }
    if (!editFormData.rent_price || editFormData.rent_price <= 0) {
      setEditFormError('Please enter a valid rent price')
      return
    }
    
    try {
      setSaving(true)
      const api = getApi()
      await api.updateRoomWithCascade(selectedRoom.id, {
        number: editFormData.number.trim(),
        type: editFormData.type,
        rent_price: parseFloat(editFormData.rent_price),
        status: editFormData.status
      })
      success('Room updated successfully')
      setIsEditModalOpen(false)
      loadRooms()
      loadStats()
    } catch (err) {
      error(err.message || 'Failed to update room')
    } finally {
      setSaving(false)
    }
  }

  const handleMarkPaid = async (paymentData) => {
    try {
      const api = getApi()
      const result = await api.markRoomPaidWithCascade(markPaidModal.room.id, paymentData)
      
      // Show success message with details
      const message = result.payments_created 
        ? `${result.payments_created} payment(s) recorded for ${result.room_number}`
        : 'Room marked as paid'
      success(message)
      
      loadRooms()
    } catch (err) {
      error(err.response?.data?.error || err.message || 'Failed to mark room as paid')
      throw err
    }
  }

  const getStatusBadge = (status) => {
    if (!status) return <Badge variant="outline">Unknown</Badge>
    const variants = {
      occupied: 'primary',
      vacant: 'outline',
      maintenance: 'tertiary'
    }
    return (
      <Badge variant={variants[status] || 'outline'} pulse={status === 'occupied'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  const getPaymentStatusBadge = (status) => {
    if (!status) return null
    const configs = {
      paid: { variant: 'success', label: 'Paid', icon: 'check_circle' },
      partial: { variant: 'warning', label: 'Partial', icon: 'hourglass_empty' },
      pending: { variant: 'error', label: 'Pending', icon: 'schedule' }
    }
    const config = configs[status]
    return (
      <Badge variant={config.variant} className="text-xs">
        <span className="material-symbols-outlined text-xs mr-1">{config.icon}</span>
        {config.label}
      </Badge>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-8"
    >
      {/* Header */}
      <motion.section
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col lg:flex-row lg:justify-between lg:items-end gap-4"
      >
        <div>
          <h2 className="text-3xl lg:text-4xl font-extrabold font-headline text-on-surface tracking-tight">
            Room Management
          </h2>
          <p className="text-tertiary font-medium mt-1">
            Manage your unit inventory and tenant assignments
          </p>
        </div>
        <Button 
          variant="primary" 
          icon="add_home"
          onClick={() => setIsAddModalOpen(true)}
        >
          Add New Room
        </Button>
      </motion.section>

      {/* Summary Cards */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        {/* Total Rooms */}
        <Card className="relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full -mr-8 -mt-8" />
          <p className="text-tertiary text-sm font-bold uppercase tracking-widest mb-4">Total Rooms</p>
          <CountUp end={stats?.total || 0} className="text-5xl font-extrabold text-on-surface" />
          <div className="mt-4 flex items-center text-secondary text-sm font-bold">
            <span className="material-symbols-outlined text-sm mr-1">trending_up</span>
            {stats?.occupied || 0} occupied
          </div>
        </Card>

        {/* Occupancy Rate */}
        <Card className="relative overflow-hidden">
          <p className="text-tertiary text-sm font-bold uppercase tracking-widest mb-4">Occupancy Rate</p>
          <div className="flex items-baseline gap-2">
            <CountUp end={stats?.occupancyRate || 0} suffix="%" className="text-5xl font-extrabold text-on-surface" />
            <span className="text-outline text-lg">{stats?.occupied || 0}/{stats?.total || 0}</span>
          </div>
          <div className="w-full bg-surface-container-high h-2 rounded-full mt-6">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${stats?.occupancyRate || 0}%` }}
              transition={{ duration: 1, delay: 0.3 }}
              className="h-full bg-primary rounded-full"
            />
          </div>
        </Card>

        {/* Monthly Revenue */}
        <Card className="border-l-4 border-tertiary-container">
          <p className="text-tertiary text-sm font-bold uppercase tracking-widest mb-4">Monthly Revenue</p>
          <CountUp end={stats?.monthlyRevenue || 0} prefix="₱" className="text-5xl font-extrabold text-on-surface" />
          <p className="text-outline text-sm mt-4 italic">From occupied units</p>
        </Card>
      </motion.section>

      {/* Filters */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="flex flex-wrap gap-4 items-center bg-surface-container-low/50 p-4 rounded-xl"
      >
        <span className="text-on-surface-variant font-bold text-sm px-2">Filter By:</span>
        
        {filterOptions.map((filter) => (
          <motion.button
            key={filter}
            whileTap={{ scale: 0.95 }}
            onClick={() => setActiveFilter(filter)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all ${
              activeFilter === filter
                ? 'bg-primary text-white shadow-sm'
                : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container-high'
            }`}
          >
            {filter}
          </motion.button>
        ))}

        <div className="ml-auto flex gap-2">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded-lg transition-colors ${
              viewMode === 'grid' 
                ? 'bg-primary/10 text-primary' 
                : 'text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined">grid_view</span>
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setViewMode('list')}
            className={`p-2 rounded-lg transition-colors ${
              viewMode === 'list' 
                ? 'bg-primary/10 text-primary' 
                : 'text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined material-symbols-filled">list</span>
          </motion.button>
        </div>
      </motion.section>

      {/* Room List/Grid */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <span className="animate-spin material-symbols-outlined text-4xl text-primary">progress_activity</span>
          </div>
        ) : rooms.length === 0 ? (
          <Card className="text-center py-12">
            <span className="material-symbols-outlined text-6xl text-outline mb-4">meeting_room</span>
            <p className="text-tertiary">No rooms found</p>
            <Button variant="primary" className="mt-4" onClick={() => setIsAddModalOpen(true)}>
              Add Your First Room
            </Button>
          </Card>
        ) : (
          <AnimatePresence mode="wait">
            {viewMode === 'list' ? (
              <motion.div
                key="list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-surface-container-lowest rounded-2xl overflow-hidden shadow-soft"
              >
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-surface-container-high/50">
                      <th className="px-8 py-5 text-xs font-bold uppercase tracking-widest text-tertiary">Room #</th>
                      <th className="px-8 py-5 text-xs font-bold uppercase tracking-widest text-tertiary">Tenant Name</th>
                      <th className="px-8 py-5 text-xs font-bold uppercase tracking-widest text-tertiary text-center">Status</th>
                      <th className="px-8 py-5 text-xs font-bold uppercase tracking-widest text-tertiary text-center">Payment</th>
                      <th className="px-8 py-5 text-xs font-bold uppercase tracking-widest text-tertiary">Rent Price</th>
                      <th className="px-8 py-5 text-xs font-bold uppercase tracking-widest text-tertiary text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/10">
                    {rooms.map((room, index) => (
                      <motion.tr
                        key={room.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="hover:bg-surface-container-low/30 transition-colors group"
                      >
                        <td className={`px-8 py-6 font-headline font-extrabold text-lg ${!room.tenant_name ? 'text-outline' : ''}`}>
                          {room.number}
                          <span className="text-xs text-tertiary ml-2 font-normal capitalize">({room.type})</span>
                        </td>
                        <td className="px-8 py-6">
                          {room.tenant_name ? (
                            <div className="flex items-center gap-2">
                              <div className="h-10 w-10 rounded-lg bg-primary-container flex items-center justify-center text-primary font-bold border-2 border-surface-container-lowest">
                                {room.tenant_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                              </div>
                              <div className="ml-2">
                                <p className="font-bold text-on-surface">{room.tenant_name}</p>
                                <p className="text-xs text-outline">Room {room.number}</p>
                              </div>
                            </div>
                          ) : (
                            <p className="text-outline italic">
                              {room.status === 'maintenance' ? 'Under maintenance' : 'No tenant assigned'}
                            </p>
                          )}
                        </td>
                        <td className="px-8 py-6 text-center">
                          {getStatusBadge(room.status)}
                        </td>
                        <td className="px-8 py-6 text-center">
                          {getPaymentStatusBadge(room.payment_status)}
                        </td>
                        <td className="px-8 py-6 font-bold text-on-surface">
                          ₱{room.rent_price?.toLocaleString()}
                        </td>
                        <td className="px-8 py-6 text-right">
                          <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            {room.status === 'occupied' && room.tenants?.length > 0 && room.payment_status !== 'paid' && (
                              <Button
                                variant="outline"
                                size="sm"
                                icon="payments"
                                onClick={() => setMarkPaidModal({ isOpen: true, room })}
                              >
                                Record Payment
                              </Button>
                            )}
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              className="p-2 hover:bg-surface-container-high rounded-lg text-primary"
                              title="Edit Room"
                              onClick={() => handleEditRoom(room)}
                            >
                              <span className="material-symbols-outlined">edit</span>
                            </motion.button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
                
                <div className="px-8 py-4 bg-surface-container-lowest flex items-center justify-between border-t border-outline-variant/10">
                  <p className="text-sm text-outline">Showing {rooms.length} of {stats?.total || 0} rooms</p>
                  <div className="flex gap-2">
                    {currentPage > 1 && (
                      <button 
                        onClick={() => setCurrentPage(p => p - 1)}
                        className="px-4 py-2 text-sm font-bold rounded-lg bg-surface-container-high text-on-surface hover:bg-surface-container-high/80"
                      >
                        Previous
                      </button>
                    )}
                    {rooms.length === itemsPerPage && (
                      <button 
                        onClick={() => setCurrentPage(p => p + 1)}
                        className="px-4 py-2 text-sm font-bold rounded-lg bg-primary text-white hover:bg-primary/90"
                      >
                        Next
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="grid"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
              >
                {rooms.map((room, index) => (
                  <motion.div
                    key={room.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    whileHover={{ y: -4, boxShadow: '0 12px 40px rgba(27, 29, 14, 0.12)' }}
                    className="bg-surface-container-lowest rounded-xl p-5 shadow-soft"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="font-headline font-bold text-lg text-on-surface">{room.number}</h3>
                        <span className="text-xs text-tertiary capitalize">{room.type}</span>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        {getStatusBadge(room.status)}
                        {getPaymentStatusBadge(room.payment_status)}
                      </div>
                    </div>
                    
                    {room.tenant_name ? (
                      <div className="flex items-center gap-2 mb-4">
                        <div className="h-10 w-10 rounded-lg bg-primary-container flex items-center justify-center text-primary font-bold border-2 border-surface-container-lowest">
                          {room.tenant_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        <div className="ml-2">
                          <p className="font-bold text-on-surface">{room.tenant_name}</p>
                          <p className="text-xs text-tertiary">Room {room.number}</p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-tertiary italic mb-4">
                        {room.status === 'maintenance' ? 'Under maintenance' : 'Available for rent'}
                      </p>
                    )}
                    
                    <div className="flex justify-between items-center pt-3 border-t border-outline-variant/10">
                      <span className="text-tertiary text-xs font-semibold">Monthly Rent</span>
                      <span className="font-headline font-bold text-primary">₱{room.rent_price?.toLocaleString()}</span>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon="edit"
                        onClick={() => handleEditRoom(room)}
                        className="flex-1"
                      >
                        Edit
                      </Button>
                      {room.status === 'occupied' && room.tenant_name && room.payment_status !== 'paid' && (
                        <Button
                          variant="outline"
                          size="sm"
                          icon="payments"
                          onClick={() => setMarkPaidModal({ isOpen: true, room })}
                          className="flex-1"
                        >
                          Pay
                        </Button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </motion.section>

      {/* Add Room Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false)
          setFormError('')
          setFormData({ number: '', type: 'studio', rent_price: '' })
        }}
        title="Add New Room"
        size="sm"
      >
        <form onSubmit={handleAddRoom} className="space-y-5">
          <Input
            label="Room Number"
            icon="tag"
            value={formData.number}
            onChange={(e) => {
              setFormData({ ...formData, number: e.target.value })
              setFormError('')
            }}
            placeholder="e.g., 101-A"
            error={formError === 'Room number is required' ? formError : ''}
          />
          
          <Select
            label="Room Type"
            icon="meeting_room"
            options={roomTypes}
            value={formData.type}
            onChange={(val) => setFormData({ ...formData, type: val })}
          />
          
          <Input
            label="Monthly Rent (₱)"
            type="number"
            icon="payments"
            value={formData.rent_price}
            onChange={(e) => {
              setFormData({ ...formData, rent_price: e.target.value })
              setFormError('')
            }}
            placeholder="e.g., 12000"
            error={formError === 'Please enter a valid rent price' ? formError : ''}
          />
          
          {formError && !formError.includes('Room') && !formError.includes('rent') && (
            <p className="text-sm text-error flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">error</span>
              {formError}
            </p>
          )}
          
          <div className="flex gap-3 pt-2">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => {
                setIsAddModalOpen(false)
                setFormError('')
                setFormData({ number: '', type: 'studio', rent_price: '' })
              }} 
              className="flex-1"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={saving} 
              className="flex-1"
            >
              {saving ? 'Adding...' : 'Add Room'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Mobile FAB */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsAddModalOpen(true)}
        className="lg:hidden fixed bottom-24 right-6 w-14 h-14 rounded-full bg-gradient-to-br from-primary to-primary-container text-white shadow-ambient flex items-center justify-center z-40"
      >
        <span className="material-symbols-outlined text-2xl">add</span>
      </motion.button>

      {/* Edit Room Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Room"
        size="sm"
      >
        <form onSubmit={handleSaveEdit} className="space-y-5">
          <Input
            label="Room Number"
            icon="tag"
            value={editFormData.number}
            onChange={(e) => setEditFormData({ ...editFormData, number: e.target.value })}
            error={editFormError === 'Room number is required' ? editFormError : ''}
          />
          
          <Select
            label="Room Type"
            icon="meeting_room"
            options={roomTypes}
            value={editFormData.type}
            onChange={(val) => setEditFormData({ ...editFormData, type: val })}
          />

          <Select
            label="Status"
            icon="info"
            options={[
              { value: 'vacant', label: 'Vacant' },
              { value: 'occupied', label: 'Occupied' },
              { value: 'maintenance', label: 'Maintenance' }
            ]}
            value={editFormData.status}
            onChange={(val) => setEditFormData({ ...editFormData, status: val })}
          />
          
          <Input
            label="Monthly Rent (₱)"
            type="number"
            icon="payments"
            value={editFormData.rent_price}
            onChange={(e) => setEditFormData({ ...editFormData, rent_price: e.target.value })}
            error={editFormError === 'Please enter a valid rent price' ? editFormError : ''}
          />
          
          {editFormError && !editFormError.includes('Room') && !editFormError.includes('rent') && (
            <p className="text-sm text-error flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">error</span>
              {editFormError}
            </p>
          )}
          
          <div className="flex gap-3 pt-2">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setIsEditModalOpen(false)} 
              className="flex-1"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={saving} 
              className="flex-1"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Mark Paid Modal */}
      <MarkPaidModal
        isOpen={markPaidModal.isOpen}
        onClose={() => setMarkPaidModal({ isOpen: false, room: null })}
        room={markPaidModal.room}
        onSuccess={handleMarkPaid}
      />
    </motion.div>
  )
}

export default Rooms
