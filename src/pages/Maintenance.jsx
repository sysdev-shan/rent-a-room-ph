import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import CountUp from '../components/ui/CountUp'
import ProgressBar from '../components/ui/ProgressBar'
import api from '../api/client'

const Maintenance = () => {
  const [requests, setRequests] = useState([])
  const [summary, setSummary] = useState(null)
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('all')
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [formData, setFormData] = useState({ room_id: '', issue: '', description: '', estimated_cost: '', reporter_name: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadData()
  }, [filterStatus])

  const loadData = async () => {
    try {
      setLoading(true)
      const filter = filterStatus !== 'all' ? { status: filterStatus } : {}
      const [requestsData, summaryData, roomsData] = await Promise.all([
        api.getMaintenance(filter),
        api.getMaintenanceSummary(),
        api.getRooms()
      ])
      setRequests(requestsData)
      setSummary(summaryData)
      setRooms(roomsData)
    } catch (error) {
      console.error('Failed to load maintenance:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async (id, newStatus) => {
    try {
      await api.updateMaintenanceStatus(id, newStatus)
      loadData()
    } catch (error) {
      alert(error.message || 'Failed to update status')
    }
  }

  const handleAddRequest = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      await api.createMaintenance({
        room_id: formData.room_id,
        issue: formData.issue,
        description: formData.description,
        estimated_cost: parseFloat(formData.estimated_cost) || 0,
        reporter_name: formData.reporter_name
      })
      setFormData({ room_id: '', issue: '', description: '', estimated_cost: '', reporter_name: '' })
      setIsAddModalOpen(false)
      loadData()
    } catch (error) {
      alert(error.message || 'Failed to create request')
    } finally {
      setSaving(false)
    }
  }

  const getStatusBadge = (status) => {
    const variants = {
      pending: 'error',
      in_progress: 'tertiary',
      resolved: 'success'
    }
    return (
      <Badge variant={variants[status]} pulse={status === 'pending'}>
        {status === 'in_progress' ? 'In Progress' : status.charAt(0).toUpperCase() + status.slice(1)}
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
            Maintenance
          </h2>
          <p className="text-tertiary font-medium mt-1">
            Manage property upkeep and repair requests efficiently.
          </p>
        </div>
        <div className="flex gap-4">
          <Button variant="outline" icon="download">
            Export PDF
          </Button>
          <Button 
            variant="primary" 
            icon="add_circle"
            onClick={() => setIsAddModalOpen(true)}
          >
            Add New Request
          </Button>
        </div>
      </motion.section>

      {/* Summary Cards */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-12 gap-6"
      >
        {/* Cost Summary Card */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="md:col-span-4 bg-surface-container-lowest rounded-3xl p-8 flex flex-col justify-between relative overflow-hidden group"
        >
          <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors" />
          <div className="relative z-10">
            <span className="text-tertiary font-label text-sm uppercase tracking-widest font-bold">
              Monthly Spending
            </span>
            <CountUp 
              end={summary?.monthlySpending || 0} 
              prefix="₱" 
              className="text-5xl font-headline font-black text-on-surface mt-4 block" 
            />
            <div className="mt-4 flex items-center gap-2 text-secondary font-bold text-sm">
              <span className="material-symbols-outlined text-sm">trending_down</span>
              12% less than last month
            </div>
          </div>
          <div className="mt-8 relative z-10">
            <div className="flex justify-between text-xs font-bold text-tertiary mb-2">
              <span>Budget Utilization</span>
              <span>{summary?.budgetUtilization || 0}%</span>
            </div>
            <ProgressBar 
              value={summary?.budgetUtilization || 0} 
              showLabel={false}
              className="h-2"
            />
          </div>
        </motion.div>

        {/* Stats Grid */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="md:col-span-8 bg-surface-container-low p-8 rounded-3xl grid grid-cols-3 gap-6"
        >
          {/* Pending */}
          <Card className="text-center py-4">
            <div className="w-12 h-12 rounded-full bg-tertiary-container flex items-center justify-center mx-auto mb-3">
              <span className="material-symbols-outlined text-on-tertiary-container">pending_actions</span>
            </div>
            <CountUp end={summary?.pending || 0} className="text-3xl font-bold font-headline text-on-surface" />
            <span className="text-xs font-bold text-tertiary mt-1 block">Pending</span>
          </Card>

          {/* In Progress */}
          <Card className="text-center py-4">
            <div className="w-12 h-12 rounded-full bg-primary-container flex items-center justify-center mx-auto mb-3">
              <span className="material-symbols-outlined text-on-primary-container">construction</span>
            </div>
            <CountUp end={summary?.inProgress || 0} className="text-3xl font-bold font-headline text-on-surface" />
            <span className="text-xs font-bold text-tertiary mt-1 block">In Progress</span>
          </Card>

          {/* Resolved */}
          <Card className="text-center py-4 border-2 border-secondary/10">
            <div className="w-12 h-12 rounded-full bg-secondary-container flex items-center justify-center mx-auto mb-3">
              <span className="material-symbols-outlined text-on-secondary-container">check_circle</span>
            </div>
            <CountUp end={summary?.resolved || 0} className="text-3xl font-bold font-headline text-on-surface" />
            <span className="text-xs font-bold text-tertiary mt-1 block">Resolved</span>
          </Card>
        </motion.div>
      </motion.section>

      {/* Maintenance Table */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="bg-surface-container-lowest rounded-3xl overflow-hidden"
      >
        {/* Table Header */}
        <div className="p-8 flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4 bg-surface-container-low/30 rounded-t-3xl">
          <h3 className="text-xl font-headline font-bold text-on-surface">Active Maintenance Log</h3>
          <div className="flex gap-2 flex-wrap">
            {['all', 'pending', 'in_progress', 'resolved'].map((status) => (
              <motion.button
                key={status}
                whileTap={{ scale: 0.95 }}
                onClick={() => setFilterStatus(status)}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                  filterStatus === status 
                    ? 'bg-primary text-white' 
                    : 'bg-surface-container-high hover:bg-surface-container-low'
                }`}
              >
                {status === 'all' ? 'All' : status === 'in_progress' ? 'In Progress' : status.charAt(0).toUpperCase() + status.slice(1)}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <span className="animate-spin material-symbols-outlined text-4xl text-primary">progress_activity</span>
          </div>
        ) : requests.length === 0 ? (
          <div className="text-center py-12">
            <span className="material-symbols-outlined text-6xl text-outline mb-4">construction</span>
            <p className="text-tertiary">No maintenance requests found</p>
          </div>
        ) : (
          <div className="overflow-x-auto px-4 pb-4">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-outline-variant/20">
                  <th className="px-6 py-5 text-xs font-bold text-tertiary uppercase tracking-wider">Room #</th>
                  <th className="px-6 py-5 text-xs font-bold text-tertiary uppercase tracking-wider">Issue Description</th>
                  <th className="px-6 py-5 text-xs font-bold text-tertiary uppercase tracking-wider">Estimated Cost</th>
                  <th className="px-6 py-5 text-xs font-bold text-tertiary uppercase tracking-wider">Status</th>
                  <th className="px-6 py-5 text-xs font-bold text-tertiary uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                <AnimatePresence>
                  {requests.map((request, index) => (
                    <motion.tr
                      key={request.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ delay: index * 0.05 }}
                      className="group hover:bg-surface-container-low/50 transition-colors"
                    >
                      <td className="px-6 py-6 font-headline font-bold text-on-surface">
                        {request.room_number}
                      </td>
                      <td className="px-6 py-6">
                        <div className="flex flex-col">
                          <span className="font-bold text-on-surface">{request.issue}</span>
                          <span className="text-sm text-tertiary">
                            Reported by: {request.reporter_name || 'Unknown'} • {request.created_at ? new Date(request.created_at).toLocaleDateString() : 'N/A'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-6 font-bold text-on-surface">
                        ₱{request.estimated_cost?.toLocaleString() || 0}
                      </td>
                      <td className="px-6 py-6">
                        {getStatusBadge(request.status)}
                      </td>
                      <td className="px-6 py-6 text-right">
                        {request.status === 'resolved' ? (
                          <Button variant="ghost" size="sm" disabled>
                            Closed
                          </Button>
                        ) : (
                          <div className="flex gap-2 justify-end">
                            {request.status === 'pending' && (
                              <Button 
                                variant="primary" 
                                size="sm"
                                onClick={() => handleStatusChange(request.id, 'in_progress')}
                              >
                                Assign Crew
                              </Button>
                            )}
                            {request.status === 'in_progress' && (
                              <Button 
                                variant="primary" 
                                size="sm"
                                onClick={() => handleStatusChange(request.id, 'resolved')}
                              >
                                Mark Resolved
                              </Button>
                            )}
                          </div>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="px-8 py-6 bg-surface-container-low/20 flex justify-between items-center rounded-b-3xl">
          <span className="text-sm text-tertiary font-medium">
            Showing {requests.length} of {summary?.total || 0} requests
          </span>
          <div className="flex gap-2">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-10 h-10 flex items-center justify-center rounded-full border border-outline-variant/30 hover:bg-surface-container-low transition-colors"
            >
              <span className="material-symbols-outlined text-sm">chevron_left</span>
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.95 }}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-primary text-white font-bold shadow-sm"
            >
              1
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-10 h-10 flex items-center justify-center rounded-full border border-outline-variant/30 hover:bg-surface-container-low transition-colors font-bold text-sm"
            >
              2
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-10 h-10 flex items-center justify-center rounded-full border border-outline-variant/30 hover:bg-surface-container-low transition-colors"
            >
              <span className="material-symbols-outlined text-sm">chevron_right</span>
            </motion.button>
          </div>
        </div>
      </motion.section>

      {/* Info Cards */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="grid grid-cols-1 md:grid-cols-2 gap-6"
      >
        <Card className="border-l-8 border-primary bg-primary/5">
          <h4 className="font-headline font-bold text-primary flex items-center gap-2 mb-3">
            <span className="material-symbols-outlined">info</span>
            Efficiency Tip
          </h4>
          <p className="text-on-surface-variant text-sm leading-relaxed">
            Grouping requests from the same floor can save up to 20% on plumbing and electrical service fees. 
            Check the "Rooms" tab to see nearby requests.
          </p>
        </Card>

        <Card className="border-l-8 border-tertiary bg-tertiary/5">
          <h4 className="font-headline font-bold text-tertiary flex items-center gap-2 mb-3">
            <span className="material-symbols-outlined">payments</span>
            Budget Alert
          </h4>
          <p className="text-on-surface-variant text-sm leading-relaxed">
            You have reached {summary?.budgetUtilization || 0}% of the maintenance budget. Consider prioritizing structural 
            repairs over aesthetic updates for the rest of the month.
          </p>
        </Card>
      </motion.section>

      {/* FAB */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsAddModalOpen(true)}
        className="fixed bottom-24 lg:bottom-8 right-6 w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white shadow-lg flex items-center justify-center z-40"
      >
        <span className="material-symbols-outlined text-2xl">add</span>
      </motion.button>

      {/* Add Request Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add New Maintenance Request"
        size="md"
      >
        <form onSubmit={handleAddRequest} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-on-surface mb-2">Room Number</label>
            <select
              value={formData.room_id}
              onChange={(e) => setFormData({ ...formData, room_id: e.target.value })}
              required
              className="w-full px-4 py-3 bg-surface-container-high border-none rounded-xl text-sm focus:ring-2 focus:ring-primary"
            >
              <option value="">Select a room...</option>
              {rooms.map(room => (
                <option key={room.id} value={room.id}>
                  {room.number} - {room.type}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-on-surface mb-2">Issue Type</label>
            <select
              value={formData.issue}
              onChange={(e) => setFormData({ ...formData, issue: e.target.value })}
              required
              className="w-full px-4 py-3 bg-surface-container-high border-none rounded-xl text-sm focus:ring-2 focus:ring-primary"
            >
              <option value="">Select issue type...</option>
              <option value="Plumbing">Plumbing</option>
              <option value="Electrical">Electrical</option>
              <option value="Air Conditioning">Air Conditioning</option>
              <option value="General Maintenance">General Maintenance</option>
              <option value="Structural">Structural</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold text-on-surface mb-2">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows="3"
              placeholder="Describe the issue..."
              className="w-full px-4 py-3 bg-surface-container-high border-none rounded-xl text-sm focus:ring-2 focus:ring-primary resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-on-surface mb-2">Estimated Cost (₱)</label>
              <input
                type="number"
                value={formData.estimated_cost}
                onChange={(e) => setFormData({ ...formData, estimated_cost: e.target.value })}
                placeholder="e.g., 2500"
                min="0"
                className="w-full px-4 py-3 bg-surface-container-high border-none rounded-xl text-sm focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-on-surface mb-2">Reporter Name</label>
              <input
                type="text"
                value={formData.reporter_name}
                onChange={(e) => setFormData({ ...formData, reporter_name: e.target.value })}
                placeholder="e.g., Maria Santos"
                className="w-full px-4 py-3 bg-surface-container-high border-none rounded-xl text-sm focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving} className="flex-1">
              {saving ? 'Submitting...' : 'Submit Request'}
            </Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  )
}

export default Maintenance
