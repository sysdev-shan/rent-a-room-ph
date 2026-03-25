import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'

const ProgressBar = ({ value, max = 100, showLabel = true, animate = true, className = '' }) => {
  const [width, setWidth] = useState(0)

  useEffect(() => {
    if (animate) {
      const timer = setTimeout(() => setWidth(value), 100)
      return () => clearTimeout(timer)
    } else {
      setWidth(value)
    }
  }, [value, animate])

  const percentage = (width / max) * 100

  return (
    <div className={`w-full ${className}`}>
      <div className="w-full bg-surface-container-high h-3 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="h-full bg-gradient-to-r from-primary to-primary-container rounded-full"
        />
      </div>
      {showLabel && (
        <div className="flex justify-between mt-1">
          <span className="text-[10px] text-on-surface-variant font-medium">{percentage.toFixed(0)}%</span>
        </div>
      )}
    </div>
  )
}

export default ProgressBar
