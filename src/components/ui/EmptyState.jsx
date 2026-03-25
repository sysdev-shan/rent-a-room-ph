import { motion } from 'framer-motion'
import Button from './Button'

const iconMap = {
  'meeting_room': 'No rooms yet',
  'person': 'No tenants yet',
  'payments': 'No payments yet',
  'build': 'No maintenance requests',
  'notifications': 'No notifications',
  'search': 'No results found',
  'inbox': 'Nothing here yet',
  'receipt_long': 'No records found',
  'warning': 'Attention needed'
}

export default function EmptyState({ 
  icon = 'inbox',
  title = 'Nothing here yet',
  description = 'Get started by adding some content.',
  action = null, // { label: string, onClick: function }
  className = ''
}) {
  const defaultTitle = iconMap[icon] || icon

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex flex-col items-center justify-center py-16 px-8 text-center ${className}`}
    >
      {/* Icon Container */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
        className="w-20 h-20 rounded-2xl bg-surface-container-low flex items-center justify-center mb-6"
      >
        <span className="material-symbols-outlined text-5xl text-outline">
          {icon}
        </span>
      </motion.div>

      {/* Title */}
      <motion.h3
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="text-lg font-bold font-headline text-on-surface mb-2"
      >
        {title || defaultTitle}
      </motion.h3>

      {/* Description */}
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-sm text-on-surface-variant max-w-sm mb-6"
      >
        {description}
      </motion.p>

      {/* Action Button */}
      {action && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <Button onClick={action.onClick} icon={action.icon}>
            {action.label}
          </Button>
        </motion.div>
      )}
    </motion.div>
  )
}
