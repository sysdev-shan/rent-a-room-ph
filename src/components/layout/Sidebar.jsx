import { NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../../context/AuthContext'
import { useState, useEffect } from 'react'
import SearchModal from '../ui/SearchModal'

const getInitials = (name) => {
  if (!name) return 'A'
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
}

const navItems = [
  { path: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
  { path: '/rooms', icon: 'bed', label: 'Rooms' },
  { path: '/tenants', icon: 'people', label: 'Tenants' },
  { path: '/payments', icon: 'payments', label: 'Payments' },
  { path: '/maintenance', icon: 'build', label: 'Maintenance' }
]

const bottomNavItems = [
  { path: '/notifications', icon: 'notifications', label: 'Notifications' },
  { path: '/settings', icon: 'settings', label: 'Settings' }
]

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [showSearch, setShowSearch] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setShowSearch(true)
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
    onClose?.()
  }

  const handleNavClick = (path) => {
    navigate(path)
    onClose?.()
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:left-0 lg:top-0 lg:h-screen lg:w-64 bg-surface-container-low z-50 py-8 px-4">
        {/* Logo */}
        <div className="mb-10 px-2">
          <h1 className="text-xl font-bold text-on-surface font-headline tracking-tight">
            Rent a Room PH
          </h1>
          <p className="text-xs text-tertiary font-medium mt-1">Property Manager</p>
        </div>

        {/* Search Button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowSearch(true)}
          className="w-full mb-6 py-2.5 px-4 bg-surface-container-high rounded-xl text-on-surface-variant text-sm flex items-center justify-between"
        >
          <span className="flex items-center gap-2">
            <span className="material-symbols-outlined text-sm">search</span>
            Search...
          </span>
          <kbd className="text-xs px-1.5 py-0.5 bg-surface-container-low rounded">⌘K</kbd>
        </motion.button>

        {/* Navigation */}
        <nav className="flex-1 space-y-1">
          {navItems.map((item, index) => (
            <motion.div
              key={item.path}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl font-headline font-bold text-sm tracking-tight transition-all duration-200 ${
                    isActive
                      ? 'text-primary border-l-4 border-primary bg-white/50'
                      : 'text-tertiary hover:text-primary hover:bg-surface'
                  }`
                }
              >
                <span className="material-symbols-outlined">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            </motion.div>
          ))}
        </nav>

        {/* Bottom Navigation */}
        <div className="space-y-1">
          {bottomNavItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl font-headline font-bold text-sm tracking-tight transition-all duration-200 ${
                  isActive
                    ? 'text-primary border-l-4 border-primary bg-white/50'
                    : 'text-tertiary hover:text-primary hover:bg-surface'
                }`
              }
            >
              <span className="material-symbols-outlined">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>

        {/* User Profile */}
        <div className="mt-6 px-2">
          <div className="flex items-center gap-3 mb-3">
            {user?.avatar ? (
              <img
                alt="Manager Profile"
                src={user.avatar}
                className="w-10 h-10 rounded-full border-2 border-primary-container object-cover"
              />
            ) : (
              <div className="w-10 h-10 rounded-full border-2 border-primary-container bg-primary-container flex items-center justify-center">
                <span className="text-sm font-bold text-primary">{getInitials(user?.name)}</span>
              </div>
            )}
            <div>
              <p className="text-xs font-bold text-on-surface">{user?.name || 'Admin'}</p>
              <p className="text-[10px] text-tertiary capitalize">{user?.role || 'Admin'}</p>
            </div>
          </div>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={handleLogout}
            className="w-full py-2 px-4 text-error text-sm font-semibold hover:bg-error-container/20 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-sm">logout</span>
            <span>Logout</span>
          </motion.button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="lg:hidden fixed inset-0 bg-on-surface/50 backdrop-blur-sm z-50"
            />
            
            {/* Mobile Sidebar */}
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              className="lg:hidden fixed top-0 left-0 h-full w-72 bg-surface-container-low z-50 overflow-y-auto"
              style={{ paddingTop: 'env(safe-area-inset-top)' }}
            >
              {/* Logo & Close */}
              <div 
                className="flex items-center justify-between px-4 py-6 border-b border-outline-variant/20"
                style={{ paddingTop: 'max(24px, env(safe-area-inset-top))' }}
              >
                <div>
                  <h1 className="text-xl font-bold text-on-surface font-headline tracking-tight">
                    Rent a Room PH
                  </h1>
                  <p className="text-xs text-tertiary font-medium mt-1">Property Manager</p>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-full hover:bg-surface-container-high transition-colors"
                >
                  <span className="material-symbols-outlined text-on-surface-variant">close</span>
                </button>
              </div>

              {/* Navigation */}
              <nav className="flex-1 px-4 py-6 space-y-1">
                {navItems.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-3 rounded-xl font-headline font-bold text-sm tracking-tight transition-all duration-200 ${
                        isActive
                          ? 'text-primary bg-primary-container'
                          : 'text-on-surface-variant hover:bg-surface-container-high'
                      }`
                    }
                  >
                    <span className="material-symbols-outlined">{item.icon}</span>
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>

              {/* Bottom Navigation */}
              <div className="px-4 pb-4 space-y-1">
                {bottomNavItems.map(item => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-3 rounded-xl font-headline font-bold text-sm tracking-tight transition-all duration-200 ${
                        isActive
                          ? 'text-primary bg-primary-container'
                          : 'text-on-surface-variant hover:bg-surface-container-high'
                      }`
                    }
                  >
                    <span className="material-symbols-outlined">{item.icon}</span>
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>

              {/* User Profile */}
              <div className="mx-4 mb-4 p-4 rounded-xl bg-surface-container-high">
                <div className="flex items-center gap-3 mb-3">
                  {user?.avatar ? (
                    <img
                      alt="Manager Profile"
                      src={user.avatar}
                      className="w-10 h-10 rounded-full border-2 border-primary-container object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full border-2 border-primary-container bg-primary-container flex items-center justify-center">
                      <span className="text-sm font-bold text-primary">{getInitials(user?.name)}</span>
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-bold text-on-surface">{user?.name || 'Admin'}</p>
                    <p className="text-xs text-tertiary capitalize">{user?.role || 'Admin'}</p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full py-2 px-4 text-error text-sm font-semibold hover:bg-error-container rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-sm">logout</span>
                  <span>Logout</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <SearchModal isOpen={showSearch} onClose={() => setShowSearch(false)} />
    </>
  )
}

export default Sidebar
