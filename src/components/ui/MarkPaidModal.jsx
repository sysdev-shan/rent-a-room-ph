import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Modal from './Modal'
import Button from './Button'
import Input from './Input'
import Select from './Select'

const MarkPaidModal = ({ isOpen, onClose, room, onSuccess }) => {
  const [formData, setFormData] = useState({
    month: new Date().toISOString().slice(0, 7),
    rent_amount: '',
    electricity: '',
    water: '',
    payment_method: 'cash'
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (room) {
      setFormData({
        ...formData,
        rent_amount: room.rent_price?.toString() || ''
      })
    }
  }, [room])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!formData.rent_amount && !formData.electricity && !formData.water) {
      setError('Please enter at least one payment amount')
      return
    }

    if (!formData.month) {
      setError('Please select a month')
      return
    }

    try {
      setSaving(true)
      await onSuccess({
        month: formData.month,
        rent_amount: formData.rent_amount ? parseFloat(formData.rent_amount) : 0,
        electricity: formData.electricity ? parseFloat(formData.electricity) : 0,
        water: formData.water ? parseFloat(formData.water) : 0,
        payment_method: formData.payment_method
      })
      onClose()
      setFormData({
        month: new Date().toISOString().slice(0, 7),
        rent_amount: room?.rent_price?.toString() || '',
        electricity: '',
        water: '',
        payment_method: 'cash'
      })
    } catch (err) {
      setError(err.message || 'Failed to record payment')
    } finally {
      setSaving(false)
    }
  }

  if (!room) return null

  const perTenantRent = formData.rent_amount && room.tenants?.length > 0 
    ? (parseFloat(formData.rent_amount) / room.tenants.length).toFixed(2)
    : 0

  const perTenantElectricity = formData.electricity && room.tenants?.length > 0 
    ? (parseFloat(formData.electricity) / room.tenants.length).toFixed(2)
    : 0

  const perTenantWater = formData.water && room.tenants?.length > 0 
    ? (parseFloat(formData.water) / room.tenants.length).toFixed(2)
    : 0

  const paymentMethods = [
    { value: 'cash', label: 'Cash' },
    { value: 'gcash', label: 'GCash' },
    { value: 'bank_transfer', label: 'Bank Transfer' },
    { value: 'online', label: 'Online Payment' }
  ]

  const monthOptions = []
  const currentDate = new Date()
  for (let i = 0; i < 12; i++) {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1)
    const value = date.toISOString().slice(0, 7)
    const label = date.toLocaleString('default', { month: 'long', year: 'numeric' })
    monthOptions.push({ value, label })
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Mark ${room.number} as Paid`} size="md">
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Room Info */}
        <div className="bg-surface-container-low rounded-xl p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-primary-container flex items-center justify-center">
              <span className="text-xl font-bold text-primary">{room.number}</span>
            </div>
            <div>
              <p className="font-bold text-on-surface">Room {room.number}</p>
              <p className="text-xs text-on-surface-variant capitalize">{room.type} - ₱{room.rent_price?.toLocaleString()}/month</p>
            </div>
          </div>
          
          {/* Tenants */}
          {room.tenants && room.tenants.length > 0 && (
            <div>
              <p className="text-xs text-on-surface-variant mb-2">
                {room.tenants.length} tenant{room.tenants.length > 1 ? 's' : ''} - Payment will be split equally:
              </p>
              <div className="flex -space-x-2">
                {room.tenants.slice(0, 5).map((tenant) => (
                  <div 
                    key={tenant.id}
                    className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold border-2 border-surface-container-low"
                    title={tenant.name}
                  >
                    {tenant.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                ))}
                {room.tenants.length > 5 && (
                  <div className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-xs font-bold">
                    +{room.tenants.length - 5}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Month */}
        <Select
          label="Month"
          icon="calendar_today"
          options={monthOptions}
          value={formData.month}
          onChange={(val) => setFormData({ ...formData, month: val })}
        />

        {/* Payment Amounts */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            label="Rent (₱)"
            type="number"
            icon="home"
            value={formData.rent_amount}
            onChange={(e) => setFormData({ ...formData, rent_amount: e.target.value })}
            placeholder="0"
          />
          <Input
            label="Electricity (₱)"
            type="number"
            icon="bolt"
            value={formData.electricity}
            onChange={(e) => setFormData({ ...formData, electricity: e.target.value })}
            placeholder="0"
          />
          <Input
            label="Water (₱)"
            type="number"
            icon="water_drop"
            value={formData.water}
            onChange={(e) => setFormData({ ...formData, water: e.target.value })}
            placeholder="0"
          />
        </div>

        {/* Payment Method */}
        <Select
          label="Payment Method"
          icon="payments"
          options={paymentMethods}
          value={formData.payment_method}
          onChange={(val) => setFormData({ ...formData, payment_method: val })}
        />

        {/* Per Tenant Preview */}
        {(parseFloat(formData.rent_amount) > 0 || parseFloat(formData.electricity) > 0 || parseFloat(formData.water) > 0) && (
          <div className="bg-primary-container/30 rounded-xl p-4">
            <p className="text-xs font-semibold text-on-primary-container mb-2">Each tenant pays:</p>
            <div className="grid grid-cols-3 gap-2 text-center">
              {perTenantRent > 0 && (
                <div className="bg-white/50 rounded-lg p-2">
                  <p className="text-xs text-on-primary-container/70">Rent</p>
                  <p className="font-bold text-primary">₱{perTenantRent}</p>
                </div>
              )}
              {perTenantElectricity > 0 && (
                <div className="bg-white/50 rounded-lg p-2">
                  <p className="text-xs text-on-primary-container/70">Electricity</p>
                  <p className="font-bold text-primary">₱{perTenantElectricity}</p>
                </div>
              )}
              {perTenantWater > 0 && (
                <div className="bg-white/50 rounded-lg p-2">
                  <p className="text-xs text-on-primary-container/70">Water</p>
                  <p className="font-bold text-primary">₱{perTenantWater}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <p className="text-sm text-error flex items-center gap-1">
            <span className="material-symbols-outlined text-xs">error</span>
            {error}
          </p>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button type="submit" disabled={saving} className="flex-1">
            {saving ? 'Processing...' : 'Mark as Paid'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export default MarkPaidModal
