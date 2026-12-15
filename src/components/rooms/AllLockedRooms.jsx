import { useContext, useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { IoAddCircle } from "react-icons/io5"
import { AlertCircle, Calendar, Lock, Unlock, ChevronRight } from 'lucide-react'
import { AuthContext } from '../../context/AuthContext'
import { isTokenExpired } from '../../context/AuthUtil'
import LoadingRing from '../common/LoadingRing'
import { handleRole } from '../../context/AuthUtil'
import AlertMessage from '../common/AlertMessage'

const AllLockedRooms = () => {
  const [lockedRooms, setLockedRooms] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [inDate, setInDate] = useState('')
  const [outDate, setOutDate] = useState('')
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [selectedRoomBeds, setSelectedRoomBeds] = useState([])
  const [loadingBeds, setLoadingBeds] = useState(false)
  const [bedsError, setBedsError] = useState('')
  const [unlockedLocks, setUnlockedLocks] = useState(new Set())
  const [isUnlocking, setIsUnlocking] = useState(false)
  const { logout } = useContext(AuthContext)
  const [role, setRole] = useState('')

  useEffect(() => {
      const token = sessionStorage.getItem("token");
      if (!token) {
          setError("No token found");
          return;
      }
      const user = handleRole()
      setRole(user.role)
    }, []);
  const getToken = () => {
    const token = sessionStorage.getItem('token')
    if (!token) return null
    if (isTokenExpired(token)) {
      logout()
      return null
    }
    return JSON.parse(token)
  }

  const fetchLockedRooms = async (checkInDate, checkOutDate) => {
    if (!checkInDate || !checkOutDate) {
      setError('Please select both check-in and check-out dates')
      return
    }

    setLoading(true)
    setError('')
    setUnlockedLocks(new Set())

    try {
      const token = getToken()
      if (!token) {
        setError('Authentication failed. Please log in again.')
        return
      }

      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/api/locked/room/period?in=${checkInDate}&out=${checkOutDate}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
        }
      )

      if (!response.ok) {
        throw new Error(`Failed to fetch locked rooms: ${response.status}`)
      }

      const data = await response.json()
      console.log('📋 Locked rooms by period:', data)
      setLockedRooms(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Error fetching locked rooms:', err)
      setError(err.message || 'Failed to load locked rooms.')
      setLockedRooms([])
    } finally {
      setLoading(false)
    }
  }
  const [buttons] = useState([
    {
      id: 1,
      allowed: ['ADMIN', 'SUPER_ADMIN', 'MANAGER'],
      label: "Unlock the room",
      disabled: false,
      icon: <IoAddCircle size={18} />
    },
  ]);
  const fetchLockedBedsForRoom = async (roomId) => {
    setLoadingBeds(true)
    setBedsError('')

    try {
      const token = getToken()
      if (!token) {
        setBedsError('Authentication failed. Please log in again.')
        return
      }

      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/api/locked/${roomId}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
        }
      )

      if (!response.ok) {
        throw new Error(`Failed to fetch room locks: ${response.status}`)
      }

      const data = await response.json()
      console.log('🛏️ Locked beds for room:', data)
      setSelectedRoomBeds(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Error fetching room locks:', err)
      setBedsError(err.message || 'Failed to load locked beds.')
      setSelectedRoomBeds([])
    } finally {
      setLoadingBeds(false)
    }
  }

  const handleSearch = () => {
    fetchLockedRooms(inDate, outDate)
  }

  const handleRoomClick = (room) => {
    setSelectedRoom(room)
    console.log('Selected Room:', room)
    fetchLockedBedsForRoom(room.id)
  }

  const handleUnlockBedLock = async (lockRecord) => {
    console.log('Attempting to unlock bed lock:', selectedRoom)
    if (!lockRecord || !lockRecord.id) {
      alert('Invalid lock record selected')
      return
    }

    if (!selectedRoom || !selectedRoom.id) {
      alert('Invalid room selected')
      return
    }

    setIsUnlocking(true)

    try {
      const token = getToken()
      if (!token) {
        alert('Authentication failed. Please log in again.')
        return
      }

      const requestBody = {
        since: lockRecord.since,
        until: lockRecord.until,
      }

      // Try endpoint: /api/unlock/{lockId}
      const url = `${import.meta.env.VITE_API_BASE_URL}/api/unlock/${lockRecord.id}`
      // http://localhost:8080/api/unlock/57

      console.log('🔓 Unlock Bed Lock Request:', {
        url,
        lockId: lockRecord.id,
        roomId: selectedRoom.id,
        bedId: lockRecord.bed?.id,
        bedNum: lockRecord.bed?.bed_num,
        body: requestBody,
      })

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
         body: JSON.stringify(requestBody),
      })

      console.log('🔓 Unlock Response Status:', response.status)

      if (!response.ok) {
        const responseText = await response.text()
        console.log('🔓 Unlock Response Body:', responseText)
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`
        try {
          const errorData = JSON.parse(responseText)
          errorMessage = errorData.message || errorData.error || errorMessage
        } catch {
          errorMessage = responseText || errorMessage
        }
        throw new Error(errorMessage)
      }

      setUnlockedLocks((prev) => new Set([...prev, lockRecord.id]))
      setSuccessMessage(`✅ Bed unlocked successfully!`)
    } catch (err) {
      console.error('❌ Error unlocking bed:', err)
      setError(`Error: ${err.message}`)
    } finally {
      setIsUnlocking(false)
    }
  }

  const handleUnlockRoomLock = async () => {
   console.log('Attempting to unlock Room lock:', selectedRoom)
    if (!selectedRoom || !selectedRoom.id) {
      alert('Invalid room selected')
      return
    }

    setIsUnlocking(true)

    try {
      const token = getToken()
      if (!token) {
        alert('Authentication failed. Please log in again.')
        return
      }

      const requestBody = {
        since: inDate,
        until: outDate,
      }

      
      // Try endpoint: /api/unlock/{lockId}
      const url = `${import.meta.env.VITE_API_BASE_URL}/api/unlock/room/${selectedRoom.id}`
      // http://localhost:8080/api/unlock/room/57

      console.log('🔓 Unlock Room Lock Request:', {
        url,
        roomId: selectedRoom.id,
        body: requestBody,
      })

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
         body: JSON.stringify(requestBody),
      })

      console.log('🔓 Unlock Response Status:', response.status)

      if (!response.ok) {
        const responseText = await response.text()
        console.log('🔓 Unlock Response Body:', responseText)
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`
        try {
          const errorData = JSON.parse(responseText)
          errorMessage = errorData.message || errorData.error || errorMessage
        } catch {
          errorMessage = responseText || errorMessage
        }
        throw new Error(errorMessage)
      }

      // setUnlockedLocks((prev) => new Set([...prev, lockRecord.id]))
      setSuccessMessage(`✅ Room unlocked successfully!`)
    } catch (err) {
      console.error('❌ Error unlocking bed:', err)
      setError(`Error: ${err.message}`)
    } finally {
      setIsUnlocking(false)
    }
  }

  const getActiveLocks = () => {
    return selectedRoomBeds.filter((lock) => {
      // Filter out already unlocked locks
      if (unlockedLocks.has(lock.id)) {
        return false
      }

      // Filter by date range if dates are selected
      if (inDate && outDate) {
        const lockStart = new Date(lock.since)
        const lockEnd = new Date(lock.until)
        const searchStart = new Date(inDate)
        const searchEnd = new Date(outDate)

        // Check if lock period overlaps with search date range
        // Lock overlaps if: lockStart <= searchEnd AND lockEnd >= searchStart
        return lockStart <= searchEnd && lockEnd >= searchStart
      }

      return true
    })
  }

  const th = 'px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'
  const td = 'px-6 py-4 whitespace-nowrap text-sm text-gray-300'

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      {/* Search Section */}
      <motion.div
        className='bg-gray-800 bg-opacity-50 backdrop-blur-md shadow-lg rounded-xl p-6 border border-gray-700'
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <h2 className='text-xl font-semibold text-gray-100 mb-6 flex items-center gap-2'>
          <Lock size={20} />
          Locked Rooms by Date Range
        </h2>

        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6'>
          <div>
            <label htmlFor="checkInDate" className='block text-sm font-medium text-gray-300 mb-2'>
              <Calendar size={16} className='inline mr-2' />
              Check-in Date
            </label>
            <input
              id="checkInDate"
              type='date'
              value={inDate}
              onChange={(e) => setInDate(e.target.value)}
              className='w-full px-4 py-2 rounded-lg border border-gray-600 bg-gray-700 text-white placeholder-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 outline-none transition'
            />
          </div>

          <div>
            <label htmlFor="checkOutDate" className='block text-sm font-medium text-gray-300 mb-2'>
              <Calendar size={16} className='inline mr-2' />
              Check-out Date
            </label>
            <input
              id="checkOutDate"
              type='date'
              value={outDate}
              onChange={(e) => setOutDate(e.target.value)}
              className='w-full px-4 py-2 rounded-lg border border-gray-600 bg-gray-700 text-white placeholder-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 outline-none transition'
            />
          </div>

          <div className='flex items-end'>
            <button
              onClick={handleSearch}
              disabled={loading}
              className='w-full px-6 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-900 disabled:opacity-50 text-white font-medium rounded-lg transition'
            >
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>
        </div>

        {error && (
          <div className='flex items-start gap-3 rounded-lg border border-red-200 bg-red-50/10 px-4 py-3 text-sm text-red-400 mb-6'>
            <AlertCircle size={18} className='shrink-0 mt-0.5' />
            <span>{error}</span>
          </div>
        )}
      </motion.div>

      {/* Rooms List */}
      {!loading && lockedRooms.length > 0 && (
        <motion.div
          className='bg-gray-800 bg-opacity-50 backdrop-blur-md shadow-lg rounded-xl p-6 border border-gray-700'
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h3 className='text-lg font-semibold text-gray-100 mb-4'>
            {lockedRooms.length} room(s) with locked bed(s)
          </h3>
          <div className='space-y-2'>
            {lockedRooms.map((room) => (
              <button
                key={room.id}
                onClick={() => handleRoomClick(room)}
                className='w-full text-left px-4 py-3 bg-gray-700/50 hover:bg-gray-700 border border-gray-600 rounded-lg transition flex items-center justify-between group'
              >
                <div>
                  <p className='font-medium text-gray-100'>
                    Room {room.room_num}
                  </p>
                  <p className='text-sm text-gray-400'>
                    {room.room_category}
                  </p>
                </div>
                <ChevronRight size={20} className='text-gray-400 group-hover:text-gray-200 transition' />
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {!loading && lockedRooms.length === 0 && inDate && outDate && (
        <motion.div
          className='bg-gray-800 bg-opacity-50 backdrop-blur-md shadow-lg rounded-xl p-8 border border-gray-700 text-center'
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <Lock size={40} className='mx-auto text-gray-500 mb-3' />
          <p className='text-gray-300 font-medium'>No locked rooms found for the selected date range</p>
        </motion.div>
      )}

      {loading && (
        <div className='flex justify-center py-12'>
          <LoadingRing />
        </div>
      )}

      {/* Room Details Modal */}
      {selectedRoom && (
        <div
          className='fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4'
          // onClick={() => setSelectedRoom(null)}
        >
          <motion.div // w-full max-w-2xl rounded-xl 
            className='border border-gray-700 bg-gray-800 shadow-2xl max-h-[90vh] overflow-y-auto'
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className='sticky top-0 bg-gray-800 border-b border-gray-700 p-6'>
              <h3 className='text-2xl font-semibold text-gray-100'>
                Room {selectedRoom.room_num}
              </h3>
              <p className='text-sm text-gray-400 mt-1'>
                {selectedRoom.room_category} • Floor {selectedRoom.floorNo}
              </p>
              {successMessage || error ? (
                <AlertMessage type={error ? 'error' : 'success'} message={error || successMessage} />
              ) : null}
            </div>

            <div className='p-6'>
              {loadingBeds ? (
                <div className='flex justify-center py-8'>
                  <LoadingRing />
                </div>
              ) : bedsError ? (
                <div className='flex items-start gap-3 rounded-lg border border-red-200 bg-red-50/10 px-4 py-3 text-sm text-red-400'>
                  <AlertCircle size={18} className='shrink-0 mt-0.5' />
                  <span>{bedsError}</span>
                </div>
              ) : getActiveLocks().length > 0 ? (
                <div className='space-y-4'>
                  <h4 className='font-medium text-gray-200'>Locked Bed{getActiveLocks().length > 1 ? 's' : ''} ({getActiveLocks().length}): {buttons.map((btn) => role && btn.allowed.includes(role) && (
                          <motion.button
                            key={btn.id}
                            whileTap={{ scale: 0.95 }}
                            disabled={btn.disabled}
                            onClick={()=> handleUnlockRoomLock()}
                            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-800
                              ${btn.disabled ? "cursor-not-allowed bg-gray-700 text-gray-500" : "bg-emerald-500 text-gray-950 hover:bg-emerald-400"}`}
                          >
                            {/* {btn.icon} */}
                            <Unlock size={16} />
                            {btn.label}
                          </motion.button>
                        ))}</h4>
                  <div className='overflow-x-auto'>
                    <table className='w-full divide-y divide-gray-900'>
                      <thead>
                        <tr className='bg-gray-900/50'>
                          <th className={th}>Bed Number</th>
                          <th className={th}>Size</th>
                          <th className={th}>Locked Since</th>
                          <th className={th}>Locked Until</th>
                          <th className={th}>Reason</th>
                          <th className={th}>Actions</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y divide-gray-700'>
                        {getActiveLocks().map((lockRecord) => (
                          <tr key={lockRecord.id} className='bg-yellow-500/5 hover:bg-yellow-500/10'>
                            <td className={td}>
                              <span className='font-medium'>{lockRecord.bed?.bed_num || `Bed #${lockRecord.bed?.id}`}</span>
                            </td>
                            <td className={td}>{lockRecord.bed?.size || '-'}</td>
                            <td className={td}>{lockRecord.since || '-'}</td>
                            <td className={td}>{lockRecord.until || '-'}</td>
                            <td className={td}>
                              <span className='inline-flex px-2 py-1 rounded bg-yellow-500/20 text-yellow-300 text-xs font-medium'>
                                {lockRecord.reason || 'N/A'}
                              </span>
                            </td>
                            <td className='px-6 py-4 whitespace-nowrap text-sm'>
                              <button
                                onClick={() => handleUnlockBedLock(lockRecord)}
                                disabled={isUnlocking}
                                className='inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-500 disabled:bg-green-900 disabled:opacity-50 text-white text-xs font-medium rounded-lg transition'
                              >
                                <Unlock size={16} />
                                Unlock
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className='text-center py-6'>
                  <Unlock size={32} className='mx-auto text-gray-500 mb-2' />
                  <p className='text-gray-400'>
                    All beds in this room have been unlocked
                  </p>
                </div>
              )}
            </div>

            <div className='sticky bottom-0 bg-gray-800 border-t border-gray-700 p-6 flex justify-end'>
              <button
                onClick={() => setSelectedRoom(null)}
                className='px-6 py-2 rounded-lg border border-gray-600 bg-gray-700 text-gray-300 hover:bg-gray-600 font-medium transition'
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  )
}

export default AllLockedRooms
