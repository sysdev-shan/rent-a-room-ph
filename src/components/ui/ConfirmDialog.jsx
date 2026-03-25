import { motion, AnimatePresence } from 'framer-motion'
import Button from './Button'

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  loading = false,
  confirmLabel = 'Delete',
  danger = false
}) {
  const iconMap = {
    danger: {
      icon: 'delete_forever',
      bgColor: 'bg-error-container',
      iconColor: 'text-error'
    },
    warning: {
      icon: 'warning',
      bgColor: 'bg-tertiary-container',
      iconColor: 'text-tertiary'
    },
    info: {
      icon: 'help',
      bgColor: 'bg-primary-container',
      iconColor: 'text-primary'
    }
  }

  const effectiveVariant = danger ? 'danger' : variant
  const config = iconMap[effectiveVariant] || iconMap.info

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-on-surface/30 backdrop-blur-sm"
          />

          {/* Dialog */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="relative w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-ambient overflow-hidden"
          >
            <div className="p-8 text-center">
              {/* Icon */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 200 }}
                className={`w-16 h-16 ${config.bgColor} rounded-full flex items-center justify-center mx-auto mb-6`}
              >
                <span className={`material-symbols-outlined text-3xl ${config.iconColor}`}>
                  {config.icon}
                </span>
              </motion.div>

              {/* Title */}
              <h3 className="text-xl font-bold font-headline text-on-surface mb-3">
                {title}
              </h3>

              {/* Message */}
              <p className="text-on-surface-variant text-sm leading-relaxed mb-8">
                {message}
              </p>

              {/* Actions */}
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={onClose}
                  disabled={loading}
                  className="flex-1"
                >
                  {cancelText}
                </Button>
                <Button
                  variant={danger ? 'primary' : variant === 'warning' ? 'tertiary' : 'primary'}
                  onClick={onConfirm}
                  disabled={loading}
                  loading={loading}
                  className="flex-1"
                >
                  {confirmLabel}
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
