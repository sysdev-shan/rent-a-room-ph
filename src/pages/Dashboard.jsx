import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import Card from '../components/ui/Card'
import Badge from '../components/ui/Badge'
import BarChart from '../components/ui/BarChart'
import DonutChart from '../components/ui/DonutChart'
import CountUp from '../components/ui/CountUp'
import Button from '../components/ui/Button'
import { getApi } from '../api'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { type: 'spring', stiffness: 100, damping: 15 }
  }
}

const Dashboard = () => {
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [occupancyTrend, setOccupancyTrend] = useState([])
  const [revenueMix, setRevenueMix] = useState([])
  const [activity, setActivity] = useState([])
  const [units, setUnits] = useState([])
  const [loading, setLoading] = useState(true)
  const [occupancyPeriod, setOccupancyPeriod] = useState('6months')

  useEffect(() => {
    loadDashboardData()
    
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadDashboardData()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [occupancyPeriod])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      const api = getApi()
      const [statsData, trendData, mixData, activityData, unitsData] = await Promise.all([
        api.getDashboardStats(),
        api.getOccupancyTrend(occupancyPeriod),
        api.getRevenueMix(),
        api.getActivity(6),
        api.getUnits()
      ])
      
      setStats(statsData)
      setOccupancyTrend(trendData)
      setRevenueMix(mixData)
      setActivity(activityData)
      setUnits(unitsData)
    } catch (error) {
      console.error('Failed to load dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <span className="animate-spin material-symbols-outlined text-4xl text-primary">progress_activity</span>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-8"
    >
      {/* Header */}
      <motion.section
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex justify-between items-start"
      >
        <div>
          <h2 className="text-3xl lg:text-4xl font-extrabold font-headline text-on-surface tracking-tight">
            Kamusta, Admin!
          </h2>
          <p className="text-tertiary font-medium mt-1">
            Here is what's happening at Rent a Room PH today.
          </p>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          icon="refresh"
          onClick={loadDashboardData}
          className="ml-4"
        >
          Refresh
        </Button>
      </motion.section>

      {/* Summary Bento Grid */}
      <motion.section
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 lg:grid-cols-5 gap-4"
      >
        {/* Total Rooms */}
        <motion.div variants={itemVariants}>
          <Card 
            className="h-full cursor-pointer hover:shadow-ambient transition-shadow"
            onClick={() => navigate('/rooms')}
          >
            <div className="flex justify-between items-start mb-4">
              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                <span className="material-symbols-outlined text-primary">meeting_room</span>
              </div>
              {stats?.tenants?.newThisMonth > 0 && (
                <Badge variant="secondary" size="sm">+{stats.tenants.newThisMonth} new</Badge>
              )}
            </div>
            <p className="text-sm font-semibold text-tertiary mb-1">Total Rooms</p>
            <CountUp 
              end={stats?.rooms?.total || 0} 
              className="text-3xl font-black font-headline text-on-surface" 
            />
            <p className="text-xs text-tertiary mt-2 flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">open_in_new</span>
              Click to manage
            </p>
          </Card>
        </motion.div>

        {/* Occupancy */}
        <motion.div variants={itemVariants}>
          <Card 
            className="h-full cursor-pointer hover:shadow-ambient transition-shadow"
            onClick={() => navigate('/rooms?status=occupied')}
          >
            <div className="flex justify-between items-start mb-4">
              <div className="w-10 h-10 bg-secondary/10 rounded-lg flex items-center justify-center">
                <span className="material-symbols-outlined text-secondary">group</span>
              </div>
              <Badge variant="secondary" size="sm">Steady</Badge>
            </div>
            <p className="text-sm font-semibold text-tertiary mb-1">Occupancy</p>
            <CountUp 
              end={stats?.rooms?.occupancyRate || 0} 
              suffix="%" 
              className="text-3xl font-black font-headline text-on-surface" 
            />
            <p className="text-xs text-tertiary mt-2 flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">open_in_new</span>
              Click to view
            </p>
          </Card>
        </motion.div>

        {/* Tenants */}
        <motion.div variants={itemVariants}>
          <Card 
            className="h-full cursor-pointer hover:shadow-ambient transition-shadow"
            onClick={() => navigate('/tenants')}
          >
            <div className="flex justify-between items-start mb-4">
              <div className="w-10 h-10 bg-tertiary-container/20 rounded-lg flex items-center justify-center">
                <span className="material-symbols-outlined text-on-tertiary-container">people</span>
              </div>
            </div>
            <p className="text-sm font-semibold text-tertiary mb-1">Tenants</p>
            <CountUp 
              end={stats?.tenants?.total || 0} 
              className="text-3xl font-black font-headline text-on-surface" 
            />
            <p className="text-xs text-tertiary mt-2 flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">open_in_new</span>
              Click to manage
            </p>
          </Card>
        </motion.div>

        {/* Pending Bills */}
        <motion.div variants={itemVariants}>
          <Card 
            className="h-full cursor-pointer hover:shadow-ambient transition-shadow"
            onClick={() => navigate('/payments?status=pending')}
          >
            <div className="flex justify-between items-start mb-4">
              <div className="w-10 h-10 bg-error-container/20 rounded-lg flex items-center justify-center">
                <span className="material-symbols-outlined text-error">pending_actions</span>
              </div>
              {(stats?.payments?.pendingBills || 0) > 0 && (
                <span className="w-2 h-2 rounded-full bg-error animate-pulse" />
              )}
            </div>
            <p className="text-sm font-semibold text-tertiary mb-1">Pending Bills</p>
            <CountUp 
              end={stats?.payments?.pendingBills || 0} 
              className="text-3xl font-black font-headline text-error" 
            />
            <p className="text-xs text-tertiary mt-2 flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">open_in_new</span>
              Click to view
            </p>
          </Card>
        </motion.div>

        {/* Maintenance */}
        <motion.div variants={itemVariants}>
          <Card 
            className="h-full cursor-pointer hover:shadow-ambient transition-shadow"
            onClick={() => navigate('/maintenance')}
          >
            <div className="flex justify-between items-start mb-4">
              <div className="w-10 h-10 bg-tertiary-container/20 rounded-lg flex items-center justify-center">
                <span className="material-symbols-outlined text-on-tertiary-container">construction</span>
              </div>
            </div>
            <p className="text-sm font-semibold text-tertiary mb-1">Maintenance</p>
            <CountUp 
              end={stats?.maintenance?.active || 0} 
              className="text-3xl font-black font-headline text-on-surface" 
            />
            <p className="text-xs text-tertiary mt-2 flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">open_in_new</span>
              Click to view
            </p>
          </Card>
        </motion.div>
      </motion.section>

      {/* Charts Section */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        {/* Occupancy Trend Chart */}
        <Card className="lg:col-span-8">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-xl font-bold font-headline">Occupancy Trend</h3>
              <p className="text-xs text-tertiary mt-1">
                {occupancyPeriod === '6months' ? 'Last 6 months' : 'Last 12 months'} performance report
              </p>
            </div>
            <div className="flex gap-2">
              <Button 
                variant={occupancyPeriod === '6months' ? 'primary' : 'ghost'} 
                size="sm"
                onClick={() => setOccupancyPeriod('6months')}
              >
                6 Months
              </Button>
              <Button 
                variant={occupancyPeriod === '1year' ? 'primary' : 'ghost'} 
                size="sm"
                onClick={() => setOccupancyPeriod('1year')}
              >
                1 Year
              </Button>
            </div>
          </div>
          <BarChart data={occupancyTrend} />
        </Card>

        {/* Revenue Mix Chart */}
        <Card className="lg:col-span-4 flex flex-col">
          <h3 className="text-xl font-bold font-headline mb-2">Bills Summary</h3>
          <p className="text-xs text-tertiary mb-6">Current month utility distribution</p>
          
          <div className="flex-grow flex items-center justify-center mb-6">
            {revenueMix.length > 0 ? (
              <DonutChart data={revenueMix} size={128} />
            ) : (
              <div className="text-center">
                <span className="material-symbols-outlined text-4xl text-outline">check_circle</span>
                <p className="text-sm text-tertiary mt-2">All bills paid!</p>
              </div>
            )}
          </div>
          
          <div className="space-y-3 mt-auto">
            {revenueMix.length === 0 && (
              <p className="text-sm text-tertiary text-center">No pending bills</p>
            )}
            {revenueMix.map((item, index) => (
              <div key={index} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-medium">{item.name}</span>
                </div>
                <span className="font-bold">₱{item.amount?.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </Card>
      </motion.section>

      {/* Activity & Units Grid */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        {/* Recent Activity */}
        <Card className="p-0 overflow-hidden">
          <div className="p-6 pb-4 border-b border-outline-variant/10">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold font-headline">Recent Activity</h3>
            </div>
          </div>
          <div className="p-6 space-y-6">
            {activity.map((item, index) => (
              <motion.div
                key={item.id || index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex gap-4 items-start"
              >
                <div className={`w-10 h-10 rounded-full bg-${item.color || 'primary-container'} flex items-center justify-center shrink-0`}>
                  <span className="material-symbols-outlined text-sm">
                    {item.icon}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center">
                    <p className="text-sm font-bold">{item.title}</p>
                    <span className="text-[10px] text-tertiary">{item.time}</span>
                  </div>
                  <p className="text-xs text-tertiary mt-1">{item.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </Card>

        {/* Vacant Units Grid */}
        <Card className="p-0 overflow-hidden">
          <div className="p-6 pb-4 border-b border-outline-variant/10">
            <h3 className="text-xl font-bold font-headline">Vacant Units</h3>
            <p className="text-xs text-tertiary mt-1">{units.filter(u => u.status === 'vacant').length} available for rent</p>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-4 gap-3">
              {units.filter(u => u.status === 'vacant').slice(0, 12).map((unit, index) => (
                <motion.div
                  key={unit.number || index}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.03 }}
                  whileHover={{ scale: 1.05 }}
                  className="aspect-square rounded-lg flex flex-col items-center justify-center p-2 cursor-pointer transition-all hover:ring-2 hover:ring-primary bg-surface-container border border-outline-variant/30"
                >
                  <span className="text-[10px] font-bold text-on-surface">
                    {unit.number}
                  </span>
                  <span className="material-symbols-outlined text-xs text-outline">
                    circle
                  </span>
                </motion.div>
              ))}
            </div>
            
            {units.filter(u => u.status === 'vacant').length === 0 && (
              <div className="text-center py-8">
                <span className="material-symbols-outlined text-4xl text-outline mb-2">check_circle</span>
                <p className="text-sm text-tertiary">All units are occupied!</p>
              </div>
            )}
            
            <div className="mt-6 flex justify-center">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-surface-container border border-outline-variant/30" />
                <span className="text-[10px] font-bold uppercase text-tertiary">Vacant</span>
              </div>
            </div>
          </div>
        </Card>
      </motion.section>
    </motion.div>
  )
}

export default Dashboard
