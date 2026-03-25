import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'

const DonutChart = ({ data, size = 96, strokeWidth = 12 }) => {
  const [animated, setAnimated] = useState(false)
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const center = size / 2

  useEffect(() => {
    const timer = setTimeout(() => setAnimated(true), 300)
    return () => clearTimeout(timer)
  }, [])

  let offset = 0

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        className="transform -rotate-90"
      >
        {/* Background circle */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="transparent"
          stroke="#efefd7"
          strokeWidth={strokeWidth}
        />
        
        {/* Data segments */}
        {data.map((item, index) => {
          const segmentLength = (item.value / 100) * circumference
          const currentOffset = offset
          offset += segmentLength
          
          return (
            <motion.circle
              key={index}
              cx={center}
              cy={center}
              r={radius}
              fill="transparent"
              stroke={item.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${animated ? segmentLength : 0} ${circumference}`}
              strokeDashoffset={-currentOffset}
              strokeLinecap="round"
              initial={{ strokeDasharray: `0 ${circumference}` }}
              animate={{ 
                strokeDasharray: `${animated ? segmentLength : 0} ${circumference}`
              }}
              transition={{ duration: 1, delay: index * 0.2, ease: 'easeOut' }}
            />
          )
        })}
      </svg>
      
      {/* Center content */}
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-[10px] font-bold text-tertiary uppercase">Mix</span>
      </div>
    </div>
  )
}

export default DonutChart
