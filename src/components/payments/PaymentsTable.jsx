import { motion } from "framer-motion";
import { Edit, Search, Trash2, Check, X } from "lucide-react";
import { IoAddCircle, IoBed } from "react-icons/io5"
import { useNavigate } from "react-router-dom";
import axios from 'axios';
import React, { useEffect, useState, useContext } from 'react'
import { AuthContext } from '../../context/AuthContext';
import {isTokenExpired} from '../../context/AuthUtil'
import Buttons from '../common/Buttons';
import LoadingRing from '../common/LoadingRing';
import { getPaymentStatusLabel, getStatusBadgeClass, getCurrencySymbol, getPaymentIcon } from "../Utils/helpers";

const PaymentsTable = ({updateMessage}) => {
    const [isLoading, setIsLoading] = useState(true);
	const [data, setData] = useState([]); // Store API data
	const [search, setSearch] = useState(""); // Search input state
	const [payment_method, setPaymentMethod] = useState(""); // Search input state
	const [amount, setAmount] = useState(""); // Search input state
	const [other, setOther] = useState(""); // Search input state
	const [filteredData, setFilteredData] = useState([]); // Store filtered data
	const [currentPage, setCurrentPage] = useState(1);
	const [rowsPerPage, setRowsPerPage] = useState(10);
	const [selectedRow, setSelectedRow] = useState(null);
    const[selectedPayment, setSelectedPayment] = useState(null);
    const[showPaymentsTable, setShowPaymentsTable]= useState(true);
	const[showModal, setShowModal] = useState(false);
	const { logout } = useContext(AuthContext);
	const [formData, setFormData] = useState({
		amount: "",
		exchange_rate: "",
		net_mount: "",
		payment_fee: "",
		booking_id: "",
		id: "",
		payment_method: "",
		payment_status: "",
		tax: ""
	  });
	useEffect(() => {
	  // Fetch data from API
	  fetchData();
	}, []);
	const fetchData = async () => {
		const url = `${import.meta.env.VITE_API_BASE_URL}/hotel/payment`
		try {
			const token = sessionStorage.getItem('token');
			if(!token) return;
			if(isTokenExpired(token)){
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
			console.log("Payments status is" + result)
			setIsLoading(false)
		} catch (error) {
			console.error("Error fetching data:", error);
			setIsLoading(false)
		}
	};
	useEffect(() => {
	  // Filter data based on search input
	  const filtered = data.filter((item) =>
		String(item.booking_id ?? "").toLowerCase().includes(search.toLowerCase())
	  );
	  setFilteredData(filtered);
	  setCurrentPage(1);
	}, [search, data]);
	const totalPages = Math.ceil(filteredData.length / rowsPerPage);
	const paginatedData = filteredData.slice(
		(currentPage - 1) * rowsPerPage,
		currentPage * rowsPerPage,
	);
	const handleRowsPerPageChange = (event) => {
		setRowsPerPage(Number(event.target.value));
		setCurrentPage(1);
	};
	const closeModal = () => {
		setSelectedPayment(null);
		setFormData(
		  {
			amount: "",
			exchange_rate: "",
			net_mount: "",
			payment_fee: "",
			booking_id: "",
			id: "",
			payment_method: "",
			payment_status: "",
			tax: ""
		  }
		);
		setShowModal(false);
		setShowPaymentsTable(true);
	  };
	   // Delete Function
  const handleDelete = async (bedId) => {
    // const confirmDelete = window.confirm("Are you sure you want to delete?");
    if (!bedId) return;
    try {
		const token = sessionStorage.getItem('token')
		if(!token) return;
		await fetch(`${import.meta.env.VITE_API_BASE_URL}/hotel/bed/${bedId}`, {
			method: "DELETE",
			headers: {
				"Authorization": `Bearer ${JSON.parse(token)}`,
				"Content-Type": "application/json",  // if you're sending JSON
			}
		});

      // Update State After Deletion
    setData(data.filter((item)=> item.id !== bedId))
    } catch (error) {
      console.error("Error deleting item:", error);
    }
  };
  const handleChangeStatus = async(bedId) => {
	try{
		const token = sessionStorage.getItem('token')
		if(!token) return;
		await fetch(
			`${import.meta.env.VITE_API_BASE_URL}/hotel/bed/${bedId}`,{
				method:"POST",
				headers: {
					"Authorization": `Bearer ${JSON.parse(token)}`,
					"Content-Type": "application/json",  // if you're sending JSON
				}
			});
			   // Update State After Deletion
		setData(data.filter((item)=> item.id !== bedId))

	}
	catch(error) {
		console.error("Error in activating bed status:", error);
	}
  }
	const handleUpdate = async () => {
		console.log(amount)
		console.log(import.meta.env.VITE_API_TAX)
		console.log(amount * Number(import.meta.env.VITE_API_TAX)/100)
		try {
			const user = sessionStorage.getItem('user');
			const token = sessionStorage.getItem('token');
			if(!token) return;
			if(payment_method){
				await axios.put(
					`${import.meta.env.VITE_API_BASE_URL}/hotel/payment/${selectedPayment.id}`,
					{
						"payment_method": payment_method === "OTHER" ? other : payment_method,
						// "payment_status": "SUC",
						"payment_status": "PYD",
						"amount": amount,
						"tax": amount * Number(import.meta.env.VITE_API_TAX)/100,
						"updated_by": JSON.parse(user).first_name + ' ' + JSON.parse(user).last_name,
						"received_by": JSON.parse(user).first_name + ' ' + JSON.parse(user).last_name
					},{
						headers: {
							"Content-Type": "application/json",
							"Authorization": `Bearer ${JSON.parse(token)}`
						}
					}
				);
			}else{
				console.log('Add payment method')
			}
			fetchData();
			closeModal();
		} catch (err) {
		console.error("Update error:", err);
		}
	};
	const openEditModal = (row) => {
		setSelectedPayment(row);
		console.log(row);
		setAmount(row.amount)
		setFormData(
		  {
			amount: row.amount,
			exchange_rate: row.exchange_rate,
			net_mount: row.net_mount,
			payment_fee: row.payment_fee,
			booking_id: row.booking_id,
			id: row.id,
			payment_method: row.payment_method,
			payment_status: row.payment_status,
			tax: row.tax
		  }
		);
		setShowModal(true);
		setShowPaymentsTable(false)
	  };
	//   const openEdit = ()=> {
	// 	setShowModal(true)
	// 	setShowPaymentsTable(false)
	//   }
	  const handleClose= () => {
		setSelectedRow(null);
		setShowPaymentsTable(true);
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
			transition={{ delay: 0.2 }}>
			<div className='mb-6 flex flex-wrap items-center justify-between gap-4'>
				<div className='relative'>
					<input
						type='text'
						placeholder='Search Booking ID...'
						className='bg-gray-700 text-white placeholder-gray-400 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500'
						value={search}
						onChange={(e) => setSearch(e.target.value)}
					/>
					<Search className='absolute left-3 top-2.5 text-gray-400' size={18} />
				</div>
				<select
					value={rowsPerPage}
					onChange={handleRowsPerPageChange}
					aria-label='Payments per page'
					className='rounded-lg border border-gray-600 bg-gray-900/50 px-3 py-2.5 text-sm text-gray-100 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/30'
				>
					<option value={5}>5 / page</option>
					<option value={10}>10 / page</option>
					<option value={25}>25 / page</option>
					<option value={50}>50 / page</option>
				</select>
			</div>
            <h2 className='text-xl font-semibold text-gray-100 text-center'>Active Payments in Hotel</h2>
			<div className='overflow-x-auto'>
				{showPaymentsTable &&
				<table className='min-w-full divide-y divide-gray-700'>
					<thead>
						<tr>
                        	<th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>Payment Id</th>
                        	<th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>Booking Id</th>        
							<th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								Exchange rate
							</th>
							<th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								Net Amount
							</th>
							{/* <th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								Bed number
							</th> */}
							<th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								Payment fee
							</th>
							<th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								Amount
							</th>
							<th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								tax
							</th>
							<th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								Total Amount
							</th>
							<th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								payment method
							</th>
                            <th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								Number of Person
							</th>
							{/* <th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								Mattles Size
							</th> */}
                            <th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								Actions
							</th>
						</tr>
					</thead>
					<tbody className='divide-y divide-gray-700'> {paginatedData.length > 0 ? (paginatedData.map((payment) => (
						<motion.tr
							key={payment.id}
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							transition={{ duration: 0.3 }}>
							<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>
								{payment.id}
							</td>
							<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>
								{payment.booking_id}
							</td>
							<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{(Math.round(payment.exchange_rate * 100) / 100) || ''}</td>
							<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{payment.net_mount  > 0 ? (getCurrencySymbol(payment.net_mount_currency) || '') + " " + payment.net_mount : "-"}</td>
							<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{payment.payment_fee > 0 ? getCurrencySymbol(payment.currency) + " " + payment.payment_fee : "-"}</td>
							<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{getCurrencySymbol(payment.currency)} {payment.amount}</td>
							<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{getCurrencySymbol(payment.currency)} {payment.tax}</td>
							<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{getCurrencySymbol(payment.currency)} {payment.tax + payment.amount}</td>
							<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>{getPaymentIcon(payment.payment_method)}</td>
							<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>
								<span
									className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(payment.payment_status)}`}>
									{getPaymentStatusLabel(payment.payment_status)}
								</span>
							</td>
							<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>
							<button className='text-red-400 hover:text-red-300' onClick={() => handleChangeStatus(payment.id)}>
									<X size={18} />
								</button>
								{(payment.payment_status !== 'SUC' && payment.payment_status !== 'PYD') &&
								<><button className='text-indigo-400 hover:text-indigo-300 mr-2' onClick={()=> openEditModal(payment)}>
									<Edit size={18} />
								</button>
								<button className='text-red-400 hover:text-red-300' onClick={() => handleDelete(payment.id)}>
									<Trash2 size={18} />
								</button></>}
							</td>
						</motion.tr>
					))
					) : (
						<tr>
						<td colSpan={11} className="text-center p-4">No data found</td>
						</tr>
					)}
        			</tbody>
				</table>
}

			</div>
			{showPaymentsTable && filteredData.length > 0 && (
				<div className='mt-4 flex flex-wrap items-center justify-between gap-3'>
					<p className='text-sm text-gray-400'>
						Showing {(currentPage - 1) * rowsPerPage + 1}
						–{Math.min(currentPage * rowsPerPage, filteredData.length)} of {filteredData.length}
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
			{showModal && (
				<div className="bg-gray-800 bg-opacity-50 bg-opacity-50 flex items-center justify-center z-50">
					<div className="bg-gray-800 bg-opacity-50 bg-opacity-50 rounded-xl p-6 w-full max-w-md shadow-lg">
						<h3 className="text-lg font-bold mb-4">Edit Payment</h3>
						<div className="space-y-4">
						<div>
							<label className="block mb-1 text-sm font-medium">Bookining ID</label>
							<input
								type="text"
								name="size"
								value={formData.booking_id}
								className="border p-2 w-full rounded"
								/>
						</div>
						<div>
							<label className="block mb-1 text-sm font-medium">Amount</label>
							<input
								type="text"
								name="bed_num"
								value={amount}
								onChange={(e) =>
									setAmount(e.target.value)
								}
								className="border p-2 w-full rounded"
								/>
						</div>
						
						<div>
							<label className="block mb-1 text-sm font-medium">Tax</label>
							<input
								type="text"
								name="currency"
								value={formData.tax}
								onChange={(e) =>
									setFormData({ ...formData, currency: e.target.value })
								}
								className="border p-2 w-full rounded"
								/>
						</div>
						
						<div>
							<label className="block mb-1 text-sm font-medium">Status</label>
							<input
								type="text"
								name="status"
								//   readOnly={true}
								value={formData.payment_status}
								onChange={(e) =>
									setFormData({ ...formData, status: e.target.value })
								}
								className="border p-2 w-full rounded"
								/>
						</div>
						<div>
							<label className="block mb-1 text-sm font-medium">Payment channel</label>
							<select
								type="text"
								name="matt_size"
								value={payment_method}
								onChange={(e) =>
									setPaymentMethod(e.target.value)
								}
								className="border p-2 w-full rounded">
								<option selected>Open this select menu</option>
								<option value="CASH">CASH</option>
								<option value="POS">POS</option>
								<option value="OTHER">Other channels</option>
							</select>
						</div>
						{payment_method === 'OTHER' &&
						<div>
							<label className="block mb-1 text-sm font-medium">Other channel</label>
							<input
								type="text"
								name="other"
								//   readOnly={true}
								value={other}
								onChange={(e) =>
									setOther(e.target.value)
								}
								className="border p-2 w-full rounded"
								/>
						</div>
						}
						
						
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
		</motion.div>
	);
}

export default PaymentsTable