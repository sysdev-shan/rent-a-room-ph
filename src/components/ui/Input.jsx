import { motion } from 'framer-motion'
import { forwardRef, useState } from 'react'

const Input = forwardRef(({
  label,
  error,
  helper,
  icon,
  className = '',
  containerClassName = '',
  ...props
}, ref) => {
  const [focused, setFocused] = useState(false)

  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && (
        <label className="text-sm font-medium text-on-surface-variant">
          {label}
        </label>
      )}
      
      <div className="relative">
        {icon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg">
            {icon}
          </span>
        )}
        
        <input
          ref={ref}
          onFocus={(e) => {
            setFocused(true)
            props.onFocus?.(e)
          }}
          onBlur={(e) => {
            setFocused(false)
            props.onBlur?.(e)
          }}
          className={`
            w-full px-4 py-3 ${icon ? 'pl-10' : ''} 
            bg-surface-container-high rounded-xl
            text-on-surface placeholder:text-on-surface-variant/50
            transition-all duration-200
            outline-none
            ${focused ? 'border-b-2 border-primary' : 'border-b-2 border-transparent'}
            ${error ? 'border-b-2 border-error' : ''}
            ${props.disabled ? 'opacity-50 cursor-not-allowed' : ''}
            ${className}
          `}
          {...props}
        />
      </div>
      
      {error && (
        <motion.p 
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-xs text-error flex items-center gap-1"
        >
          <span className="material-symbols-outlined text-xs">error</span>
          {error}
        </motion.p>
      )}
      
      {helper && !error && (
        <p className="text-xs text-on-surface-variant">{helper}</p>
      )}
    </div>
  )
})

Input.displayName = 'Input'

export default Input
