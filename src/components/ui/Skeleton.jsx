import { motion } from 'framer-motion'

export function Skeleton({ 
  variant = 'rect', 
  width, 
  height, 
  className = '',
  count = 1 
}) {
  const baseClasses = 'bg-surface-container-low relative overflow-hidden'
  
  const variantClasses = {
    rect: 'rounded-xl',
    circle: 'rounded-full',
    text: 'rounded h-4',
    table: 'rounded-xl h-12',
    card: 'rounded-xl h-48'
  }

  const style = {
    width: width || (variant === 'circle' ? height || 40 : '100%'),
    height: height || (variant === 'text' ? 16 : variant === 'circle' ? width || 40 : 48)
  }

  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: i * 0.05 }}
          className={`${baseClasses} ${variantClasses[variant]} ${className}`}
          style={style}
        >
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent"
            animate={{
              x: ['-100%', '200%']
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'easeInOut'
            }}
          />
        </motion.div>
      ))}
    </>
  )
}

export function SkeletonCard() {
  return (
    <div className="bg-surface-container-lowest rounded-xl p-6 space-y-4">
      <div className="flex items-center gap-4">
        <Skeleton variant="circle" width={48} height={48} />
        <div className="flex-1 space-y-2">
          <Skeleton variant="text" width="60%" />
          <Skeleton variant="text" width="40%" />
        </div>
      </div>
      <Skeleton variant="rect" height={48} />
    </div>
  )
}

export function SkeletonTable({ rows = 5, columns = 4 }) {
  return (
    <div className="bg-surface-container-lowest rounded-xl overflow-hidden">
      <div className="p-4 border-b border-outline-variant/15">
        <div className="flex gap-4">
          {Array.from({ length: columns }).map((_, i) => (
            <Skeleton key={i} variant="text" height={12} className="flex-1" />
          ))}
        </div>
      </div>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div 
          key={rowIndex} 
          className="p-4 border-b border-outline-variant/10 last:border-0"
        >
          <div className="flex gap-4 items-center">
            {Array.from({ length: columns }).map((_, colIndex) => (
              <Skeleton 
                key={colIndex} 
                variant="text" 
                height={14} 
                className="flex-1" 
                width={colIndex === 0 ? '80%' : '60%'}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function SkeletonList({ items = 5 }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: items }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  )
}

export default Skeleton
