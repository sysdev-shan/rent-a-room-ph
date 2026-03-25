import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import SearchModal from '../ui/SearchModal'
import { useAuth } from '../../context/AuthContext'
import { getApi } from '../../api'

const getInitials = (name) => {
  if (!name) return 'A'
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
}

const TopNav = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [showSearch, setShowSearch] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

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

  useEffect(() => {
    fetchUnreadCount()
    const interval = setInterval(fetchUnreadCount, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchUnreadCount = async () => {
    try {
      const api = getApi()
      const notifications = await api.getNotifications()
      const unread = notifications.filter(n => !n.read).length
      setUnreadCount(unread)
    } catch (error) {
      console.error('Failed to fetch unread count')
    }
  }

  return (
    <>
      <header className="hidden lg:flex lg:fixed lg:top-0 lg:right-0 lg:w-[calc(100%-16rem)] lg:z-40 lg:h-16 lg:px-8 items-center justify-between glass-nav border-b border-outline-variant/10">
        {/* Search Bar */}
        <div className="flex items-center flex-1 max-w-md">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowSearch(true)}
            className="w-full flex items-center gap-3 px-4 py-2 bg-surface-container-high border-none rounded-full text-sm text-on-surface-variant transition-all"
          >
            <span className="material-symbols-outlined text-sm">search</span>
            <span className="flex-1 text-left">Search rooms, tenants, or payments...</span>
            <kbd className="px-1.5 py-0.5 bg-surface-container-low rounded text-xs">⌘K</kbd>
          </motion.button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-4">
          {/* Notification Button */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate('/notifications')}
            className="relative p-2 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors"
          >
            <span className="material-symbols-outlined">notifications</span>
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[20px] h-[20px] px-1 bg-error text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </motion.button>

          {/* Settings Button */}
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate('/settings')}
            className="p-2 rounded-full text-on-surface-variant hover:text-primary hover:bg-surface-container-low transition-colors"
          >
            <span className="material-symbols-outlined">settings</span>
          </motion.button>

          {/* Divider */}
          <div className="h-8 w-[1px] bg-outline-variant/30"></div>

          {/* User Info */}
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-black text-primary font-headline leading-tight">{user?.name || 'Admin'}</p>
            </div>
            {user?.avatar ? (
              <img
                alt="Manager Profile"
                src={user.avatar}
                className="w-8 h-8 rounded-full border-2 border-primary-container object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full border-2 border-primary-container bg-primary-container flex items-center justify-center">
                <span className="text-xs font-bold text-primary">{getInitials(user?.name)}</span>
              </div>
            )}
          </div>
        </div>
      </header>

      <SearchModal isOpen={showSearch} onClose={() => setShowSearch(false)} />
    </>
  )
}

export default TopNav
