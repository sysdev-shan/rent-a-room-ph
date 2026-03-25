import { motion } from 'framer-motion'

const Card = ({ 
  children, 
  variant = 'default',
  className = '', 
  hover = false,
  onClick,
  ...props 
}) => {
  const variants = {
    default: 'bg-surface-container-lowest',
    elevated: 'bg-surface-container-lowest shadow-soft',
    outline: 'bg-transparent border border-outline-variant/30',
    glass: 'bg-white/70 backdrop-blur-md'
  }
  
  const Component = onClick ? motion.div : 'div'
  const motionProps = hover || onClick ? {
    whileHover: { y: -4, boxShadow: '0 12px 40px rgba(27, 29, 14, 0.12)' },
    transition: { type: 'spring', stiffness: 300, damping: 20 }
  } : {}
  
  return (
    <Component
      className={`rounded-2xl p-6 ${variants[variant]} ${className}`}
      onClick={onClick}
      {...motionProps}
      {...props}
    >
      {children}
    </Component>
  )
}

export default Card
