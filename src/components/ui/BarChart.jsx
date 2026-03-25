import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'

const BarChart = ({ data, height = 128 }) => {
  const [animated, setAnimated] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 100)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="flex items-end justify-between h-32 gap-2">
      {data.map((item, index) => (
        <div key={index} className="flex-1 flex flex-col items-center group">
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: animated ? `${item.value}%` : 0 }}
            transition={{ 
              duration: 0.8, 
              delay: index * 0.1,
              type: 'spring',
              stiffness: 100
            }}
            className="w-full bg-surface-container rounded-t-lg relative overflow-hidden cursor-pointer group"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: animated ? 1 : 0 }}
              transition={{ delay: index * 0.1 + 0.5 }}
              className={`absolute inset-0 rounded-t-lg transition-colors duration-300 ${
                index === data.length - 1 
                  ? 'bg-gradient-to-t from-primary to-primary-container' 
                  : 'bg-primary/20 group-hover:bg-primary/40'
              }`}
            />
            
            {/* Tooltip on hover */}
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-on-surface text-surface text-xs font-bold rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
              {item.value}%
            </div>
          </motion.div>
          <span className="text-[10px] font-bold text-tertiary uppercase mt-3">
            {item.month}
          </span>
        </div>
      ))}
    </div>
  )
}

export default BarChart
