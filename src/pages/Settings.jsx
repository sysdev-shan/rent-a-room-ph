import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Modal from '../components/ui/Modal'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../context/AuthContext'
import { getApi } from '../api'

const Settings = () => {
  const { user, logout, updateUser } = useAuth()
  const { success, error } = useToast()
  const [activeSection, setActiveSection] = useState('profile')
  const [saving, setSaving] = useState(false)
  const fileInputRef = useRef(null)

  const [profileData, setProfileData] = useState({
    name: user?.name || 'Admin User',
    email: user?.email || 'admin@rentaroom.ph',
    phone: user?.phone || '(+63) 912 345 6789',
    address: user?.address || 'Manila, Philippines'
  })
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || null)

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [passwordError, setPasswordError] = useState('')

  const [notifications, setNotifications] = useState({
    emailPayments: true,
    emailMaintenance: true,
    emailReports: false,
    pushPayments: true,
    pushMaintenance: true
  })

  const [dataStats, setDataStats] = useState({ rooms: 0, tenants: 0, payments: 0, notifications: 0 })
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadDataStats()
  }, [])

  const loadDataStats = async () => {
    try {
      const api = getApi()
      const stats = await api.getDataStats()
      setDataStats(stats)
    } catch (err) {
      console.error('Error loading data stats:', err)
    }
  }

  const handleDeleteAllData = async () => {
    if (deleteConfirmText !== 'DELETE ALL') {
      error('Please type "DELETE ALL" to confirm')
      return
    }

    try {
      setDeleting(true)
      const api = getApi()
      const result = await api.deleteAllData()
      success(`Deleted ${result.results.rooms} rooms, ${result.results.tenants} tenants, ${result.results.payments} payments`)
      setShowDeleteModal(false)
      setDeleteConfirmText('')
      loadDataStats()
    } catch (err) {
      error(err.message || 'Failed to delete data')
    } finally {
      setDeleting(false)
    }
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const api = getApi()
      const updatedUser = await api.updateProfile({
        name: profileData.name,
        email: profileData.email
      })
      
      if (avatarPreview && avatarPreview.startsWith('data:image/')) {
        await api.updateAvatar(avatarPreview)
        updateUser({ name: profileData.name, email: profileData.email, avatar: avatarPreview })
      } else {
        updateUser({ name: profileData.name, email: profileData.email })
      }
      
      success('Profile updated successfully')
    } catch (err) {
      error(err.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        error('Image must be less than 2MB')
        return
      }
      const reader = new FileReader()
      reader.onloadend = () => {
        setAvatarPreview(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setPasswordError('')

    if (!passwordData.currentPassword) {
      setPasswordError('Current password is required')
      return
    }

    if (!passwordData.newPassword) {
      setPasswordError('New password is required')
      return
    }

    if (passwordData.newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters')
      return
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('Passwords do not match')
      return
    }

    setSaving(true)
    try {
      const api = getApi()
      await api.changePassword(passwordData.currentPassword, passwordData.newPassword)
      success('Password changed successfully')
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err) {
      error(err.message || 'Failed to change password')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveNotifications = async () => {
    setSaving(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      success('Notification preferences saved')
    } catch (err) {
      error('Failed to save preferences')
    } finally {
      setSaving(false)
    }
  }

  const sections = [
    { id: 'profile', label: 'Profile', icon: 'person' },
    { id: 'notifications', label: 'Notifications', icon: 'notifications' },
    { id: 'security', label: 'Security', icon: 'lock' }
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-on-surface font-headline">Settings</h1>
        <p className="text-on-surface-variant mt-1">Manage your account and preferences</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <Card className="lg:w-64 shrink-0">
          <nav className="space-y-1">
            {sections.map(section => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={`
                  w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all
                  ${activeSection === section.id 
                    ? 'bg-primary-container text-on-primary-container' 
                    : 'text-on-surface-variant hover:bg-surface-container-low'
                  }
                `}
              >
                <span className="material-symbols-outlined">{section.icon}</span>
                <span className="font-medium">{section.label}</span>
              </button>
            ))}
          </nav>
        </Card>

        <div className="flex-1">
          {activeSection === 'profile' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card>
                <h2 className="text-lg font-bold text-on-surface mb-6">Profile Information</h2>
                <form onSubmit={handleSaveProfile} className="space-y-6">
                  {/* Photo */}
                  <div className="flex items-center gap-6">
                    <div className="relative">
                      {avatarPreview ? (
                        <img 
                          src={avatarPreview} 
                          alt="Profile" 
                          className="w-20 h-20 rounded-full object-cover border-2 border-primary-container"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-full bg-primary-container flex items-center justify-center border-2 border-primary-container">
                          <span className="text-3xl font-bold text-primary">
                            {profileData.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                          </span>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center shadow-lg hover:bg-primary/90 transition-colors"
                      >
                        <span className="material-symbols-outlined text-sm">camera_alt</span>
                      </button>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                    <div>
                      <p className="font-medium text-on-surface">Profile Photo</p>
                      <p className="text-xs text-on-surface-variant">JPG, PNG or GIF. Max 2MB.</p>
                      {avatarPreview && (
                        <p className="text-xs text-primary mt-1">New photo selected - will save on "Save Changes"</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="Full Name"
                      icon="person"
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                    />
                    <Input
                      label="Email"
                      type="email"
                      icon="mail"
                      value={profileData.email}
                      onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                    />
                    <Input
                      label="Phone"
                      icon="phone"
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                    />
                    <Input
                      label="Address"
                      icon="location_on"
                      value={profileData.address}
                      onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                    />
                  </div>

                  <div className="flex justify-end pt-4 border-t border-outline-variant/20">
                    <Button type="submit" disabled={saving}>
                      {saving ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                </form>
              </Card>
            </motion.div>
          )}

          {activeSection === 'notifications' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card>
                <h2 className="text-lg font-bold text-on-surface mb-6">Notification Preferences</h2>
                
                <div className="space-y-6">
                  <div>
                    <h3 className="font-semibold text-on-surface mb-4">Email Notifications</h3>
                    <div className="space-y-4">
                      {[
                        { key: 'emailPayments', label: 'Payment received', description: 'Get notified when a tenant makes a payment' },
                        { key: 'emailMaintenance', label: 'Maintenance requests', description: 'Get notified of new maintenance requests' },
                        { key: 'emailReports', label: 'Monthly reports', description: 'Receive monthly summary reports' }
                      ].map(item => (
                        <div key={item.key} className="flex items-center justify-between p-4 bg-surface-container-low rounded-xl">
                          <div>
                            <p className="font-medium text-on-surface">{item.label}</p>
                            <p className="text-sm text-on-surface-variant">{item.description}</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notifications[item.key]}
                              onChange={(e) => setNotifications({ ...notifications, [item.key]: e.target.checked })}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-surface-container-high peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-outline-variant/20">
                    <Button onClick={handleSaveNotifications} disabled={saving}>
                      {saving ? 'Saving...' : 'Save Preferences'}
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          )}

          {activeSection === 'security' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card>
                <h2 className="text-lg font-bold text-on-surface mb-6">Security Settings</h2>
                
                <div className="space-y-6">
                  <div>
                    <h3 className="font-semibold text-on-surface mb-4">Change Password</h3>
                    <form onSubmit={handleChangePassword} className="space-y-4">
                      <Input
                        label="Current Password"
                        type="password"
                        icon="lock"
                        placeholder="Enter current password"
                        value={passwordData.currentPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      />
                      <Input
                        label="New Password"
                        type="password"
                        icon="lock"
                        placeholder="Enter new password"
                        value={passwordData.newPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                      />
                      <Input
                        label="Confirm New Password"
                        type="password"
                        icon="lock"
                        placeholder="Confirm new password"
                        value={passwordData.confirmPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                        error={passwordError}
                      />
                      {passwordError && (
                        <p className="text-sm text-error flex items-center gap-1">
                          <span className="material-symbols-outlined text-xs">error</span>
                          {passwordError}
                        </p>
                      )}
                      <Button type="submit" disabled={saving}>
                        {saving ? 'Changing...' : 'Change Password'}
                      </Button>
                    </form>
                  </div>

                  <div className="pt-6 border-t border-outline-variant/20">
                    <h3 className="font-semibold text-on-surface mb-2">Active Sessions</h3>
                    <p className="text-sm text-on-surface-variant mb-4">
                      These devices are currently logged into your account.
                    </p>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-4 bg-surface-container-low rounded-xl">
                        <div className="flex items-center gap-3">
                          <span className="material-symbols-outlined text-on-surface-variant">computer</span>
                          <div>
                            <p className="font-medium text-on-surface">Current Device</p>
                            <p className="text-xs text-on-surface-variant">Manila, Philippines • Active now</p>
                          </div>
                        </div>
                        <span className="px-2 py-1 bg-secondary-container text-secondary text-xs rounded-full">Active</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          )}
        </div>
      </div>

      {/* Danger Zone */}
      <Card className="border-2 border-error/30">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-full bg-error-container/20 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-error">warning</span>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-on-surface font-headline">Danger Zone</h3>
            <p className="text-sm text-on-surface-variant mt-1">
              Irreversible actions. All data will be permanently deleted.
            </p>
            
            <div className="mt-4 p-4 bg-surface-container-low rounded-xl">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <p className="font-medium text-on-surface">Current Data</p>
                  <p className="text-xs text-on-surface-variant mt-1">
                    {dataStats.rooms} rooms • {dataStats.tenants} tenants • {dataStats.payments} payments
                  </p>
                </div>
                <Button 
                  variant="danger" 
                  size="sm"
                  icon="delete_forever"
                  onClick={() => setShowDeleteModal(true)}
                >
                  Delete All Data
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false)
          setDeleteConfirmText('')
        }}
        title="Delete All Data"
        size="sm"
      >
        <div className="space-y-4">
          <div className="p-4 bg-error-container/20 rounded-xl border border-error/30">
            <p className="text-sm text-on-error-container">
              This will permanently delete:
            </p>
            <ul className="text-sm text-on-error-container mt-2 space-y-1">
              <li>• {dataStats.rooms} rooms</li>
              <li>• {dataStats.tenants} tenants</li>
              <li>• {dataStats.payments} payments</li>
              <li>• {dataStats.notifications} notifications</li>
              <li>• All activity history</li>
            </ul>
          </div>
          
          <p className="text-sm text-on-surface-variant">
            This action cannot be undone. Type <strong>DELETE ALL</strong> to confirm:
          </p>
          
          <input
            type="text"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder="Type DELETE ALL"
            className="w-full px-4 py-3 bg-surface-container-high border-2 border-error/50 rounded-xl text-sm focus:ring-2 focus:ring-error focus:border-error transition-all"
          />
          
          <div className="flex gap-3 pt-2">
            <Button 
              variant="outline" 
              onClick={() => {
                setShowDeleteModal(false)
                setDeleteConfirmText('')
              }}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button 
              variant="danger" 
              onClick={handleDeleteAllData}
              disabled={deleteConfirmText !== 'DELETE ALL' || deleting}
              className="flex-1"
            >
              {deleting ? 'Deleting...' : 'Delete Everything'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default Settings
