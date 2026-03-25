import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import Skeleton from '../components/ui/Skeleton'
import { getApi } from '../api'

const Notifications = () => {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    fetchNotifications()
  }, [])

  const fetchNotifications = async () => {
    try {
      const api = getApi()
      const data = await api.getNotifications()
      setNotifications(data)
    } catch (err) {
      setNotifications([])
    } finally {
      setLoading(false)
    }
  }

  const markAsRead = async (id) => {
    try {
      const api = getApi()
      await api.markNotificationRead(id)
      setNotifications(prev => 
        prev.map(n => n.id === id ? { ...n, read: true } : n)
      )
    } catch (err) {
      console.error('Failed to mark as read')
    }
  }

  const markAllAsRead = async () => {
    try {
      const api = getApi()
      await api.markAllNotificationsRead()
      setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    } catch (err) {
      console.error('Failed to mark all as read')
    }
  }

  const deleteNotification = async (id) => {
    try {
      const api = getApi()
      await api.deleteNotification(id)
      setNotifications(prev => prev.filter(n => n.id !== id))
    } catch (err) {
      console.error('Failed to delete notification')
    }
  }

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'payment': return 'payments'
      case 'maintenance': return 'build'
      case 'room': return 'meeting_room'
      case 'tenant': return 'person'
      default: return 'notifications'
    }
  }

  const getNotificationColor = (type) => {
    switch (type) {
      case 'payment': return 'text-secondary'
      case 'maintenance': return 'text-tertiary'
      case 'room': return 'text-primary'
      case 'tenant': return 'text-secondary-container'
      default: return 'text-on-surface-variant'
    }
  }

  const filteredNotifications = notifications.filter(n => {
    if (filter === 'unread') return !n.read
    if (filter === 'read') return n.read
    return true
  })

  const unreadCount = notifications.filter(n => !n.read).length

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton variant="text" width={200} height={32} />
          <Skeleton variant="rect" width={140} height={40} />
        </div>
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} variant="card" height={100} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-on-surface font-headline">Notifications</h1>
          <p className="text-on-surface-variant mt-1">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'All caught up!'}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" icon="done_all" onClick={markAllAsRead}>
            Mark all as read
          </Button>
        )}
      </div>

      <div className="flex gap-2">
        {[
          { value: 'all', label: 'All' },
          { value: 'unread', label: 'Unread', count: unreadCount },
          { value: 'read', label: 'Read' }
        ].map(tab => (
          <button
            key={tab.value}
            onClick={() => setFilter(tab.value)}
            className={`
              px-4 py-2 rounded-xl text-sm font-medium transition-all
              ${filter === tab.value 
                ? 'bg-primary-container text-on-primary-container' 
                : 'text-on-surface-variant hover:bg-surface-container-low'
              }
            `}
          >
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span className="ml-2 px-2 py-0.5 rounded-full text-xs bg-primary text-white">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {filteredNotifications.length === 0 ? (
        <EmptyState
          icon="notifications_none"
          title={filter === 'unread' ? 'No unread notifications' : 'No notifications'}
          description={filter === 'unread' ? 'You\'re all caught up!' : 'Notifications will appear here'}
        />
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notification, index) => (
            <motion.div
              key={notification.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card 
                className={`${!notification.read ? 'bg-primary-container/30' : ''} transition-colors`}
              >
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center ${getNotificationColor(notification.type)}`}>
                    <span className="material-symbols-outlined">{getNotificationIcon(notification.type)}</span>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-semibold text-on-surface">{notification.title}</h3>
                        <p className="text-sm text-on-surface-variant mt-0.5">{notification.message}</p>
                        <p className="text-xs text-on-surface-variant/70 mt-1">{notification.time_ago}</p>
                      </div>
                      {!notification.read && (
                        <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-2" />
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1">
                    {!notification.read && (
                      <Button 
                        variant="ghost" 
                        size="sm"
                        icon="check"
                        onClick={() => markAsRead(notification.id)}
                        className="text-xs"
                      >
                        Read
                      </Button>
                    )}
                    <Button 
                      variant="ghost" 
                      size="sm"
                      icon="close"
                      onClick={() => deleteNotification(notification.id)}
                      className="text-on-surface-variant"
                    />
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Notifications
