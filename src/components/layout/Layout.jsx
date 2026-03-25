import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Sidebar from './Sidebar'
import TopNav from './TopNav'
import BottomNav from './BottomNav'
import MobileHeader from './MobileHeader'

const Layout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { refreshKey } = useAuth()

  const handleCloseMenu = () => {
    setMobileMenuOpen(false)
  }

  return (
    <div className="min-h-screen bg-surface">
      {/* Desktop Sidebar */}
      <Sidebar key={`sidebar-${refreshKey}`} isOpen={false} />
      
      {/* Desktop Top Nav */}
      <TopNav key={`topnav-${refreshKey}`} />
      
      {/* Mobile Header */}
      <MobileHeader onMenuClick={() => setMobileMenuOpen(!mobileMenuOpen)} />
      
      {/* Mobile Sidebar (when open) */}
      <Sidebar key={`mobile-sidebar-${refreshKey}`} isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      
      {/* Main Content */}
      <main 
        className="lg:ml-64 pt-16 lg:pt-0 min-h-screen pb-24 lg:pb-12"
        style={{ 
          paddingTop: 'calc(64px + env(safe-area-inset-top, 0px))'
        }}
      >
        <div 
          className="pt-20 lg:pt-24 px-4 lg:px-8 pb-12 max-w-7xl mx-auto"
          style={{ paddingTop: 'calc(80px + env(safe-area-inset-top, 0px))' }}
        >
          <Outlet />
        </div>
      </main>
      
      {/* Mobile Bottom Navigation */}
      <BottomNav />
    </div>
  )
}

export default Layout
