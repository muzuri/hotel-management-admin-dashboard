import { BedDouble, CalendarCheck, ChevronLeft, ChevronRight, CreditCard, FileText, LayoutDashboard, LogOut, Settings, ShoppingBag, Tags, Users } from 'lucide-react'
import { MdMeetingRoom } from 'react-icons/md'
import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { NavLink, useLocation } from 'react-router-dom'

const SIDEBAR_ITEMS = [
  { name: 'Dashboard', icon: LayoutDashboard, href: '/dashboard', allowed: ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'RECEPTION'] },
  { name: 'Bookings', icon: ShoppingBag, href: '/bookings', allowed: ['SUPER_ADMIN', 'MANAGER', 'RECEPTION'] },
  { name: 'Rooms', icon: MdMeetingRoom, href: '/rooms', allowed: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
  { name: 'Beds', icon: BedDouble, href: '/beds', allowed: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
  { name: 'Users', icon: Users, href: '/users', allowed: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] },
  { name: 'Promo', icon: Tags, href: '/promo', allowed: ['SUPER_ADMIN', 'MANAGER'] },
  { name: 'Checkins', icon: CalendarCheck, href: '/checkins', allowed: ['SUPER_ADMIN', 'MANAGER', 'RECEPTION'] },
  { name: 'Payments', icon: CreditCard, href: '/payments', allowed: ['SUPER_ADMIN', 'MANAGER', 'RECEPTION'] },
  { name: 'Invoices', icon: FileText, href: '/invoices', allowed: ['SUPER_ADMIN', 'MANAGER', 'RECEPTION'] },
  { name: 'Settings', icon: Settings, href: '/settings', allowed: ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'RECEPTION'] },
]

function Sidebar() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [role, setRole] = useState(null)
  const location = useLocation()

  useEffect(() => {
    const userObj = sessionStorage.getItem('user')
    if (userObj) setRole(JSON.parse(userObj).role)
  }, [])

  const linkClass = (active) => `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
    active
      ? 'bg-indigo-500/20 text-indigo-200'
      : 'text-gray-400 hover:bg-gray-700/60 hover:text-gray-100'
  }`

  return (
    <motion.aside
      className='relative z-10 h-full flex-shrink-0'
      animate={{ width: isSidebarOpen ? 256 : 80 }}
    >
      <div className='flex h-full flex-col border-r border-gray-700/80 bg-gray-900/80 p-4 backdrop-blur-md'>
        <div className={`flex min-h-11 items-center ${isSidebarOpen ? 'justify-between' : 'justify-center'}`}>
          {isSidebarOpen && (
            <div className='min-w-0'>
              <p className='truncate text-sm font-semibold tracking-wide text-gray-100'>Hotel Dashboard</p>
              <p className='text-xs text-gray-400'>Management</p>
            </div>
          )}
          <button
            type='button'
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            aria-label={isSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-expanded={isSidebarOpen}
            className='inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-gray-700 text-gray-400 transition-colors hover:bg-gray-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400'
          >
            {isSidebarOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
          </button>
        </div>

        <nav aria-label='Main navigation' className='mt-8 min-h-0 flex-1 space-y-1 overflow-y-auto'>
          {isSidebarOpen && <p className='mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-gray-500'>Navigation</p>}
          {SIDEBAR_ITEMS.filter((item) => role && item.allowed.includes(role)).map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              title={isSidebarOpen ? undefined : item.name}
              aria-label={isSidebarOpen ? undefined : item.name}
              className={({ isActive }) => linkClass(isActive || (item.href === '/dashboard' && location.pathname === '/'))}
            >
              <item.icon size={20} className='shrink-0' aria-hidden='true' />
              {isSidebarOpen && <span className='truncate'>{item.name}</span>}
            </NavLink>
          ))}
        </nav>

        <div className='mt-4 border-t border-gray-700/80 pt-4'>
          <NavLink
            to='/logout'
            title={isSidebarOpen ? undefined : 'Logout'}
            aria-label={isSidebarOpen ? undefined : 'Logout'}
            className={({ isActive }) => linkClass(isActive)}
          >
            <LogOut size={20} className='shrink-0' aria-hidden='true' />
            {isSidebarOpen && <span>Logout</span>}
          </NavLink>
        </div>
      </div>
    </motion.aside>
  )
}

export default Sidebar
