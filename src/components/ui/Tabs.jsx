import { motion } from 'framer-motion'

const Tabs = ({ tabs, activeTab, onChange, className = '' }) => {
  return (
    <div className={`flex gap-1 p-1 bg-surface-container-low rounded-xl ${className}`}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.value
        
        return (
          <button
            key={tab.value}
            onClick={() => onChange(tab.value)}
            className={`
              relative flex-1 px-4 py-2.5 rounded-lg
              text-sm font-medium transition-all duration-200
              ${isActive 
                ? 'text-on-secondary-container' 
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
              }
            `}
          >
            {isActive && (
              <motion.div
                layoutId="activeTab"
                className="absolute inset-0 bg-secondary-container rounded-lg"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
            
            <span className="relative z-10 flex items-center justify-center gap-2">
              {tab.icon && (
                <span className="material-symbols-outlined text-sm">{tab.icon}</span>
              )}
              {tab.label}
              {tab.count !== undefined && (
                <span className={`
                  text-xs px-1.5 py-0.5 rounded-full
                  ${isActive 
                    ? 'bg-secondary/20 text-secondary' 
                    : 'bg-surface-container-high text-on-surface-variant'
                  }
                `}>
                  {tab.count}
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export default Tabs
