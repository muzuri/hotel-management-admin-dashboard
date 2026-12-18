import React, { useEffect, useState, useMemo, useContext } from 'react'
import { createPortal } from 'react-dom';
import { Search, Settings, Plus, Lock, X, Eye, Pencil, Trash2 } from "lucide-react";
import { IoAddCircle, IoBed } from "react-icons/io5"
import { MdMeetingRoom } from "react-icons/md";
import { motion } from 'framer-motion'
import axios from 'axios';
import { debounce } from "lodash";
import UserRoom from './UserRoom';
import LoadingRing from '../common/LoadingRing';
import { actionButtonClass } from '../common/tableStyles';
import { isTokenExpired, handleRole } from '../../context/AuthUtil'
import { AuthContext } from '../../context/AuthContext';

const RoomTable = ({ updateMessage, bookedRom }) => {
  // State to hold the data, loading status, and any errors
  const [rooms, setRoom] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;
  const [isDelete, setIsDelete] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [showRoomsTable, setShowRoomsTable] = useState(true);
  const [register, setRegister] = useState(false);
  const [editRowId, setEditRow] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [role, setRole] = useState('');
  // Lock Room  with room id
  const [lockRoom, setLockRoom] = useState(null);
  const [lockForm, setLockForm] = useState({ since: "", until: "", reason: "" });
  const [lockError, setLockError] = useState("");
  const [isLocking, setIsLocking] = useState(false);
  const { logout } = useContext(AuthContext);
  const [formData, setFormData] = useState({
    size: "",
    bed_size: "",
    floorNo: "",
    number_bed: "",
    room_category: "",
    view: "",
    price: "",
    currency: "",
    room_desc: "",
    room_num: "",
    branch_id: 1
  });
  const [buttons] = useState([
    {
      id: 1,
      allowed: ['ADMIN', 'SUPER_ADMIN', 'MANAGER'],
      label: "Add new Room",
      disabled: false,
      icon: <IoAddCircle size={18} />,
      onClick: () => updateMessage("newRoom"),
    },
  ]);
  // Fetch data when the component mounts
  useEffect(() => {
    const token = sessionStorage.getItem("token");
    if (!token) {
      setError("No token found");
      return;
    }
    if (isTokenExpired(token)) {
      console.error('Token is expired...')
      logout()
    }
    const user = handleRole()
    setRole(user.role)
    // Define the URL of the API
    const url = `${import.meta.env.VITE_API_BASE_URL}/hotel/room`;
    // Fetch data
    fetch(url, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${JSON.parse(token)}`,
        "Content-Type": "application/json",  // if you're sending JSON
        "Accept": "application/json"
      }
    })
      .then((response) => {
        console.log(response)
        if (!response.ok) {
          throw new Error('Network response was not ok---');
        }
        return response.json();
      })
      .then((data) => {
        setRoom(data);  // Store the fetched data
        setLoading(false);  // Set loading to false once the data is fetched
      })
      .catch((error) => {
        setError(error.message);  // Store any error that occurs during the fetch
        setLoading(false);  // Set loading to false if an error occurs
        console.log(error.message)
      });
  }, []);


  const openLockModal = (room) => {
    const today = new Date().toISOString().slice(0, 10);
    setLockRoom(room);
    setLockForm({
      since: today,
      until: today,
      reason: ""
    });
    setLockError("");
  };

  const closeLockModal = () => {
    setLockRoom(null);
    setLockError("");
  };

  const handleLockRoom = async () => {
    if (!lockRoom) return;
    if (!lockForm.since || !lockForm.until) {
      setLockError("Both dates are required.");
      return;
    }
    if (lockForm.until < lockForm.since) {
      setLockError("End date cannot be before start date.");
      return;
    }
    if (!lockForm.reason.trim()) {
      setLockError("Please provide a reason.");
      return;
    }
    try {
      const token = sessionStorage.getItem('token');
      if (!token) return;
      setIsLocking(true);
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/api/lock/room/${lockRoom.id}`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${JSON.parse(token)}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          since: lockForm.since,
          until: lockForm.until,
          reason: lockForm.reason.trim(),
        }),
      });
      if (response.status === 500) {
        console.error("Server error:", response);
        setLockError(response.message);
        return;
      }
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }
      closeLockModal();
    } catch (error) {
      console.error("Error in locking room:", error);
      setLockError("Failed to lock room. Please try again.");
    } finally {
      setIsLocking(false);
    }
  };


  // Empty dependency array means it runs once when the component mounts
  const handleSearch = (e) => {
    const term = e.target.value.toLowerCase();
    setSearchTerm(term);
    setCurrentPage(1);
  };
  const filteredRooms = rooms.filter((room) =>
    (room.room_category ?? "").toLowerCase().includes(searchTerm) ||
    (room.room_desc ?? "").toLowerCase().includes(searchTerm)
  );
  const totalPages = Math.ceil(filteredRooms.length / rowsPerPage);
  const paginatedRooms = filteredRooms.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, Math.max(totalPages, 1)));
  }, [totalPages]);

  // Delete Function
  const handleDelete = async (roomId) => {
    const confirmDelete = window.confirm(`Are you sure you want to delete Room with Room Number ${roomId}?`);
    if (confirmDelete) {
      if (!roomId) return;

      try {
        const token = sessionStorage.getItem('token');
        if (!token) return;
        await fetch(`${import.meta.env.VITE_API_BASE_URL}/hotel/room/${roomId}`, {
          method: "DELETE",
          headers: {
            "Authorization": `Bearer ${JSON.parse(token)}`,
            "Content-Type": "application/json",  // if you're sending JSON
          }
        });

        // Update State After Deletion
        setRoom((currentRooms) => currentRooms.filter((item) => item.id !== roomId))
      } catch (error) {
        console.error("Error deleting item:", error);
      }
    }
  };
  const clickEdit = () => {
    updateMessage("editRoom")
  }
  const handleView = (room) => {
    setSelectedRow(room);
    setShowRoomsTable(false);
  }

  const handleUpdate = async () => {
    setUpdateError("");
    try {
      const token = sessionStorage.getItem('token')
      if (!token) {
        setUpdateError("Your session has ended. Please sign in again.");
        return;
      }
      await axios.put(
        `${import.meta.env.VITE_API_BASE_URL}/hotel/room/${selectedRoom.id}`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${JSON.parse(token)}`
          }
        }
      );

      const newData = rooms.map((u) =>
        u.id === selectedRoom.id ? { ...u, ...formData } : u
      );
      setRoom(newData);
      closeModal();
    } catch (err) {
      console.error("Update error:", err);
      setUpdateError(
        err.response?.status === 403
          ? "You are not authorized to update this room. Check your account permissions or sign in again."
          : "Unable to update the room. Please try again."
      );
    }
  };
  const closeModal = () => {
    setUpdateError("");
    setSelectedRoom(null);
    setFormData(
      {
        id: "",
        size: "",
        bed_size: "",
        floorNo: "",
        number_bed: "",
        room_category: "",
        view: "",
        price: "",
        currency: "",
        room_desc: "",
        room_num: "",
        branch_id: 1
      }
    );
    setShowModal(false);
    setShowRoomsTable(true);
  };
  const openEditModal = (row) => {
    setUpdateError("");
    setSelectedRoom(row);
    setFormData(
      {
        id: row.id,
        size: row.size,
        bed_size: row.bed_size,
        floorNo: row.floorNo,
        number_bed: row.number_bed,
        room_category: row.room_category,
        view: row.view,
        price: row.price,
        currency: row.currency,
        room_desc: row.room_desc,
        branch_id: row.branch_id,
        room_num: row.room_num
      }
    );
    setShowModal(true);
    setShowRoomsTable(false)
  };
  const handleClose = () => {
    setSelectedRow(null);
    setShowRoomsTable(true);
  }

  // Render loading, error, or data depending on the state
  if (loading) {
    return <LoadingRing></LoadingRing>
  }

  if (error) {
    return <div>Error: {error}</div>;
  }
  return (
    <motion.div
      className='bg-gray-800 bg-opacity-50 backdrop-blur-md shadow-lg rounded-xl p-6 border border-gray-700'
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
    >

      <div className='mb-6 flex flex-wrap items-center justify-between gap-4'>
        <div className='flex gap-4'>
          {/* {buttons.map((btn) => role && btn.allowed.includes(role) && (
            <motion.button
              key={btn.id}
              whileTap={{ scale: 0.95 }}
              disabled={btn.disabled}
              onClick={btn.onClick}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-800
            ${btn.disabled ? "cursor-not-allowed bg-gray-700 text-gray-500" : "bg-emerald-500 text-gray-950 hover:bg-emerald-400"}`}
            >
              {btn.icon}
              {btn.label}
            </motion.button>
          ))} */}
        </div>
        <div className='relative w-full sm:w-64'>
          <input
            type='text'
            placeholder='Search room...'
            aria-label='Search rooms'
            className='w-full rounded-lg border border-gray-600 bg-gray-900/50 py-2.5 pl-10 pr-4 text-sm text-gray-100 placeholder-gray-400 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30'
            value={searchTerm}
            onChange={handleSearch}
          />
          <Search className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' size={18} aria-hidden='true' />
        </div>
      </div>
      {selectedRow && (
        <div className="mt-4 p-4 border rounded">
          <h3 className="text-lg font-semibold mb-2">{`Information about ${selectedRow.room_desc}`}</h3>
          <p><strong>Room Description:</strong> {selectedRow.room_desc}</p>
          <p><strong>Price:</strong> {selectedRow.price}</p>
          <button
            onClick={handleClose}
            className="mt-2 text-sm text-blue-600 hover:underline"
          >
            Close
          </button>
        </div>

      )}


      <div>
        {showRoomsTable && (
          <div className='overflow-x-auto rounded-xl border border-gray-700/80 bg-gray-900/30'>
            <table className='min-w-full text-left text-sm'>
              <thead className='border-b border-gray-700/80 bg-gray-900/60'>
                <tr>
                  <th scope='col' className='whitespace-nowrap px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-400'>
                    Room ID
                  </th>
                  <th scope='col' className='whitespace-nowrap px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-400'>
                    Room Number
                  </th>
                  <th scope='col' className='whitespace-nowrap px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-400'>
                    Room Description
                  </th>
                  <th scope='col' className='whitespace-nowrap px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-400'>
                    Room Category
                  </th>
                  <th scope='col' className='whitespace-nowrap px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-400'>
                    Number Beds
                  </th>
                  <th scope='col' className='whitespace-nowrap px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-400'>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className='divide-y divide-gray-700/70'>
                {filteredRooms.length === 0 && (
                  <tr>
                    <td colSpan={6} className='px-6 py-12 text-center text-sm text-gray-400'>
                      No rooms found.
                    </td>
                  </tr>
                )}
                {paginatedRooms.map((room) => (

                  // <tbody className='divide divide-gray-700'>
                  // 	{rooms.sort((a, b) => a.room_num - b.room_num).map((room) => (

                  <motion.tr
                    className='transition-colors hover:bg-gray-700/30'
                    key={room.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    <td className='whitespace-nowrap px-6 py-4 font-medium text-gray-400'>
                      {room.id}
                    </td>
                    <td className='whitespace-nowrap px-6 py-4 font-semibold text-gray-100'>
                      <span className='inline-flex rounded-full border border-indigo-400/20 bg-indigo-400/10 px-2.5 py-1 text-xs font-medium text-indigo-300'>
                        #Room-{room.room_num}
                      </span>
                    </td>
                    <td className='min-w-48 px-6 py-4 text-gray-300'>
                      {room.room_desc}
                    </td>
                    <td className='whitespace-nowrap px-6 py-4'>
                      <span className='inline-flex rounded-full border border-indigo-400/20 bg-indigo-400/10 px-2.5 py-1 text-xs font-medium text-indigo-300'>
                        {room.room_category}
                      </span>
                    </td>
                    <td className='whitespace-nowrap px-6 py-4 text-gray-300'>
                      <span className='inline-flex rounded-full border border-indigo-400/20 bg-indigo-400/10 px-2.5 py-1 text-xs font-medium text-indigo-300'>
                        {room.number_bed} Bed{room.number_bed > 1 ? 's' : ''}
                      </span>
                    </td>
                    <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>
                      <div className='flex items-center gap-2'>
                        <button
                          type='button'
                          onClick={() => openEditModal(room)}
                          className={`${actionButtonClass} border-indigo-500/30 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20 focus-visible:ring-indigo-400`}
                        >
                          <Pencil size={15} aria-hidden='true' />
                          Edit
                        </button>
                        <button
                          type='button'
                          title='Lock room'
                          onClick={() => openLockModal(room)}
                          className={`${actionButtonClass} border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 focus-visible:ring-amber-400`}
                        >
                          <Lock size={15} aria-hidden='true' />
                          Lock
                        </button>
                        <button
                          type='button'
                          onClick={() => handleView(room)}
                          className={`${actionButtonClass} border-gray-600 bg-gray-700/50 text-gray-200 hover:bg-gray-700 focus-visible:ring-gray-400`}
                        >
                          <Eye size={15} aria-hidden='true' />
                          View
                        </button>
                        <button
                          type='button'
                          onClick={() => handleDelete(room.id)}
                          className={`${actionButtonClass} border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20 focus-visible:ring-red-400`}
                        >
                          <Trash2 size={15} aria-hidden='true' />
                          Delete
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {showRoomsTable && totalPages > 0 && (
          <div className='mt-4 flex flex-wrap items-center justify-between gap-3'>
            <p className='text-sm text-gray-400'>
              Showing {(currentPage - 1) * rowsPerPage + 1}
              –{Math.min(currentPage * rowsPerPage, filteredRooms.length)} of {filteredRooms.length}
            </p>
            <div className='flex flex-wrap items-center gap-1'>
              <button
                type='button'
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={currentPage === 1}
                className='rounded-lg border border-gray-600 bg-gray-700/50 px-3 py-2 text-sm text-gray-200 transition-colors hover:bg-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-50'
              >
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                <button
                  key={page}
                  type='button'
                  onClick={() => setCurrentPage(page)}
                  aria-current={currentPage === page ? 'page' : undefined}
                  className={`rounded-lg border px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                    currentPage === page
                      ? 'border-indigo-500/50 bg-indigo-500/20 text-indigo-200'
                      : 'border-gray-600 bg-gray-700/50 text-gray-200 hover:bg-gray-700'
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                type='button'
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                disabled={currentPage === totalPages}
                className='rounded-lg border border-gray-600 bg-gray-700/50 px-3 py-2 text-sm text-gray-200 transition-colors hover:bg-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-50'
              >
                Next
              </button>
            </div>
          </div>
        )}
        {/* Edit Modal */}
        {showModal && (
          <div className="bg-gray-800 bg-opacity-50 bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-800 bg-opacity-50 bg-opacity-50 rounded-xl p-6 w-full max-w-md shadow-lg">
              <h3 className="text-lg font-bold mb-4">Edit Room</h3>
              <div className="space-y-4">
                <div>
                  <label className="block mb-1 text-sm font-medium">Room Number</label>
                  <input
                    type="text"
                    name="room_num"
                    value={formData.room_num}
                    onChange={(e) =>
                      setFormData({ ...formData, room_num: e.target.value })
                    }
                    className="border p-2 w-full rounded"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-sm font-medium">Room Size</label>
                  <input
                    type="text"
                    name="size"
                    value={formData.size}
                    onChange={(e) =>
                      setFormData({ ...formData, size: e.target.value })
                    }
                    className="border p-2 w-full rounded"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-sm font-medium">Bed Size</label>
                  <input
                    type="text"
                    name="bed_size"
                    value={formData.bed_size}
                    onChange={(e) =>
                      setFormData({ ...formData, bed_size: e.target.value })
                    }
                    className="border p-2 w-full rounded"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-sm font-medium">Floor No</label>
                  <input
                    type="text"
                    name="floorNo"
                    value={formData.floorNo}
                    onChange={(e) =>
                      setFormData({ ...formData, floorNo: e.target.value })
                    }
                    className="border p-2 w-full rounded"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-sm font-medium">Number of Beds</label>
                  <input
                    type="text"
                    name="number_bed"
                    value={formData.number_bed}
                    onChange={(e) =>
                      setFormData({ ...formData, number_bed: e.target.value })
                    }
                    className="border p-2 w-full rounded"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-sm font-medium">View Info</label>
                  <input
                    type="text"
                    name="view"
                    value={formData.view}
                    onChange={(e) =>
                      setFormData({ ...formData, view: e.target.value })
                    }
                    className="border p-2 w-full rounded"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-sm font-medium">Room Category</label>
                  <input
                    type="text"
                    name="room_category"
                    value={formData.room_category}
                    onChange={(e) =>
                      setFormData({ ...formData, room_category: e.target.value })
                    }
                    className="border p-2 w-full rounded"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-sm font-medium">Room Description</label>
                  <input
                    type="text"
                    name="room_desc"
                    value={formData.room_desc}
                    onChange={(e) =>
                      setFormData({ ...formData, room_desc: e.target.value })
                    }
                    className="border p-2 w-full rounded"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-sm font-medium">Price</label>
                  <input
                    type="text"
                    name="price"
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({ ...formData, price: e.target.value })
                    }
                    className="border p-2 w-full rounded"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-sm font-medium">Currency</label>
                  <input
                    type="text"
                    name="currency"
                    value={formData.currency}
                    onChange={(e) =>
                      setFormData({ ...formData, currency: e.target.value })
                    }
                    className="border p-2 w-full rounded"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-sm font-medium">Branch Id</label>
                  <input
                    type="text"
                    name="branch_id"
                    value={formData.branch_id}
                    onChange={(e) =>
                      setFormData({ ...formData, branch_id: e.target.value })
                    }
                    className="border p-2 w-full rounded"
                  />
                </div>
              </div>
              {updateError && (
                <p role="alert" className="text-red-400 mt-4">{updateError}</p>
              )}
              <div className="flex justify-end gap-2 mt-6">
                <button
                  onClick={closeModal}
                  className="bg-gray-300 text-black px-4 py-2 rounded"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdate}
                  className="bg-green-500 text-white px-4 py-2 rounded"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        )}
        {lockRoom && createPortal(
          <div
            className='fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4'
            onClick={closeLockModal}
          >
            <motion.div
              role='dialog'
              aria-modal='true'
              aria-labelledby='lock-room-title'
              className='max-h-full w-full max-w-2xl overflow-y-auto rounded-xl border border-gray-700 bg-gray-800 p-8 shadow-2xl'
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className='mb-4 flex items-center justify-between'>
                <h3 id='lock-room-title' className='flex items-center gap-2 text-xl font-semibold text-gray-100'>
                  <Lock size={18} className='text-yellow-400' />
                  Lock a Room - {lockRoom.room_category ?? "-"}
                </h3>
                <button aria-label='Close lock dialog' className='text-gray-400 hover:text-gray-200' onClick={closeLockModal}>
                  <X size={18} />
                </button>
              </div>
              <div className='space-y-4'>
                <div className='grid grid-cols-2 gap-3'>
                  <div>
                    <label className='mb-1 block text-sm font-medium text-gray-300'>Since</label>
                    <input
                      type='date'
                      value={lockForm.since}
                      onChange={(e) => setLockForm({ ...lockForm, since: e.target.value })}
                      className='w-full rounded-lg bg-gray-700 px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500'
                    />
                  </div>
                  <div>
                    <label className='mb-1 block text-sm font-medium text-gray-300'>Until</label>
                    <input
                      type='date'
                      value={lockForm.until}
                      min={lockForm.since}
                      onChange={(e) => setLockForm({ ...lockForm, until: e.target.value })}
                      className='w-full rounded-lg bg-gray-700 px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500'
                    />
                  </div>
                </div>
                <div>
                  <label className='mb-1 block text-sm font-medium text-gray-300'>Reason</label>
                  <textarea
                    rows={6}
                    value={lockForm.reason}
                    onChange={(e) => setLockForm({ ...lockForm, reason: e.target.value })}
                    placeholder='e.g. Maintenance'
                    className='w-full rounded-lg bg-gray-700 px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500'
                  />
                </div>
                {lockError && <p className='text-sm text-red-400'>{lockError}</p>}
              </div>
              <div className='mt-6 flex justify-end gap-2'>
                <button
                  onClick={closeLockModal}
                  className='rounded-lg bg-gray-600 px-4 py-2 text-white hover:bg-gray-500'
                >
                  Cancel
                </button>
                <button
                  onClick={handleLockRoom}
                  disabled={isLocking}
                  className='rounded-lg bg-yellow-500 px-4 py-2 font-medium text-black hover:bg-yellow-400 disabled:opacity-50'
                >
                  {isLocking ? "Locking..." : "Lock Room"}
                </button>
              </div>
            </motion.div>
          </div>
          , document.body)}
      </div>
    </motion.div>
  )
}

export default RoomTable