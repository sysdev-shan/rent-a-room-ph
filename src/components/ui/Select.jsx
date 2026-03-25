import { forwardRef, useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const Select = forwardRef(({
  label,
  error,
  helper,
  options = [],
  placeholder = 'Select an option',
  icon,
  className = '',
  containerClassName = '',
  value,
  onChange,
  ...props
}, ref) => {
  const [isOpen, setIsOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const containerRef = useRef(null)

  const selectedOption = options.find(opt => opt.value === value)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault()
        setIsOpen(true)
      }
      return
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setHighlightedIndex(prev => 
          prev < options.length - 1 ? prev + 1 : 0
        )
        break
      case 'ArrowUp':
        e.preventDefault()
        setHighlightedIndex(prev => 
          prev > 0 ? prev - 1 : options.length - 1
        )
        break
      case 'Enter':
        e.preventDefault()
        if (highlightedIndex >= 0 && options[highlightedIndex]) {
          onChange?.(options[highlightedIndex].value)
          setIsOpen(false)
        }
        break
      case 'Escape':
        setIsOpen(false)
        break
    }
  }

  return (
    <div ref={containerRef} className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && (
        <label className="text-sm font-medium text-on-surface-variant">
          {label}
        </label>
      )}
      
      <div className="relative">
        {icon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg z-10">
            {icon}
          </span>
        )}
        
        <button
          ref={ref}
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          onKeyDown={handleKeyDown}
          className={`
            w-full px-4 py-3 ${icon ? 'pl-10' : ''} pr-10
            bg-surface-container-high rounded-xl
            text-left
            transition-all duration-200
            outline-none
            ${isOpen ? 'border-b-2 border-primary' : 'border-b-2 border-transparent'}
            ${error ? 'border-b-2 border-error' : ''}
            ${props.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            ${className}
          `}
          disabled={props.disabled}
          {...props}
        >
          <span className={selectedOption ? 'text-on-surface' : 'text-on-surface-variant/50'}>
            {selectedOption?.label || placeholder}
          </span>
          
          <span className={`absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
            expand_more
          </span>
        </button>
        
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
              className="absolute top-full left-0 right-0 mt-2 bg-surface-container-low rounded-xl shadow-ambient overflow-hidden z-50"
            >
              <div className="max-h-60 overflow-y-auto">
                {options.map((option, index) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      onChange?.(option.value)
                      setIsOpen(false)
                    }}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    className={`
                      w-full px-4 py-2.5 text-left
                      transition-colors duration-100
                      ${option.value === value ? 'bg-primary-container text-on-primary-container' : 'text-on-surface hover:bg-surface-container-low'}
                      ${highlightedIndex === index ? 'bg-surface-container-high' : ''}
                    `}
                  >
                    {option.icon && (
                      <span className="material-symbols-outlined text-sm mr-2">{option.icon}</span>
                    )}
                    {option.label}
                    {option.description && (
                      <span className="block text-xs text-on-surface-variant mt-0.5">{option.description}</span>
                    )}
                  </button>
                ))}
                
                {options.length === 0 && (
                  <div className="px-4 py-6 text-center text-on-surface-variant text-sm">
                    No options available
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      {error && (
        <p className="text-xs text-error flex items-center gap-1">
          <span className="material-symbols-outlined text-xs">error</span>
          {error}
        </p>
      )}
      
      {helper && !error && (
        <p className="text-xs text-on-surface-variant">{helper}</p>
      )}
    </div>
  )
})

Select.displayName = 'Select'

export default Select
