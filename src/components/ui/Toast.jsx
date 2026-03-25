import { createContext, useContext, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const generateId = () => Math.random().toString(36).substring(2, 15)

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const showToast = useCallback(({ type = 'info', message, duration = 4000 }) => {
    const id = generateId()
    const toast = { id, type, message, duration }
    
    setToasts(prev => [...prev.slice(-2), toast]) // Keep max 3 toasts
    
    if (duration > 0) {
      setTimeout(() => {
        removeToast(id)
      }, duration)
    }
    
    return id
  }, [])

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(toast => toast.id !== id))
  }, [])

  const success = useCallback((message, duration) => {
    return showToast({ type: 'success', message, duration })
  }, [showToast])

  const error = useCallback((message, duration) => {
    return showToast({ type: 'error', message, duration })
  }, [showToast])

  const warning = useCallback((message, duration) => {
    return showToast({ type: 'warning', message, duration })
  }, [showToast])

  const info = useCallback((message, duration) => {
    return showToast({ type: 'info', message, duration })
  }, [showToast])

  return (
    <ToastContext.Provider value={{ showToast, removeToast, success, error, warning, info }}>
      {children}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </ToastContext.Provider>
  )
}

function ToastContainer({ toasts, removeToast }) {
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-3 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
        ))}
      </AnimatePresence>
    </div>
  )
}

function Toast({ toast, onClose }) {
  const icons = {
    success: 'check_circle',
    error: 'error',
    warning: 'warning',
    info: 'info'
  }

  const colors = {
    success: {
      bg: 'bg-secondary-container',
      text: 'text-on-secondary-container',
      icon: 'text-secondary'
    },
    error: {
      bg: 'bg-error-container',
      text: 'text-on-error-container',
      icon: 'text-error'
    },
    warning: {
      bg: 'bg-tertiary-container',
      text: 'text-on-tertiary-container',
      icon: 'text-tertiary'
    },
    info: {
      bg: 'bg-primary-container',
      text: 'text-on-primary-container',
      icon: 'text-primary'
    }
  }

  const color = colors[toast.type] || colors.info

  return (
    <motion.div
      initial={{ opacity: 0, x: 100, scale: 0.9 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 100, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      className={`
        pointer-events-auto w-[360px] max-w-[calc(100vw-2rem)] 
        ${color.bg} ${color.text}
        rounded-xl p-4 shadow-ambient flex items-start gap-3
      `}
    >
      <span className={`material-symbols-outlined ${color.icon} text-xl shrink-0`}>
        {icons[toast.type]}
      </span>
      
      <p className="flex-1 text-sm font-medium">{toast.message}</p>
      
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={onClose}
        className={`shrink-0 p-1 rounded-lg hover:bg-white/20 transition-colors ${color.text}`}
      >
        <span className="material-symbols-outlined text-sm">close</span>
      </motion.button>
    </motion.div>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}
