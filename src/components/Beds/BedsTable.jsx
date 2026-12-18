import React, { useEffect, useState, useContext } from 'react'
import { createPortal } from 'react-dom';
import { AuthContext } from '../../context/AuthContext';
import { motion } from "framer-motion";
import { Pencil, Search, Trash2, Check, X, Lock } from "lucide-react";
import { IoAddCircle, IoBed } from "react-icons/io5"
import { useNavigate } from "react-router-dom";
import { isTokenExpired } from '../../context/AuthUtil'
import axios from 'axios';
import Buttons from '../common/Buttons';
import LoadingRing from '../common/LoadingRing';
import { actionButtonClass } from '../common/tableStyles';
import { getCurrencySymbol } from '../Utils/helpers';

const BedsTable = ({ updateMessage }) => {
	const [isLoading, setIsLoading] = useState(true);
	const [data, setData] = useState([]); // Store API data
	const [search, setSearch] = useState(""); // Search input state
	const [filteredData, setFilteredData] = useState([]); // Store filtered data
	const [selectedRow, setSelectedRow] = useState(null);
	const [selectedBed, setSelectedBed] = useState(null);
	const [showBedsTable, setShowBedsTable] = useState(true);
	const [showModal, setShowModal] = useState(false);
	const [confirmDelete, setConfirmDelete] = useState(false);
	const [statusConfirmationBed, setStatusConfirmationBed] = useState(null);
	const [isChangingStatus, setIsChangingStatus] = useState(false);
	const [statusError, setStatusError] = useState("");
	const { logout } = useContext(AuthContext);
	const [currentPage, setCurrentPage] = useState(1);
	const [rowsPerPage, setRowsPerPage] = useState(10);
	const [formData, setFormData] = useState({
		size: "",
		bed_num: "",
		currency: "",
		price: "",
		status: "",
		matt_size: "",
		magnitude: "",
		bed_size_name: ""
	});
	const [lockBed, setLockBed] = useState(null);
	const [rooms, setRooms] = useState({});
	const [lockForm, setLockForm] = useState({ since: "", until: "", reason: "" });
	const [lockError, setLockError] = useState("");
	const [isLocking, setIsLocking] = useState(false);
	// 	const [viewStack, setViewStack] = useState(["ListBeds"]);
	//     const currentView = viewStack[viewStack.length-1];
	//     const goTo = (view) => setViewStack((prev) => [...prev, view]);
	//     const goBack = () => {
	//     if (viewStack.length > 1) {
	//       setViewStack((prev) => prev.slice(0, -1));
	//     }
	//   };
	useEffect(() => {
		// Fetch data from API
		const url = `${import.meta.env.VITE_API_BASE_URL}/hotel/bed`
		const fetchData = async () => {
			try {
				const token = sessionStorage.getItem('token');
				if (!token) return;
				if (isTokenExpired(token)) {
					console.error('Token is expired...')
					logout()
				}
				const response = await fetch(url, {
					method: "GET",
					headers: {
						"Authorization": `Bearer ${JSON.parse(token)}`,
						"Content-Type": "application/json",  // if you're sending JSON
					}
				});
				const result = await response.json();
				console.log(result);
				setData(result);
				setFilteredData(result); // Initialize filteredData with full data
				console.log("Beds status is" + result)
			} catch (error) {
				console.error("Error fetching data:", error);
			}
		};
		fetchData();
		const fetchRooms = async () => {
			try {
				const token = sessionStorage.getItem('token');
				if (!token) return;
				const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/hotel/room`, {
					headers: {
						"Authorization": `Bearer ${JSON.parse(token)}`,
						"Content-Type": "application/json",
					}
				});
				const roomList = await response.json();
				// One important detail: if multiple records have the same id, the last record with that 
				// ID will overwrite the earlier one. Also, JavaScript object keys are strings or symbols, 
				// so numeric IDs become string keys internally.
				setRooms(Object.fromEntries(roomList.map((r) => [r.id, r])));
			} catch (error) {
				console.error("Error fetching rooms:", error);
			}
		};
		fetchRooms();
		setIsLoading(false)
	}, []);

	useEffect(() => {
		// Filter data based on search input
		const filtered = data.filter((item) =>
			item.currency.toLowerCase().includes(search.toLowerCase())
		);
		setFilteredData(filtered);
		setCurrentPage(1); // Reset to first page on search
	}, [search, data]);
	const totalPages = Math.ceil(filteredData.length / rowsPerPage);

	const handlePageChange = (pageNumber) => {
		setCurrentPage(pageNumber);
	};

	const handleNext = () => {
		if (currentPage < totalPages) {
			setCurrentPage((prev) => prev + 1);
		}
	};

	const handlePrevious = () => {
		if (currentPage > 1) {
			setCurrentPage((prev) => prev - 1);
		}
	};

	const handleRowsChange = (e) => {
		setRowsPerPage(parseInt(e.target.value));
		setCurrentPage(1); // Reset to first page on change
	};

	const paginatedData = filteredData.slice(
		(currentPage - 1) * rowsPerPage,
		currentPage * rowsPerPage
	);
	const closeModal = () => {
		setSelectedBed(null);
		setFormData(
			{
				size: "",
				bed_num: "",
				currency: "",
				price: "",
				status: "",
				matt_size: "",
				magnitude: "",
				bed_size_name: ""
			}
		);
		setShowModal(false);
		setShowBedsTable(true);
	};
	const HandleConfrimDelete = (bedId) => {
		setConfirmDelete(true)
	}
	// Delete Function
	const handleDelete = async (bedId) => {
		// const confirmDelete = window.confirm("Are you sure you want to delete?");
		if (!bedId) return;

		try {
			const token = sessionStorage.getItem('token')
			if (!token) return;
			await fetch(`${import.meta.env.VITE_API_BASE_URL}/hotel/bed/activate/${bedId}`, {
				method: "PUT",
				headers: {
					"Authorization": `Bearer ${JSON.parse(token)}`,
					"Content-Type": "application/json",  // if you're sending JSON
				}
			});

			// Update State After Deletion
			setData(data.filter((item) => item.id !== bedId))
		} catch (error) {
			console.error("Error deleting item:", error);
		}
	};
	const openLockModal = (bed) => {
		const today = new Date().toISOString().slice(0, 10);
		setLockBed(bed);
		setLockForm({ since: today, until: today, reason: "" });
		setLockError("");
	};

	const closeLockModal = () => {
		setLockBed(null);
		setLockError("");
	};

	const handleLockBed = async () => {
		if (!lockBed) return;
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
				`${import.meta.env.VITE_API_BASE_URL}/api/lock/${lockBed.id}`, {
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
			console.log({
				Id: lockBed.id, since: lockForm.since,
				until: lockForm.until,
				reason: lockForm.reason.trim()
			})
			if (response.status === 404) {
				setLockError("This bed is already locked in the selected date range.");
				return;
			}
			if (!response.ok) {
				const errorText = await response.json();
				console.error("Error in locking bed:", errorText);
				throw new Error(`${response.status}: ${errorText.message}`);
			}
			const data = await response.json();
			console.log("Bed locked successfully:", data);
			closeLockModal();
		} catch (error) {
			console.error("Error in locking bed:");
			setLockError(`${error}`);
		} finally {
			setIsLocking(false);
		}
	};
	const handleChangeStatus = async () => {
		if (!statusConfirmationBed) return;
		try {
			const token = sessionStorage.getItem('token')
			if (!token) throw new Error("Your session has ended. Please sign in again.");
			setIsChangingStatus(true);
			setStatusError("");
			const response = await fetch(
				`${import.meta.env.VITE_API_BASE_URL}/hotel/bed/${statusConfirmationBed.id}`, {
				method: "POST",
				headers: {
					"Authorization": `Bearer ${JSON.parse(token)}`,
					"Content-Type": "application/json",
				}
			});
			if (!response.ok) throw new Error(`Unable to deactivate bed (server error: ${response.status}).`);
			setData((currentData) => currentData.filter((item) => item.id !== statusConfirmationBed.id));
			setStatusConfirmationBed(null);
		}
		catch (error) {
			console.error("Error deactivating bed:", error);
			setStatusError(error.message || "Unable to deactivate bed. Please try again.");
		} finally {
			setIsChangingStatus(false);
		}
	}
	const handleUpdate = async () => {
		try {
			const token = sessionStorage.getItem('token');
			if (!token) return;
			await axios.put(
				`${import.meta.env.VITE_API_BASE_URL}/hotel/bed/${selectedBed.id}`, {
				headers: {
					Authorization: `Bearer ${JSON.parse(token)}`
				}
			},
				formData
			);

			const newData = filteredData.map((u) =>
				u.id === selectedBed.id ? { ...u, ...formData } : u
			);
			//   console.log("new data are the following:")
			//   console.log(newData);
			setData(newData);
			closeModal();
		} catch (err) {
			console.error("Update error:", err);
		}
	};
	const openEditModal = (row) => {
		setSelectedBed(row);
		console.log(row);
		setFormData(
			{
				size: row.size,
				bed_num: row.bed_num,
				currency: row.currency,
				price: row.price,
				status: row.status,
				matt_size: row.matt_size,
				magnitude: row.magnitude,
				bed_size_name: row.bed_size_name
			}
		);
		setShowModal(true);
		setConfirmDelete(false)
		setShowBedsTable(false)
	};
	//   const openEdit = ()=> {
	// 	setShowModal(true)
	// 	setShowBedsTable(false)
	//   }
	const handleClose = () => {
		setSelectedRow(null);
		setShowBedsTable(true);
	}

	// Render loading, error, or data depending on the state
	if (isLoading) {
		return <LoadingRing></LoadingRing>
	}

	// if (error) {
	//   return <div>Error: {error}</div>;
	// }
	return (
		<motion.div
			className='bg-gray-800 bg-opacity-50 backdrop-blur-md shadow-lg rounded-xl p-6 border border-gray-700 mb-8'
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: 0.2 }}
		>
			<div className='mb-6 flex flex-wrap items-center justify-between gap-4'>
				<div className='relative w-full sm:w-64'>
					<input
						type='text'
						placeholder='Search currency...'
						aria-label='Search beds by currency'
						className='w-full rounded-lg border border-gray-600 bg-gray-900/50 py-2.5 pl-10 pr-4 text-sm text-gray-100 placeholder-gray-400 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30'
						value={search}
						onChange={(e) => setSearch(e.target.value)}

					/>
					<Search className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400' size={18} aria-hidden='true' />
				</div>
				<select
					value={rowsPerPage}
					onChange={handleRowsChange}
					aria-label='Beds per page'
					className='rounded-lg border border-gray-600 bg-gray-900/50 px-3 py-2.5 text-sm text-gray-100 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30'
				>
					<option value={5}>5 / page</option>
					<option value={10}>10 / page</option>
					<option value={25}>25 / page</option>
					<option value={50}>50 / page</option>
				</select>
			</div>
			<h2 className='mb-4 text-lg font-semibold text-gray-100'>Active Beds in Hotel</h2>
			<div>
				{showBedsTable &&
					<div className='overflow-x-auto rounded-xl border border-gray-700/80 bg-gray-900/30'>
						<table className='min-w-full text-left text-sm'>
							<thead className='border-b border-gray-700/80 bg-gray-900/60'>
								<tr>
									<th scope='col' className='whitespace-nowrap px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-400'>
										Bed ID
									</th>
									<th scope='col' className='whitespace-nowrap px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-400'>
										Room Number
									</th>
									<th scope='col' className='whitespace-nowrap px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-400'>
										Room Category
									</th>
									<th scope='col' className='whitespace-nowrap px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-400'>
										Price
									</th>
									<th scope='col' className='whitespace-nowrap px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-400'>
										Bed Status
									</th>
									<th scope='col' className='whitespace-nowrap px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-400'>
										Bed Size Name
									</th>
									<th scope='col' className='whitespace-nowrap px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-400'>
										Number of Person
									</th>
									<th scope='col' className='whitespace-nowrap px-6 py-4 text-xs font-semibold uppercase tracking-wider text-gray-400'>
										Actions
									</th>
								</tr>
							</thead>

							<tbody className='divide-y divide-gray-700/70'>
								{paginatedData.length > 0 ? (
									paginatedData.map((bed) => (
										<motion.tr
											key={bed.id}
											className='transition-colors hover:bg-gray-700/30'
											initial={{ opacity: 0 }}
											animate={{ opacity: 1 }}
											transition={{ duration: 0.3 }}
										>
											<td className='whitespace-nowrap px-6 py-4 font-medium text-gray-400'>
												{bed.id}
											</td>

											<td className='whitespace-nowrap px-6 py-4 font-semibold text-gray-100'>{rooms[bed.room_id]?.room_num ?? "-"}</td>
											<td className='whitespace-nowrap px-6 py-4'><span className='inline-flex rounded-full border border-indigo-400/20 bg-indigo-400/10 px-2.5 py-1 text-xs font-medium text-indigo-300'>{rooms[bed.room_id]?.room_category ?? "-"}</span></td>
											<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{getCurrencySymbol(bed.currency || '')} {bed.price}</td>
											<td className='whitespace-nowrap px-6 py-4'>
												<span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${bed.bed_active ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300' : 'border-gray-500/30 bg-gray-500/10 text-gray-300'}`}>
													{bed.bed_active ? "Active" : "deactive"}
												</span>
											</td>
											<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{bed.bed_size_name}</td>
											<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{bed.magnitude}</td>
											<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>

												<div className='flex items-center gap-2'>
													<button type='button' className={`${actionButtonClass} border-gray-600 bg-gray-700/50 text-gray-200 hover:bg-gray-700 focus-visible:ring-gray-400`} onClick={() => { setStatusError(""); setStatusConfirmationBed(bed); }}>
														<X size={15} aria-hidden='true' />
														Deactivate
													</button>
													<button type='button' className={`${actionButtonClass} border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 focus-visible:ring-amber-400`} title='Lock bed' onClick={() => openLockModal(bed)}>
														<Lock size={15} aria-hidden='true' />
														Lock
													</button>
													<button type='button' className={`${actionButtonClass} border-indigo-500/30 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20 focus-visible:ring-indigo-400`} onClick={() => openEditModal(bed)}>
														<Pencil size={15} aria-hidden='true' />
														Edit
													</button>
													<button type='button' className={`${actionButtonClass} border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20 focus-visible:ring-red-400`} onClick={() => handleDelete(bed.id)}>
														<Trash2 size={15} aria-hidden='true' />
														Delete
													</button>
												</div>
											</td>
										</motion.tr>
									))
								) : (
									<tr>
										<td colSpan={9} className='px-6 py-12 text-center text-sm text-gray-400'>No beds found.</td>
									</tr>
								)}
							</tbody>
						</table>
					</div>
				}

			</div>
			{showBedsTable && totalPages > 0 && (
				<div className="mt-4 flex flex-wrap items-center justify-between gap-3">
					<button
						onClick={handlePrevious}
						disabled={currentPage === 1}
						className="rounded-lg border border-gray-600 bg-gray-700/50 px-3 py-2 text-sm text-gray-200 transition-colors hover:bg-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
					>
						Previous
					</button>

					<div className="flex flex-wrap gap-1">
						{[...Array(totalPages).keys()].map((number) => (
							<button
								key={number}
								onClick={() => handlePageChange(number + 1)}
								aria-current={currentPage === number + 1 ? 'page' : undefined}
								className={`rounded-lg border px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${currentPage === number + 1 ? 'border-indigo-500/50 bg-indigo-500/20 text-indigo-200' : 'border-gray-600 bg-gray-700/50 text-gray-200 hover:bg-gray-700'
									}`}
							>
								{number + 1}
							</button>
						))}
					</div>

					<button
						onClick={handleNext}
						disabled={currentPage === totalPages}
						className="rounded-lg border border-gray-600 bg-gray-700/50 px-3 py-2 text-sm text-gray-200 transition-colors hover:bg-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
					>
						Next
					</button>
				</div>
			)}
			{showModal && (
				<div className="bg-gray-800 bg-opacity-50 bg-opacity-50 flex items-center justify-center z-50">
					<div className="bg-gray-800 bg-opacity-50 bg-opacity-50 rounded-xl p-6 w-full max-w-md shadow-lg">
						<h3 className="text-lg font-bold mb-4">Edit Room</h3>
						<div className="space-y-4">
							<div>
								<label className="block mb-1 text-sm font-medium">Bed Size</label>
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
								<label className="block mb-1 text-sm font-medium">Bed Number</label>
								<input
									type="text"
									name="bed_num"
									value={formData.bed_num}
									onChange={(e) =>
										setFormData({ ...formData, bed_num: e.target.value })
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
								<label className="block mb-1 text-sm font-medium">Status</label>
								<input
									type="text"
									name="status"
									value={formData.status}
									onChange={(e) =>
										setFormData({ ...formData, status: e.target.value })
									}
									className="border p-2 w-full rounded"
								/>
							</div>
							<div>
								<label className="block mb-1 text-sm font-medium">Mattress Size</label>
								<input
									type="text"
									name="matt_size"
									value={formData.matt_size}
									onChange={(e) =>
										setFormData({ ...formData, matt_size: e.target.value })
									}
									className="border p-2 w-full rounded"
								/>
							</div>
							<div>
								<label className="block mb-1 text-sm font-medium">Magnitude</label>
								<input
									type="text"
									name="magnitude"
									value={formData.magnitude}
									onChange={(e) =>
										setFormData({ ...formData, magnitude: e.target.value })
									}
									className="border p-2 w-full rounded"
								/>
							</div>
							<div>
								<label className="block mb-1 text-sm font-medium">Bed Size Name</label>
								<input
									type="text"
									name="bed_size_name"
									value={formData.bed_size_name}
									onChange={(e) =>
										setFormData({ ...formData, bed_size_name: e.target.value })
									}
									className="border p-2 w-full rounded"
								/>
							</div>
						</div>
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
			{lockBed && (
				<div
					className='fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4'
					onClick={closeLockModal}
				>
					<motion.div
						className='w-full max-w-2xl rounded-xl border border-gray-700 bg-gray-800 p-8 shadow-2xl'
						initial={{ opacity: 0, scale: 0.95 }}
						animate={{ opacity: 1, scale: 1 }}
						onClick={(e) => e.stopPropagation()}
					>
						<div className='mb-4 flex items-center justify-between'>
							<h3 className='flex items-center gap-2 text-xl font-semibold text-gray-100'>
								<Lock size={18} className='text-yellow-400' />
								Lock a Bed In-{rooms[lockBed.room_id]?.room_category ?? "-"}
							</h3>
							<button className='text-gray-400 hover:text-gray-200' onClick={closeLockModal}>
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
								onClick={handleLockBed}
								disabled={isLocking}
								className='rounded-lg bg-yellow-500 px-4 py-2 font-medium text-black hover:bg-yellow-400 disabled:opacity-50'
							>
								{isLocking ? "Locking..." : "Lock Bed"}
							</button>
						</div>
					</motion.div>
				</div>
			)}
			{statusConfirmationBed && createPortal(
				<div className='fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-[50px]' onClick={(event) => { if (event.target === event.currentTarget && !isChangingStatus) setStatusConfirmationBed(null); }}>
					<div className='w-full max-w-md rounded-xl border border-red-700 bg-gray-800 p-6 shadow-2xl' role='alertdialog' aria-modal='true' aria-labelledby='deactivate-bed-title' aria-describedby='deactivate-bed-description'>
						<h3 id='deactivate-bed-title' className='text-lg font-semibold text-gray-100'>Deactivate bed?</h3>
						{statusError && <p className='mt-3 rounded bg-red-900/40 p-3 text-sm text-red-200' role='alert'>{statusError}</p>}
						<p id='deactivate-bed-description' className='mt-2 text-sm text-gray-300'>
							Are you sure you want to deactivate bed {statusConfirmationBed.bed_num ?? statusConfirmationBed.id}?
						</p>
						<div className='mt-4 flex gap-3'>
							<button type='button' onClick={handleChangeStatus} disabled={isChangingStatus} className='rounded bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-500 disabled:opacity-50'>
								{isChangingStatus ? 'Deactivating...' : 'Confirm deactivate'}
							</button>
							<button type='button' onClick={() => setStatusConfirmationBed(null)} disabled={isChangingStatus} className='rounded bg-gray-600 px-4 py-2 font-medium text-white hover:bg-gray-500 disabled:opacity-50'>Cancel</button>
						</div>
					</div>
				</div>,
				document.body
			)}
		</motion.div>
	);
}

export default BedsTable