import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import ProgressBar from '../components/ui/ProgressBar'
import CountUp from '../components/ui/CountUp'
import { useToast } from '../components/ui/Toast'
import { getApi } from '../api'

const Payments = () => {
  const { success } = useToast()
  const [payments, setPayments] = useState([])
  const [summary, setSummary] = useState(null)
  const [history, setHistory] = useState([])
  const [tenants, setTenants] = useState([])
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [viewMode, setViewMode] = useState('monthly')
  const [quarterlyData, setQuarterlyData] = useState([])
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [editingPayment, setEditingPayment] = useState(null)
  const [formData, setFormData] = useState({ tenant_id: '', amount: '', type: 'rent', payment_method: 'cash' })
  const [editFormData, setEditFormData] = useState({ amount: '', type: 'rent', status: 'pending', payment_method: 'cash', notes: '' })
  const [selectedTenant, setSelectedTenant] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadData()
    checkOverduePayments()
    
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadData()
        checkOverduePayments()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [statusFilter, viewMode])

  const checkOverduePayments = async () => {
    try {
      const api = getApi()
      await api.checkAndMarkOverduePayments()
    } catch (error) {
      console.error('Error checking overdue payments:', error)
    }
  }

  const loadData = async () => {
    try {
      setLoading(true)
      const api = getApi()
      const filter = statusFilter !== 'all' ? { status: statusFilter } : {}
      const [paymentsData, summaryData, historyData, tenantsData, roomsData, quarterly] = await Promise.all([
        api.getPayments(filter),
        api.getPaymentSummary(),
        api.getPaymentHistory(5),
        api.getTenants(),
        api.getRooms(),
        api.getQuarterlyPayments()
      ])
      setPayments(paymentsData)
      setSummary(summaryData)
      setHistory(historyData)
      setTenants(tenantsData)
      setRooms(roomsData)
      setQuarterlyData(quarterly || [])
    } catch (error) {
      console.error('Failed to load payments:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleTenantChange = async (tenantId) => {
    setFormData({ ...formData, tenant_id: tenantId, amount: '', type: 'rent', payment_method: 'cash' })
    setSelectedTenant(null)
    
    if (!tenantId) return
    
    try {
      const api = getApi()
      const tenantWithRoom = await api.getTenantWithRoom(tenantId)
      
      if (tenantWithRoom) {
        setSelectedTenant(tenantWithRoom)
        
        const amount = tenantWithRoom.monthly_rate || tenantWithRoom.room?.rent_price || 0
        
        const moveInDate = tenantWithRoom.move_in_date
        let dueDate = ''
        if (moveInDate) {
          const moveDay = new Date(moveInDate).getDate()
          const now = new Date()
          dueDate = new Date(now.getFullYear(), now.getMonth() + 1, moveDay).toISOString().split('T')[0]
        }
        
        setFormData(prev => ({
          ...prev,
          tenant_id: tenantId,
          amount: amount.toString(),
          due_date: dueDate
        }))
      }
    } catch (error) {
      console.error('Error loading tenant details:', error)
    }
  }

  const handleEditPayment = (payment) => {
    setEditingPayment(payment)
    setEditFormData({
      amount: payment.amount?.toString() || '',
      type: payment.type || 'rent',
      status: payment.status || 'pending',
      payment_method: payment.payment_method || 'cash',
      notes: payment.notes || ''
    })
    setIsEditModalOpen(true)
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!editingPayment) return
    
    try {
      setSaving(true)
      const api = getApi()
      await api.updatePaymentWithCascade(editingPayment.id, {
        amount: parseFloat(editFormData.amount),
        type: editFormData.type,
        status: editFormData.status,
        payment_method: editFormData.payment_method,
        notes: editFormData.notes,
        paid_date: editFormData.status === 'paid' ? new Date().toISOString().split('T')[0] : editingPayment.paid_date
      })
      success('Payment updated successfully!')
      setIsEditModalOpen(false)
      setEditingPayment(null)
      loadData()
    } catch (error) {
      alert(error.message || 'Failed to update payment')
    } finally {
      setSaving(false)
    }
  }

  const handleRecordPayment = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      const api = getApi()
      
      await api.createPaymentAutoLinked(formData.tenant_id, {
        amount: parseFloat(formData.amount),
        type: formData.type,
        payment_method: formData.payment_method
      })
      
      success('Payment recorded successfully!')
      setFormData({ tenant_id: '', amount: '', type: 'rent', payment_method: 'cash' })
      setSelectedTenant(null)
      setIsRecordModalOpen(false)
      loadData()
    } catch (error) {
      alert(error.message || 'Failed to record payment')
    } finally {
      setSaving(false)
    }
  }

  const handleRemind = async (payment) => {
    success(`Reminder sent to ${payment.tenant_name} for ₱${payment.amount?.toLocaleString()}`)
  }

  const getStatusBadge = (status) => {
    const variants = {
      paid: 'success',
      overdue: 'error',
      pending: 'tertiary'
    }
    return <Badge variant={variants[status] || 'tertiary'}>{status?.charAt(0).toUpperCase() + status?.slice(1) || 'Unknown'}</Badge>
  }

  const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' })
  
  const getQuarterlyLabel = () => {
    const now = new Date()
    const quarter = Math.floor(now.getMonth() / 3) + 1
    return `Q${quarter} ${now.getFullYear()}`
  }

  const getQuarterlyMonths = () => {
    const now = new Date()
    const currentMonth = now.getMonth()
    const currentQuarter = Math.floor(currentMonth / 3)
    const months = []
    for (let i = 2; i >= 0; i--) {
      const monthIndex = (currentQuarter * 3) + i - 3
      const date = new Date(now.getFullYear(), monthIndex + 12, 1)
      months.push(date.toLocaleString('default', { month: 'short' }))
    }
    return months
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
            Payments Dashboard
          </h2>
          <p className="text-tertiary font-medium mt-1">
            {viewMode === 'monthly' 
              ? `Tracking financial performance for ${currentMonth}`
              : `Quarterly summary for ${getQuarterlyLabel()}`
            }
          </p>
        </div>
        <div className="flex bg-surface-container-low rounded-xl p-1">
          <Button 
            variant={viewMode === 'monthly' ? 'primary' : 'ghost'} 
            size="sm"
            onClick={() => setViewMode('monthly')}
          >
            Monthly View
          </Button>
          <Button 
            variant={viewMode === 'quarterly' ? 'primary' : 'ghost'} 
            size="sm"
            onClick={() => setViewMode('quarterly')}
          >
            Quarterly
          </Button>
        </div>
      </motion.section>

      {/* Quarterly Summary (only show when quarterly view is active) */}
      <AnimatePresence mode="wait">
        {viewMode === 'quarterly' && quarterlyData.length > 0 && (
          <motion.section
            key="quarterly"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
          >
            {quarterlyData.map((quarter) => (
              <Card key={quarter.quarter} className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-lg font-bold font-headline">{quarter.quarter}</h3>
                  <Badge 
                    variant={quarter.collectionRate >= 80 ? 'success' : quarter.collectionRate >= 50 ? 'warning' : 'error'} 
                    size="sm"
                  >
                    {quarter.collectionRate}%
                  </Badge>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-tertiary">Collected</span>
                    <span className="font-bold text-primary">₱{quarter.totalCollected.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-tertiary">Expected</span>
                    <span className="font-bold">₱{quarter.totalExpected.toLocaleString()}</span>
                  </div>
                  <ProgressBar 
                    value={quarter.totalCollected} 
                    max={quarter.totalExpected || 1} 
                    showLabel={false}
                    className="h-2"
                  />
                  <p className="text-xs text-tertiary">{quarter.paymentCount} payments this quarter</p>
                </div>
              </Card>
            ))}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Summary Cards - Monthly View */}
      {viewMode === 'monthly' && (
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-4 gap-4"
        >
          {/* Total Collected */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="md:col-span-2 bg-surface-container-lowest rounded-2xl p-6 flex flex-col justify-between min-h-[160px]"
          >
            <div className="flex justify-between items-start">
              <div className="w-12 h-12 bg-secondary-container rounded-xl flex items-center justify-center">
                <span className="material-symbols-outlined text-on-secondary-container">payments</span>
              </div>
              <Badge variant="success" size="sm">
                <span className="material-symbols-outlined text-xs">trending_up</span>
                {summary?.collectionRate || 0}% collected
              </Badge>
            </div>
            <div>
              <p className="text-tertiary text-sm font-bold mb-1">Total Collected</p>
              <CountUp 
                end={summary?.totalCollected || 0} 
                prefix="₱" 
                className="text-4xl font-extrabold text-primary font-headline" 
              />
            </div>
          </motion.div>

          {/* Outstanding */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="bg-surface-container-low rounded-2xl p-6 flex flex-col justify-between border-t-4 border-error-container"
          >
            <p className="text-tertiary text-sm font-bold">Outstanding</p>
            <div>
              <CountUp 
                end={summary?.outstanding || 0} 
                prefix="₱" 
                className="text-2xl font-bold text-error font-headline" 
              />
              <p className="text-xs text-on-surface-variant font-medium">{summary?.overdueRooms || 0} Rooms overdue</p>
            </div>
          </motion.div>

          {/* Pending Utility */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="bg-surface-container-low rounded-2xl p-6 flex flex-col justify-between border-t-4 border-tertiary-container"
          >
            <p className="text-tertiary text-sm font-bold">Pending Utility</p>
            <div>
              <CountUp 
                end={summary?.pendingUtility || 0} 
                prefix="₱" 
                className="text-2xl font-bold text-on-tertiary-container font-headline" 
              />
              <p className="text-xs text-on-surface-variant font-medium">Awaiting confirmation</p>
            </div>
          </motion.div>
        </motion.section>
      )}

      {/* Payment Progress - Monthly View */}
      {viewMode === 'monthly' && (
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-4">
              <div>
                <p className="text-on-surface-variant font-medium text-sm">Collection Goal Progress</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <CountUp 
                    end={summary?.totalCollected || 0} 
                    prefix="₱" 
                    className="text-3xl font-bold text-on-surface font-headline" 
                  />
                  <span className="text-tertiary">/ ₱{(summary?.goal || 0).toLocaleString()}</span>
                </div>
              </div>
              <Badge variant="success" size="lg">
                {summary?.collectionRate || 0}% Goal
              </Badge>
            </div>
            <ProgressBar 
              value={summary?.totalCollected || 0} 
              max={summary?.goal || 100} 
              showLabel={false}
              className="h-4"
            />
            <p className="text-xs text-on-surface-variant font-medium text-right mt-2 italic">
              ₱{((summary?.goal || 0) - (summary?.totalCollected || 0)).toLocaleString()} remaining for {currentMonth}
            </p>
          </Card>
        </motion.section>
      )}

      {/* Payment Table */}
      <motion.section
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="bg-surface-container-lowest rounded-2xl overflow-hidden shadow-soft"
      >
        {/* Table Header */}
        <div className="p-6 flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4 border-b border-outline-variant/10">
          <div className="flex flex-wrap gap-2 items-center">
            <h3 className="font-headline font-bold text-lg">
              {viewMode === 'monthly' ? 'Active Billing Cycle' : 'Quarterly Payments'}
            </h3>
            {viewMode === 'monthly' && (
              <select 
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-surface-container-low border-none rounded-lg text-sm font-medium py-2 px-3 focus:ring-primary"
              >
                <option value="all">All Statuses</option>
                <option value="paid">Paid</option>
                <option value="overdue">Overdue</option>
                <option value="pending">Pending</option>
              </select>
            )}
          </div>
          <Button variant="outline" icon="download" size="sm">
            Export PDF
          </Button>
        </div>

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <span className="animate-spin material-symbols-outlined text-4xl text-primary">progress_activity</span>
          </div>
        ) : payments.length === 0 ? (
          <div className="text-center py-12">
            <span className="material-symbols-outlined text-6xl text-outline mb-4">receipt_long</span>
            <p className="text-tertiary">No payments found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-surface-container-low/50 text-tertiary text-[10px] uppercase tracking-widest font-bold">
                  <th className="px-8 py-4">Tenant / Room</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">{viewMode === 'quarterly' ? 'Month' : 'Due Date'}</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                <AnimatePresence>
                  {payments.map((payment, index) => (
                    <motion.tr
                      key={payment.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ delay: index * 0.05 }}
                      className="hover:bg-surface-container-low/30 transition-colors"
                    >
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                            payment.status === 'overdue' 
                              ? 'bg-error-container/20 text-error' 
                              : payment.status === 'pending'
                              ? 'bg-tertiary-container/20 text-tertiary'
                              : 'bg-primary-container/20 text-primary'
                          }`}>
                            {(payment.tenant_name || 'U').charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-on-surface">{payment.tenant_name || 'Unknown'}</p>
                            <p className="text-xs text-tertiary">Room {payment.room_number || 'N/A'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-sm font-medium capitalize">{payment.type}</td>
                      <td className="px-6 py-5 text-sm font-bold text-on-surface">₱{payment.amount?.toLocaleString()}</td>
                      <td className="px-6 py-5 text-sm text-on-surface-variant">
                        {viewMode === 'quarterly' 
                          ? new Date(payment.due_date).toLocaleString('default', { month: 'short', year: 'numeric' })
                          : payment.due_date
                        }
                      </td>
                      <td className="px-6 py-5">
                        {getStatusBadge(payment.status)}
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            icon="edit"
                            onClick={() => handleEditPayment(payment)}
                          >
                            Edit
                          </Button>
                          {payment.status !== 'paid' && (
                            <Button 
                              variant="tertiary" 
                              size="sm"
                              onClick={() => handleRemind(payment)}
                            >
                              Remind
                            </Button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </motion.section>

      {/* Payment History & Insights */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
      >
        {/* Payment History */}
        <div className="lg:col-span-2 bg-surface-container-lowest rounded-2xl p-8 shadow-soft">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-headline font-bold text-lg">Recent Payment History</h3>
            <Button variant="ghost" size="sm">View All</Button>
          </div>
          <div className="space-y-4">
            {history.map((item, index) => (
              <motion.div
                key={item.id || index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center justify-between p-4 bg-surface rounded-xl border-l-4 border-primary"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined">account_balance_wallet</span>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-on-surface">{item.type.charAt(0).toUpperCase() + item.type.slice(1)} - {item.room_number}</p>
                    <p className="text-xs text-tertiary">{item.paid_date || item.due_date}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold text-on-surface">+ ₱{item.amount?.toLocaleString()}</p>
                  <Badge variant="success" size="sm">Verified</Badge>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Financial Insight */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
          className="bg-primary text-white rounded-2xl p-8 relative overflow-hidden flex flex-col justify-between"
        >
          <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
          <div className="relative z-10">
            <span className="material-symbols-outlined text-4xl mb-4">insights</span>
            <h4 className="text-xl font-headline font-bold mb-2">Collection Status</h4>
            <p className="text-sm text-white/80 leading-relaxed">
              {summary?.collectionRate >= 80 
                ? 'Great job! You\'ve collected over 80% of the monthly goal.'
                : 'Keep pushing! Focus on collecting from overdue accounts.'}
            </p>
          </div>
          <div className="mt-8 relative z-10">
            <div className="h-2 w-full bg-white/20 rounded-full mb-2 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${summary?.collectionRate || 0}%` }}
                transition={{ duration: 1, delay: 0.5 }}
                className="h-full bg-primary-fixed rounded-full"
              />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">
              Collection Target: {summary?.collectionRate || 0}% Reached
            </p>
          </div>
        </motion.div>
      </motion.section>

      {/* FAB */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsRecordModalOpen(true)}
        className="fixed bottom-24 lg:bottom-8 right-6 w-14 h-14 rounded-full bg-gradient-to-br from-primary to-primary-container text-white shadow-lg flex items-center justify-center z-40"
      >
        <span className="material-symbols-outlined text-2xl">add_card</span>
      </motion.button>

      {/* Record Payment Modal */}
      <Modal
        isOpen={isRecordModalOpen}
        onClose={() => {
          setIsRecordModalOpen(false)
          setFormData({ tenant_id: '', amount: '', type: 'rent', payment_method: 'cash' })
          setSelectedTenant(null)
        }}
        title="Record New Payment"
        size="md"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-on-surface mb-2">Select Tenant</label>
            <select
              value={formData.tenant_id}
              onChange={(e) => handleTenantChange(e.target.value)}
              required
              className="w-full px-4 py-3 bg-surface-container-high border-none rounded-xl text-sm focus:ring-2 focus:ring-primary"
            >
              <option value="">Select a tenant...</option>
              {tenants.filter(t => t.room_id).map(tenant => (
                <option key={tenant.id} value={tenant.id}>
                  {tenant.name} - Room {tenant.room_number || 'N/A'}
                </option>
              ))}
            </select>
          </div>
          
          {selectedTenant && (
            <div className="p-3 bg-primary-container/20 rounded-xl border border-primary-container/30">
              <p className="text-sm font-medium text-on-primary-container">
                {selectedTenant.name} - Room {selectedTenant.room_number || selectedTenant.room?.number || 'N/A'}
              </p>
              <p className="text-xs text-on-primary-container/70 mt-1">
                Monthly Rate: ₱{Number(selectedTenant.monthly_rate || selectedTenant.room?.rent_price || 0).toLocaleString()}
              </p>
            </div>
          )}
          
          <div>
            <label className="block text-sm font-bold text-on-surface mb-2">Amount (₱)</label>
            <input
              type="number"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              placeholder="Auto-filled from tenant's rate"
              required
              min="0"
              className="w-full px-4 py-3 bg-surface-container-high border-none rounded-xl text-sm focus:ring-2 focus:ring-primary transition-all"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-on-surface mb-2">Payment Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-4 py-3 bg-surface-container-high border-none rounded-xl text-sm focus:ring-2 focus:ring-primary"
              >
                <option value="rent">Rent</option>
                <option value="electricity">Electricity</option>
                <option value="water">Water</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-on-surface mb-2">Payment Method</label>
              <select
                value={formData.payment_method}
                onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                className="w-full px-4 py-3 bg-surface-container-high border-none rounded-xl text-sm focus:ring-2 focus:ring-primary"
              >
                <option value="cash">Cash</option>
                <option value="gcash">GCash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="online">Online Payment</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsRecordModalOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving} className="flex-1">
              {saving ? 'Recording...' : 'Record Payment'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Payment Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false)
          setEditingPayment(null)
        }}
        title="Edit Payment"
        size="md"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          {editingPayment && (
            <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/20">
              <p className="text-sm font-medium text-on-surface">{editingPayment.tenant_name || 'Unknown Tenant'}</p>
              <p className="text-xs text-tertiary">Room {editingPayment.room_number || 'N/A'}</p>
            </div>
          )}
          
          <div>
            <label className="block text-sm font-bold text-on-surface mb-2">Amount (₱)</label>
            <input
              type="number"
              value={editFormData.amount}
              onChange={(e) => setEditFormData({ ...editFormData, amount: e.target.value })}
              required
              min="0"
              className="w-full px-4 py-3 bg-surface-container-high border-none rounded-xl text-sm focus:ring-2 focus:ring-primary transition-all"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-on-surface mb-2">Status</label>
              <select
                value={editFormData.status}
                onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                className="w-full px-4 py-3 bg-surface-container-high border-none rounded-xl text-sm focus:ring-2 focus:ring-primary"
              >
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="overdue">Overdue</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-on-surface mb-2">Payment Type</label>
              <select
                value={editFormData.type}
                onChange={(e) => setEditFormData({ ...editFormData, type: e.target.value })}
                className="w-full px-4 py-3 bg-surface-container-high border-none rounded-xl text-sm focus:ring-2 focus:ring-primary"
              >
                <option value="rent">Rent</option>
                <option value="electricity">Electricity</option>
                <option value="water">Water</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-on-surface mb-2">Payment Method</label>
            <select
              value={editFormData.payment_method}
              onChange={(e) => setEditFormData({ ...editFormData, payment_method: e.target.value })}
              className="w-full px-4 py-3 bg-surface-container-high border-none rounded-xl text-sm focus:ring-2 focus:ring-primary"
            >
              <option value="cash">Cash</option>
              <option value="gcash">GCash</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="online">Online Payment</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-on-surface mb-2">Notes</label>
            <textarea
              value={editFormData.notes}
              onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
              rows={2}
              placeholder="Optional notes..."
              className="w-full px-4 py-3 bg-surface-container-high border-none rounded-xl text-sm focus:ring-2 focus:ring-primary transition-all resize-none"
            />
          </div>
          
          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsEditModalOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving} className="flex-1">
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  )
}

export default Payments
