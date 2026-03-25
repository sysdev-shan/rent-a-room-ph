import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { getApi } from '../../api'

const MobileHeader = ({ onMenuClick }) => {
  const navigate = useNavigate()
  const [unreadCount, setUnreadCount] = useState(0)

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
    <header 
      className="lg:hidden fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-4 bg-surface/85 backdrop-blur-xl border-b border-outline-variant/15"
      style={{ 
        paddingTop: 'calc(env(safe-area-inset-top) + 12px)',
        paddingBottom: '12px',
        height: 'auto'
      }}
    >
      <div className="flex items-center gap-3">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={onMenuClick}
          className="text-primary"
        >
          <span className="material-symbols-outlined">menu</span>
        </motion.button>
        <h1 className="font-headline font-bold text-lg tracking-tight text-primary">
          Rent a Room PH
        </h1>
      </div>
      
      <div className="flex items-center gap-2">
        {/* Notifications */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/notifications')}
          className="relative p-2 rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors"
        >
          <span className="material-symbols-outlined">notifications</span>
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-error text-white text-[10px] font-bold rounded-full flex items-center justify-center">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </motion.button>

        {/* Settings */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => navigate('/settings')}
          className="p-2 rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors"
        >
          <span className="material-symbols-outlined">settings</span>
        </motion.button>
      </div>
    </header>
  )
}

export default MobileHeader
