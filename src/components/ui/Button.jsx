import { motion } from 'framer-motion'

const Button = ({ 
  children, 
  variant = 'primary', 
  size = 'md', 
  icon,
  iconPosition = 'left',
  className = '',
  onClick,
  disabled = false,
  ...props 
}) => {
  const baseClasses = 'font-bold rounded-xl flex items-center justify-center gap-2 transition-all duration-200'
  
  const variants = {
    primary: 'bg-gradient-to-br from-primary to-primary-container text-white shadow-md hover:shadow-lg',
    secondary: 'bg-transparent text-primary hover:bg-primary/10',
    tertiary: 'bg-tertiary-fixed text-on-tertiary-fixed',
    outline: 'border-2 border-primary text-primary hover:bg-primary/5',
    ghost: 'bg-transparent text-on-surface-variant hover:bg-surface-container-low',
    danger: 'bg-error text-white shadow-md hover:bg-error/90'
  }
  
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
    xl: 'px-8 py-4 text-lg'
  }
  
  const Component = onClick ? motion.button : 'button'
  const motionProps = onClick ? {
    whileHover: disabled ? {} : { scale: 1.02 },
    whileTap: disabled ? {} : { scale: 0.98 }
  } : {}
  
  return (
    <Component
      className={`${baseClasses} ${variants[variant]} ${sizes[size]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
      onClick={onClick}
      disabled={disabled}
      {...motionProps}
      {...props}
    >
      {icon && iconPosition === 'left' && (
        <span className="material-symbols-outlined text-sm">{icon}</span>
      )}
      {children}
      {icon && iconPosition === 'right' && (
        <span className="material-symbols-outlined text-sm">{icon}</span>
      )}
    </Component>
  )
}

export default Button
