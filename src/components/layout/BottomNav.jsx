import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'

const navItems = [
  { path: '/dashboard', icon: 'dashboard', label: 'Home' },
  { path: '/rooms', icon: 'bed', label: 'Rooms' },
  { path: '/tenants', icon: 'people', label: 'Tenants' }
]

const moreMenuItems = [
  { path: '/maintenance', icon: 'build', label: 'Maintenance' },
  { path: '/payments', icon: 'payments', label: 'Payments' },
  { path: '/notifications', icon: 'notifications', label: 'Notifications' },
  { path: '/settings', icon: 'settings', label: 'Settings' }
]

const BottomNav = () => {
  const location = useLocation()
  const [showMoreMenu, setShowMoreMenu] = useState(false)

  return (
    <>
      <nav 
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 flex justify-around items-center px-4 h-20 bg-surface/85 backdrop-blur-xl border-t border-outline-variant/15 shadow-[0_-4px_24px_rgba(0,0,0,0.04)] rounded-t-3xl"
        style={{ 
          paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
          paddingLeft: 'max(12px, env(safe-area-inset-left))',
          paddingRight: 'max(12px, env(safe-area-inset-right))'
        }}
      >
        {navItems.map((item) => {
          const isActive = location.pathname === item.path
          
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center py-2 px-3 transition-all duration-200 ${
                isActive ? 'text-primary' : 'text-outline'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeBottomNav"
                  className="absolute -top-1 w-1 h-1 bg-primary rounded-full"
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              )}
              <motion.span
                whileTap={{ scale: 0.9 }}
                className={`material-symbols-outlined mb-1 ${isActive ? 'material-symbols-filled' : ''}`}
              >
                {item.icon}
              </motion.span>
              <span className="text-[10px] font-semibold font-label">{item.label}</span>
            </NavLink>
          )
        })}

        {/* More Menu Button */}
        <button
          onClick={() => setShowMoreMenu(!showMoreMenu)}
          className={`flex flex-col items-center justify-center py-2 px-3 transition-all duration-200 relative ${
            showMoreMenu ? 'text-primary' : 'text-outline'
          }`}
        >
          {showMoreMenu && (
            <motion.div
              layoutId="activeBottomNav"
              className="absolute -top-1 w-1 h-1 bg-primary rounded-full"
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            />
          )}
          <motion.span
            whileTap={{ scale: 0.9 }}
            className={`material-symbols-outlined mb-1 ${showMoreMenu ? 'material-symbols-filled' : ''}`}
          >
            {showMoreMenu ? 'close' : 'more_horiz'}
          </motion.span>
          <span className="text-[10px] font-semibold font-label">{showMoreMenu ? 'Close' : 'More'}</span>
        </button>
      </nav>

      {/* More Menu Dropdown */}
      <AnimatePresence>
        {showMoreMenu && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMoreMenu(false)}
              className="lg:hidden fixed inset-0 z-40 bg-transparent"
            />
            
            {/* Menu */}
            <motion.div
              initial={{ opacity: 0, y: 100, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 100, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="lg:hidden fixed bottom-24 left-4 right-4 z-50 bg-surface-container-low rounded-2xl shadow-ambient overflow-hidden"
            >
              <div className="grid grid-cols-4 gap-2 p-4">
                {moreMenuItems.map((item) => {
                  const isActive = location.pathname === item.path
                  
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setShowMoreMenu(false)}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl transition-all ${
                        isActive 
                          ? 'bg-primary-container text-on-primary-container' 
                          : 'text-on-surface-variant hover:bg-surface-container-high'
                      }`}
                    >
                      <span className="material-symbols-outlined text-2xl mb-1">
                        {item.icon}
                      </span>
                      <span className="text-xs font-medium">{item.label}</span>
                    </NavLink>
                  )
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}

export default BottomNav
