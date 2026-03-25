import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { getApi } from '../../api'
import Skeleton from './Skeleton'

const SearchModal = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState({ rooms: [], tenants: [], payments: [] })
  const [loading, setLoading] = useState(false)
  const [activeSection, setActiveSection] = useState(null)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef(null)

  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setResults({ rooms: [], tenants: [], payments: [] })
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [isOpen])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        if (!isOpen) {
          onClose?.()
        }
      }
      if (e.key === 'Escape' && isOpen) {
        onClose?.()
      }
    }
    
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  const search = useCallback(async (q) => {
    if (!q.trim()) {
      setResults({ rooms: [], tenants: [], payments: [] })
      return
    }

    setLoading(true)
    try {
      const api = getApi()
      const data = await api.search(q)
      setResults(data)
      
      const allResults = [
        ...data.rooms.map(r => ({ ...r, type: 'room' })),
        ...data.tenants.map(t => ({ ...t, type: 'tenant' })),
        ...data.payments.map(p => ({ ...p, type: 'payment' }))
      ]
      setActiveSection(allResults.length > 0 ? allResults[0].type : null)
    } catch (error) {
      console.error('Search error:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      search(query)
    }, 300)
    return () => clearTimeout(timer)
  }, [query, search])

  const handleKeyDown = (e) => {
    const allResults = [
      ...results.rooms.map(r => ({ ...r, type: 'room' })),
      ...results.tenants.map(t => ({ ...t, type: 'tenant' })),
      ...results.payments.map(p => ({ ...p, type: 'payment' }))
    ]

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex(prev => Math.min(prev + 1, allResults.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex(prev => Math.max(prev - 1, 0))
    } else if (e.key === 'Enter' && allResults[selectedIndex]) {
      const item = allResults[selectedIndex]
      handleSelect(item)
    }
  }

  const handleSelect = (item) => {
    onClose?.()
  }

  const getResultIcon = (type) => {
    switch (type) {
      case 'room': return 'meeting_room'
      case 'tenant': return 'person'
      case 'payment': return 'payments'
      default: return 'search'
    }
  }

  const getResultTitle = (item, type) => {
    switch (type) {
      case 'room': return item.name || `Room ${item.number}`
      case 'tenant': return item.name
      case 'payment': return `₱${item.amount?.toLocaleString()} - ${item.tenant_name}`
      default: return 'Unknown'
    }
  }

  const getResultSubtitle = (item, type) => {
    switch (type) {
      case 'room': return item.status
      case 'tenant': return item.room_number ? `Room ${item.room_number}` : 'No room assigned'
      case 'payment': return item.date
      default: return ''
    }
  }

  const allResults = [
    ...results.rooms.map(r => ({ ...r, type: 'room' })),
    ...results.tenants.map(t => ({ ...t, type: 'tenant' })),
    ...results.payments.map(p => ({ ...p, type: 'payment' }))
  ]

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10%] px-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-on-surface/30 backdrop-blur-sm"
          />
          
          {/* Search Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="relative w-full max-w-xl bg-surface-container-low rounded-2xl shadow-ambient overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-outline-variant/20">
              <span className="material-symbols-outlined text-on-surface-variant text-xl">search</span>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search rooms, tenants, or payments..."
                className="flex-1 bg-transparent text-on-surface placeholder:text-on-surface-variant/50 outline-none text-base"
              />
              <kbd className="hidden sm:flex items-center gap-1 px-2 py-1 bg-surface-container-high rounded-lg text-xs text-on-surface-variant">
                <span className="text-[10px]">esc</span>
              </kbd>
            </div>

            <div className="max-h-[400px] overflow-y-auto p-2">
              {loading ? (
                <div className="p-2 space-y-2">
                  <Skeleton variant="text" height={40} />
                  <Skeleton variant="text" height={40} />
                  <Skeleton variant="text" height={40} />
                </div>
              ) : query && allResults.length === 0 ? (
                <div className="py-12 text-center text-on-surface-variant">
                  <span className="material-symbols-outlined text-4xl mb-2">search_off</span>
                  <p className="text-sm">No results found for "{query}"</p>
                </div>
              ) : !query ? (
                <div className="py-12 text-center text-on-surface-variant">
                  <span className="material-symbols-outlined text-4xl mb-2">manage_search</span>
                  <p className="text-sm">Start typing to search...</p>
                  <p className="text-xs mt-1">Search rooms, tenants, and payment history</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {results.rooms.length > 0 && (
                    <div>
                      <h4 className="px-3 py-1.5 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                        Rooms
                      </h4>
                      {results.rooms.map((room, i) => {
                        const item = { ...room, type: 'room' }
                        const globalIndex = i
                        const isSelected = selectedIndex === globalIndex
                        
                        return (
                          <button
                            key={`room-${room.id}`}
                            onClick={() => handleSelect(item)}
                            onMouseEnter={() => setSelectedIndex(globalIndex)}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors ${
                              isSelected ? 'bg-primary-container' : 'hover:bg-surface-container-low'
                            }`}
                          >
                            <span className={`material-symbols-outlined ${isSelected ? 'text-primary' : 'text-on-surface-variant'}`}>
                              {getResultIcon('room')}
                            </span>
                            <div className="flex-1 text-left">
                              <p className={`text-sm font-medium ${isSelected ? 'text-on-primary-container' : 'text-on-surface'}`}>
                                {getResultTitle(room, 'room')}
                              </p>
                              <p className={`text-xs ${isSelected ? 'text-on-primary-container/70' : 'text-on-surface-variant'}`}>
                                {room.tenant_name || 'Vacant'}
                              </p>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {results.tenants.length > 0 && (
                    <div>
                      <h4 className="px-3 py-1.5 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                        Tenants
                      </h4>
                      {results.tenants.map((tenant, i) => {
                        const item = { ...tenant, type: 'tenant' }
                        const globalIndex = results.rooms.length + i
                        const isSelected = selectedIndex === globalIndex
                        
                        return (
                          <button
                            key={`tenant-${tenant.id}`}
                            onClick={() => handleSelect(item)}
                            onMouseEnter={() => setSelectedIndex(globalIndex)}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors ${
                              isSelected ? 'bg-primary-container' : 'hover:bg-surface-container-low'
                            }`}
                          >
                            <span className={`material-symbols-outlined ${isSelected ? 'text-primary' : 'text-on-surface-variant'}`}>
                              {getResultIcon('tenant')}
                            </span>
                            <div className="flex-1 text-left">
                              <p className={`text-sm font-medium ${isSelected ? 'text-on-primary-container' : 'text-on-surface'}`}>
                                {getResultTitle(tenant, 'tenant')}
                              </p>
                              <p className={`text-xs ${isSelected ? 'text-on-primary-container/70' : 'text-on-surface-variant'}`}>
                                {getResultSubtitle(tenant, 'tenant')}
                              </p>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {results.payments.length > 0 && (
                    <div>
                      <h4 className="px-3 py-1.5 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                        Payment History
                      </h4>
                      {results.payments.map((payment, i) => {
                        const item = { ...payment, type: 'payment' }
                        const globalIndex = results.rooms.length + results.tenants.length + i
                        const isSelected = selectedIndex === globalIndex
                        
                        return (
                          <button
                            key={`payment-${payment.id}`}
                            onClick={() => handleSelect(item)}
                            onMouseEnter={() => setSelectedIndex(globalIndex)}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors ${
                              isSelected ? 'bg-primary-container' : 'hover:bg-surface-container-low'
                            }`}
                          >
                            <span className={`material-symbols-outlined ${isSelected ? 'text-primary' : 'text-on-surface-variant'}`}>
                              {getResultIcon('payment')}
                            </span>
                            <div className="flex-1 text-left">
                              <p className={`text-sm font-medium ${isSelected ? 'text-on-primary-container' : 'text-on-surface'}`}>
                                {getResultTitle(payment, 'payment')}
                              </p>
                              <p className={`text-xs ${isSelected ? 'text-on-primary-container/70' : 'text-on-surface-variant'}`}>
                                {getResultSubtitle(payment, 'payment')}
                              </p>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="px-4 py-2 border-t border-outline-variant/20 bg-surface-container-low/50 flex items-center gap-4 text-xs text-on-surface-variant">
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-surface-container-high rounded">↑</kbd>
                <kbd className="px-1.5 py-0.5 bg-surface-container-high rounded">↓</kbd>
                <span>to navigate</span>
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 bg-surface-container-high rounded">↵</kbd>
                <span>to select</span>
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export default SearchModal
