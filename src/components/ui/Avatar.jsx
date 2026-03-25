import { useState } from 'react'
import { motion } from 'framer-motion'

export default function Avatar({ 
  src, 
  name = '', 
  size = 'md',
  className = '',
  showStatus = null // 'online' | 'offline' | 'busy' | null
}) {
  const [imageError, setImageError] = useState(false)

  const sizes = {
    xs: { container: 'w-6 h-6', text: 'text-[8px]', icon: 'text-xs' },
    sm: { container: 'w-8 h-8', text: 'text-[10px]', icon: 'text-sm' },
    md: { container: 'w-10 h-10', text: 'text-xs', icon: 'text-sm' },
    lg: { container: 'w-14 h-14', text: 'text-sm', icon: 'text-lg' },
    xl: { container: 'w-20 h-20', text: 'text-lg', icon: 'text-2xl' }
  }

  const sizeConfig = sizes[size] || sizes.md

  const getInitials = (name) => {
    if (!name) return '?'
    const parts = name.trim().split(' ')
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    }
    return name.slice(0, 2).toUpperCase()
  }

  const statusColors = {
    online: 'bg-secondary',
    offline: 'bg-outline',
    busy: 'bg-error'
  }

  return (
    <div className={`relative inline-block ${className}`}>
      <motion.div
        whileHover={{ scale: 1.05 }}
        className={`
          ${sizeConfig.container} 
          rounded-full overflow-hidden 
          border-2 border-primary-container
          bg-gradient-to-br from-primary to-primary-container
          flex items-center justify-center
        `}
      >
        {src && !imageError ? (
          <img
            src={src}
            alt={name}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className={`${sizeConfig.text} font-bold text-white`}>
            {getInitials(name)}
          </span>
        )}
      </motion.div>

      {/* Status Indicator */}
      {showStatus && (
        <span 
          className={`
            absolute bottom-0 right-0 
            w-3 h-3 rounded-full border-2 border-surface-container-lowest
            ${statusColors[showStatus] || statusColors.offline}
            ${size === 'xs' || size === 'sm' ? 'w-2 h-2' : ''}
          `}
        />
      )}
    </div>
  )
}
