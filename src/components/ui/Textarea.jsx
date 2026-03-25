import { forwardRef, useState } from 'react'

const Textarea = forwardRef(({
  label,
  error,
  helper,
  className = '',
  containerClassName = '',
  rows = 4,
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
      
      <textarea
        ref={ref}
        rows={rows}
        onFocus={(e) => {
          setFocused(true)
          props.onFocus?.(e)
        }}
        onBlur={(e) => {
          setFocused(false)
          props.onBlur?.(e)
        }}
        className={`
          w-full px-4 py-3
          bg-surface-container-high rounded-xl
          text-on-surface placeholder:text-on-surface-variant/50
          transition-all duration-200
          outline-none
          resize-none
          ${focused ? 'border-b-2 border-primary' : 'border-b-2 border-transparent'}
          ${error ? 'border-b-2 border-error' : ''}
          ${props.disabled ? 'opacity-50 cursor-not-allowed' : ''}
          ${className}
        `}
        {...props}
      />
      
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

Textarea.displayName = 'Textarea'

export default Textarea
