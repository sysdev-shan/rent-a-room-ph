import { forwardRef, useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const Dropdown = forwardRef(({
  trigger,
  children,
  align = 'left',
  width = 'w-56',
  className = '',
  ...props
}, ref) => {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const alignClasses = {
    left: 'left-0',
    right: 'right-0',
    center: 'left-1/2 -translate-x-1/2'
  }

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`} {...props}>
      <div onClick={() => setIsOpen(!isOpen)}>
        {trigger}
      </div>
      
      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={ref}
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className={`absolute top-full mt-2 ${alignClasses[align]} ${width} bg-surface-container-low rounded-xl shadow-ambient overflow-hidden z-50`}
            onClick={() => setIsOpen(false)}
          >
            <div onClick={(e) => e.stopPropagation()}>
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
})

Dropdown.displayName = 'Dropdown'

export const DropdownItem = ({ 
  children, 
  icon, 
  danger = false, 
  disabled = false,
  onClick,
  className = ''
}) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        w-full px-4 py-2.5 flex items-center gap-3 text-left
        transition-colors duration-100
        ${disabled 
          ? 'opacity-50 cursor-not-allowed text-on-surface-variant' 
          : danger 
            ? 'text-error hover:bg-error-container' 
            : 'text-on-surface hover:bg-surface-container-low'
        }
        ${className}
      `}
    >
      {icon && (
        <span className="material-symbols-outlined text-lg">{icon}</span>
      )}
      {children}
    </button>
  )
}

export const DropdownDivider = () => {
  return (
    <div className="h-px bg-outline-variant/30 my-1" />
  )
}

Dropdown.Item = DropdownItem
Dropdown.Divider = DropdownDivider

export default Dropdown
