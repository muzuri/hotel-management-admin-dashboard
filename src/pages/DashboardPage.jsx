import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  BedDouble,
  CalendarCheck,
  CalendarDays,
  Coins,
  DoorOpen,
  Percent,
  RollerCoasterIcon,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import Header from '../components/common/Header'

const getArray = (payload) => {
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.data)) return payload.data
  if (Array.isArray(payload?.content)) return payload.content
  if (Array.isArray(payload?.bookings)) return payload.bookings
  if (Array.isArray(payload?.rooms)) return payload.rooms
  return []
}

const getNumber = (value) => {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

const formatCurrency = (value, currency = 'USD') => {
  const safeCurrency = String(currency || 'USD').trim().toUpperCase()
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: safeCurrency,
      maximumFractionDigits: 0,
    }).format(value || 0)
  } catch {
    return `${safeCurrency} ${getNumber(value).toLocaleString()}`
  }
}

const statusText = (value) => String(value || 'Pending').replaceAll('_', ' ')

const DashboardPage = () => {
  const [stats, setStats] = useState({
    bookings: [],
    rooms: [],
    beds: [],
    checkins: [],
    payments: [],
    users: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [role, setRole] = useState(null)


  useEffect(() => {
    const loadDashboard = async () => {
      const rawToken = sessionStorage.getItem('token')
      let token = rawToken
      try {
        token = JSON.parse(rawToken)
      } catch {
        token = rawToken
      }

      const endpoints = [
        ['bookings', '/hotel/booking'],
        ['rooms', '/hotel/room'],
        ['beds', '/hotel/bed'],
        ['checkins', '/api/checkIn'],
        ['paidPayments', '/hotel/payment/status/PYD'],
        ['successfulPayments', '/hotel/payment/status/SUC'],
        ['users', '/hotel/user'],
      ]

      const results = await Promise.all(
        endpoints.map(async ([key, path]) => {
          try {
            const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}${path}`, {
              headers: token
                ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
                : { 'Content-Type': 'application/json' },
            })
            if (!response.ok) throw new Error(`${key} request failed`)
            return [key, getArray(await response.json())]
          } catch {
            return [key, []]
          }
        }),
      )

      const loadedStats = Object.fromEntries(results)
      setStats({
        ...loadedStats,
        payments: [
          ...(loadedStats.paidPayments || []),
          ...(loadedStats.successfulPayments || []),
        ],
      })
      setLoading(false)
      if (results.every(([, value]) => value.length === 0)) {
        setError('Dashboard data could not be loaded.')
      }
    }
    const userObj = sessionStorage.getItem('user')
    if (userObj) setRole(JSON.parse(userObj).role)

    loadDashboard()
  }, [])

  const revenue = useMemo(
    () =>
      stats.payments.reduce(
        (sum, payment) => sum + getNumber(payment.amount) + getNumber(payment.tax),
        0,
      ),
    [stats.payments],
  )

  const totalTax = useMemo(
    () => stats.payments.reduce((sum, payment) => sum + getNumber(payment.tax), 0),
    [stats.payments],
  )

  const totalPaymentFees = useMemo(
    () => stats.payments.reduce((sum, payment) => sum + getNumber(payment.payment_fee), 0),
    [stats.payments],
  )

  const paymentCurrency = useMemo(() => {
    return stats.payments.find((payment) => payment.currency)?.currency || 'USD'
  }, [stats.payments])

  const netMountCurrency = useMemo(() => {
    const usesUsd = stats.payments.some(
      (payment) => String(payment.net_mount_currency || '').toUpperCase() === 'USD',
    )
    if (usesUsd) return 'EUR'

    return (
      stats.payments.find((payment) => payment.net_mount_currency)?.net_mount_currency ||
      paymentCurrency
    )
  }, [stats.payments, paymentCurrency])

  const netMount = useMemo(
    () =>
      stats.payments.reduce((sum, payment) => {
        const netMount = getNumber(payment.net_mount)
        const amount = netMount === 0
          ? getNumber(payment.amount) + getNumber(payment.tax)
          : netMount
        const currency = String(payment.net_mount_currency || '').toUpperCase()
        if (currency === 'USD') {
          return sum + amount * getNumber(payment.exchange_rate)
        }
        return sum + amount
      }, 0),
    [stats.payments],
  )

  const availableRooms = useMemo(
    () =>
      stats.rooms.filter((room) => {
        const value = String(room.status || room.room_status || '').toUpperCase()
        return value.includes('AVAILABLE') || value === 'ACTIVE' || (!value && !room.locked)
      }).length,
    [stats.rooms],
  )

  const availableBeds = useMemo(
    () =>
      stats.beds.filter((bed) => {
        const value = String(bed.status || bed.bed_status || '').toUpperCase()
        return value.includes('AVAILABLE') || value === 'ACTIVE' || (!value && !bed.locked)
      }).length,
    [stats.beds],
  )

  const checkedIn = useMemo(
    () =>
      stats.checkins.filter((checkin) => {
        const value = String(checkin.status || '').toUpperCase()
        return !value || value.includes('CHECKED_IN') || value === 'IN'
      }).length,
    [stats.checkins],
  )

  const monthlyNetMount = useMemo(() => {
    const now = new Date()
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1)
      return {
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: date.toLocaleDateString(undefined, { month: 'short' }),
        netMount: 0,
      }
    })

    stats.payments.forEach((payment) => {
      const dateValue = payment.payment_date || payment.created_at || payment.updated_at
      if (!dateValue) return
      const date = new Date(dateValue)
      if (Number.isNaN(date.getTime())) return
      const key = `${date.getFullYear()}-${date.getMonth()}`
      const month = months.find((item) => item.key === key)
      if (month) {
        const amount = getNumber(payment.net_mount)
        const currency = String(payment.net_mount_currency || '').toUpperCase()
        month.netMount += currency === 'USD'
          ? amount * getNumber(payment.exchange_rate)
          : amount
      }
    })

    return months
  }, [stats.payments])

  const recentBookings = useMemo(
    () =>
      [...stats.bookings]
        .sort((a, b) =>
          new Date(b.booking_date || b.created_at || 0) -
          new Date(a.booking_date || a.created_at || 0),
        )
        .slice(0, 5),
    [stats.bookings],
  )

  const cards = [
    { label: 'Revenue', value: formatCurrency(revenue, paymentCurrency), icon: TrendingUp, color: '#34d399', allowed: ['SUPER_ADMIN', 'MANAGER', 'RECEPTION'] },
    { label: 'Net amount', value: formatCurrency(netMount, netMountCurrency), icon: Wallet, color: '#a78bfa', allowed: ['SUPER_ADMIN', 'MANAGER', 'RECEPTION'] },
    { label: 'Tax', value: formatCurrency(totalTax, paymentCurrency), icon: Percent, color: '#fb923c', allowed: ['SUPER_ADMIN', 'MANAGER', 'RECEPTION'] },
    { label: 'Payment fees', value: formatCurrency(totalPaymentFees, paymentCurrency), icon: Coins, color: '#facc15', allowed: ['SUPER_ADMIN', 'MANAGER', 'RECEPTION'] },
    { label: 'Total bookings', value: stats.bookings.length, icon: CalendarDays, color: '#818cf8', allowed: ['SUPER_ADMIN', 'MANAGER', 'RECEPTION'] },
    { label: 'Available rooms', value: availableRooms, icon: DoorOpen, color: '#60a5fa', allowed: ['ADMIN', 'SUPER_ADMIN', 'MANAGER', 'RECEPTION'] },
    { label: 'Available beds', value: availableBeds, icon: BedDouble, color: '#f472b6', allowed: ['ADMIN', 'SUPER_ADMIN', 'MANAGER', 'RECEPTION'] },
    { label: 'Checked in', value: checkedIn, icon: CalendarCheck, color: '#fbbf24', allowed: ['SUPER_ADMIN', 'MANAGER', 'RECEPTION'] },
  ]

  return (
    <div className='relative z-10 flex-1 overflow-auto'>
      <Header title='Dashboard' />
      <main className='mx-auto max-w-7xl px-4 py-6 lg:px-8'>
        {error && (
          <div className='mb-6 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200'>
            {error}
          </div>
        )}

        <motion.section
          className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3'
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {cards
            .filter(({ allowed }) => allowed.includes(role))
            .map(({ label, value, icon: Icon, color }) => (
              <div
                key={label}
                className='rounded-xl border border-gray-700/80 bg-gray-800/70 p-5 shadow-lg backdrop-blur-md'
              >
                <div className='flex items-start justify-between'>
                  <div>
                    <p className='text-sm font-medium text-gray-400'>{label}</p>
                    <p className='mt-2 text-3xl font-semibold tracking-tight text-white'>
                      {loading ? '...' : value}
                    </p>
                  </div>
                  <div
                    className='flex h-11 w-11 items-center justify-center rounded-lg'
                    style={{ backgroundColor: `${color}20`, color }}
                  >
                    <Icon size={22} aria-hidden='true' />
                  </div>
                </div>
              </div>
            ))}
        </motion.section>

        <div className='mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,.7fr)]'>
          <section className='rounded-xl border border-gray-700/80 bg-gray-800/70 p-5 shadow-lg'>
            <div className='mb-5 flex items-center justify-between'>
              <div>
                <h2 className='text-lg font-semibold text-white'>Net amount overview</h2>
                <p className='mt-1 text-sm text-gray-400'>Last six months</p>
              </div>
              <Wallet size={20} className='text-violet-400' aria-hidden='true' />
            </div>
            <div className='h-72'>
              <ResponsiveContainer width='100%' height='100%'>
                <AreaChart data={monthlyNetMount}>
                  <defs>
                    <linearGradient id='netMountFill' x1='0' y1='0' x2='0' y2='1'>
                      <stop offset='5%' stopColor='#a78bfa' stopOpacity={0.4} />
                      <stop offset='95%' stopColor='#a78bfa' stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke='#374151' strokeDasharray='3 3' />
                  <XAxis dataKey='label' stroke='#9ca3af' />
                  <YAxis stroke='#9ca3af' tickFormatter={(value) => formatCurrency(value, netMountCurrency)} />
                  <Tooltip
                    formatter={(value) => [formatCurrency(value, netMountCurrency), 'Net amount']}
                    contentStyle={{
                      backgroundColor: '#111827',
                      border: '1px solid #374151',
                      borderRadius: '8px',
                    }}
                  />
                  <Area
                    type='monotone'
                    dataKey='netMount'
                    stroke='#a78bfa'
                    strokeWidth={3}
                    fill='url(#netMountFill)'
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className='rounded-xl border border-gray-700/80 bg-gray-800/70 p-5 shadow-lg'>
            <h2 className='text-lg font-semibold text-white'>Property status</h2>
            <div className='mt-6 space-y-6'>
              {[
                { label: 'Rooms', used: stats.rooms.length - availableRooms, total: stats.rooms.length, color: 'bg-indigo-400' },
                { label: 'Beds', used: stats.beds.length - availableBeds, total: stats.beds.length, color: 'bg-pink-400' },
                { label: 'Check-ins', used: checkedIn, total: stats.checkins.length, color: 'bg-amber-400' },
              ].map((item) => {
                const percent = item.total ? Math.round((item.used / item.total) * 100) : 0
                return (
                  <div key={item.label}>
                    <div className='mb-2 flex justify-between text-sm'>
                      <span className='text-gray-300'>{item.label}</span>
                      <span className='font-medium text-white'>{item.used} / {item.total}</span>
                    </div>
                    <div className='h-2 overflow-hidden rounded-full bg-gray-700'>
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: `${Math.min(percent, 100)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        </div>

        <section className='mt-6 overflow-hidden rounded-xl border border-gray-700/80 bg-gray-800/70 shadow-lg'>
          <div className='border-b border-gray-700 px-5 py-4'>
            <h2 className='text-lg font-semibold text-white'>Recent bookings</h2>
          </div>
          <div className='overflow-x-auto'>
            <table className='w-full text-left'>
              <thead className='bg-gray-900/40 text-xs uppercase tracking-wide text-gray-400'>
                <tr>
                  <th className='px-5 py-3 font-medium'>Guest</th>
                  <th className='px-5 py-3 font-medium'>Reference</th>
                  <th className='px-5 py-3 font-medium'>Date</th>
                  <th className='px-5 py-3 font-medium'>Status</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-gray-700/70'>
                {recentBookings.map((booking) => (
                  <tr key={booking.id || booking.reference} className='text-sm text-gray-300'>
                    <td className='px-5 py-4 font-medium text-white'>
                      {booking.booking_name || booking.customer_name || 'Guest'}
                    </td>
                    <td className='px-5 py-4'>{booking.reference || '—'}</td>
                    <td className='px-5 py-4'>
                      {booking.booking_date
                        ? new Date(booking.booking_date).toLocaleDateString()
                        : '—'}
                    </td>
                    <td className='px-5 py-4'>
                      <span className='rounded-full bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-200'>
                        {statusText(booking.status)}
                      </span>
                    </td>
                  </tr>
                ))}
                {!loading && recentBookings.length === 0 && (
                  <tr>
                    <td colSpan='4' className='px-5 py-8 text-center text-sm text-gray-400'>
                      No recent bookings found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  )
}

export default DashboardPage
