import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { IoAddCircle } from "react-icons/io5"
import { Search } from "lucide-react";
import LoadingRing from '../common/LoadingRing';
import { handleRole } from "../../context/AuthUtil";
import Registration from "../Authentication/Registration";
import API_CONFIG from "../../config/api";

const UsersTable = () => {
	const [searchTerm, setSearchTerm] = useState("");
	const [users, setUsers] = useState([]);
	const [isLoading, setIsLoading] = useState(true);
	const [role, setRole] = useState('');
	const [isAddingUser, setIsAddingUser] = useState(false);
	const [editingUser, setEditingUser] = useState(null);
	const [editForm, setEditForm] = useState({});
	const [confirmDeleteUser, setConfirmDeleteUser] = useState(null);
	const [isSaving, setIsSaving] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);
	const [actionError, setActionError] = useState("");
	const filteredUsers = users.filter((user) =>
		`${user.name ?? `${user.first_name ?? ""} ${user.last_name ?? ""}`}`.toLowerCase().includes(searchTerm) ||
		(user.email ?? "").toLowerCase().includes(searchTerm)
	);
	const handleSearch = (e) => {
		setSearchTerm(e.target.value.toLowerCase());
	};
	useEffect(() => {
		fetchData();
		const user = handleRole();
		setRole(user?.role ?? '');
	}, []);
	const fetchData = async () => {
		const url = `${API_CONFIG.baseURL}/hotel/user`
		try {
			const token = sessionStorage.getItem('token');
			if(!token) {
				setIsLoading(false);
				return;
			}
			const response = await fetch(url, {
				method: "GET",
				headers: {
					"Authorization": `Bearer ${JSON.parse(token)}`,
					"Content-Type": "application/json",  // if you're sending JSON
				}
			});
			if (!response.ok) throw new Error(`Unable to load users (server error: ${response.status}).`);
			const result = await response.json();
			setUsers(result);
		} catch (error) {
			console.error("Error fetching data:", error);
			setActionError(error.message || "Unable to load users.");
		} finally {
			setIsLoading(false)
		}
	};

	const openEditForm = (user) => {
		const nameParts = (user.name ?? "").split(" ");
		setEditingUser(user);
		setEditForm({
			first_name: user.first_name ?? nameParts[0] ?? "",
			last_name: user.last_name ?? nameParts.slice(1).join(" "),
			email: user.email ?? "",
			role: user.role ?? "",
			status: user.status ?? "ACTIVE",
		});
		setActionError("");
	};

	const handleEditSubmit = async (event) => {
		event.preventDefault();
		if (!editingUser) return;

		setIsSaving(true);
		setActionError("");
		try {
			const token = sessionStorage.getItem("token");
			if (!token) throw new Error("Your session has ended. Please sign in again.");

			const response = await fetch(`${API_CONFIG.baseURL}/hotel/user/${editingUser.id}`, {
				method: "PUT",
				headers: {
					Authorization: `Bearer ${JSON.parse(token)}`,
					"Content-Type": "application/json",
				},
				body: JSON.stringify(editForm),
			});
			if (!response.ok) throw new Error(`Unable to update user (server error: ${response.status}).`);

			setUsers((currentUsers) =>
				currentUsers.map((user) => user.id === editingUser.id ? { ...user, ...editForm } : user)
			);
			setEditingUser(null);
		} catch (error) {
			console.error("Error updating user:", error);
			setActionError(error.message || "Unable to update user. Please try again.");
		} finally {
			setIsSaving(false);
		}
	};

	const handleDeleteUser = async () => {
		if (!confirmDeleteUser) return;

		setIsDeleting(true);
		setActionError("");
		try {
			const token = sessionStorage.getItem("token");
			if (!token) throw new Error("Your session has ended. Please sign in again.");

			const response = await fetch(`${API_CONFIG.baseURL}/hotel/user/${confirmDeleteUser.id}`, {
				method: "DELETE",
				headers: {
					Authorization: `Bearer ${JSON.parse(token)}`,
					"Content-Type": "application/json",
				},
			});
			if (!response.ok) throw new Error(`Unable to delete user (server error: ${response.status}).`);

			setUsers((currentUsers) => currentUsers.filter((user) => user.id !== confirmDeleteUser.id));
			setConfirmDeleteUser(null);
		} catch (error) {
			console.error("Error deleting user:", error);
			setActionError(error.message || "Unable to delete user. Please try again.");
		} finally {
			setIsDeleting(false);
		}
	};

// Render loading, error, or data depending on the state
	if (isLoading) {
		return <LoadingRing/>
	}
	return (
		<>
		{['ADMIN', 'SUPER_ADMIN', 'MANAGER'].includes(role) && (
			<div className='mb-6 flex flex-wrap gap-2' role='group' aria-label='User actions'>
				<button
					type='button'
					onClick={() => setIsAddingUser(true)}
					className='inline-flex items-center gap-2 rounded-lg border border-gray-700 bg-gray-800/70 px-4 py-2.5 text-sm font-medium text-gray-300 transition-colors hover:border-gray-600 hover:bg-gray-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900'
				>
					<IoAddCircle size={16} aria-hidden='true' />
					Add new User
				</button>
			</div>
		)}
		<motion.div
			className='bg-gray-800 bg-opacity-50 backdrop-blur-md shadow-lg rounded-xl p-6 border border-gray-700'
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: 0.1 }}
		>
			<div className='mb-6 flex items-center justify-between'>
				<h2 className='text-xl font-semibold text-gray-100'>Users</h2>
				<div className='relative'>
					<input
						type='text'
						placeholder='Search users...'
						className='bg-gray-700 text-white placeholder-gray-400 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500'
						value={searchTerm}
						onChange={handleSearch}
					/>
					<Search className='absolute left-3 top-2.5 text-gray-400' size={18} />
				</div>
			</div>

			{isAddingUser && (
				<Registration
					onClose={() => setIsAddingUser(false)}
					onRegistered={() => {
						setIsAddingUser(false);
						fetchData();
					}}
				/>
			)}
			{actionError && !editingUser && !confirmDeleteUser && <p className='mb-4 rounded bg-red-900/40 p-3 text-sm text-red-200' role='alert'>{actionError}</p>}

			{editingUser && createPortal(
				<div className='fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-[50px]' onClick={(event) => { if (event.target === event.currentTarget && !isSaving) setEditingUser(null); }}>
					<div className='max-h-[calc(100vh-66px)] w-full max-w-2xl overflow-y-auto rounded-xl border border-gray-600 bg-gray-800 p-6 shadow-2xl' role='dialog' aria-modal='true' aria-labelledby='edit-user-title'>
						<h3 id='edit-user-title' className='mb-4 text-lg font-semibold text-gray-100'>Edit user</h3>
						{actionError && <p className='mb-4 rounded bg-red-900/40 p-3 text-sm text-red-200' role='alert'>{actionError}</p>}
						<form onSubmit={handleEditSubmit} className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
							<label className='text-sm text-gray-300'>
								First name
								<input required value={editForm.first_name} onChange={(event) => setEditForm({ ...editForm, first_name: event.target.value })} className='mt-1 w-full rounded border border-gray-600 bg-gray-700 p-2 text-white' />
							</label>
							<label className='text-sm text-gray-300'>
								Last name
								<input required value={editForm.last_name} onChange={(event) => setEditForm({ ...editForm, last_name: event.target.value })} className='mt-1 w-full rounded border border-gray-600 bg-gray-700 p-2 text-white' />
							</label>
							<label className='text-sm text-gray-300'>
								Email
								<input name='email' autoComplete='email' required type='email' value={editForm.email} readOnly aria-readonly='true' className='mt-1 w-full cursor-not-allowed rounded border border-gray-600 bg-gray-800 p-2 text-gray-400' />
							</label>
							<label className='text-sm text-gray-300'>
								Role
								<select required value={editForm.role} onChange={(event) => setEditForm({ ...editForm, role: event.target.value })} className='mt-1 w-full rounded border border-gray-600 bg-gray-700 p-2 text-white'>
									<option value='ADMIN'>Admin</option>
									<option value='SUPER_ADMIN'>Super admin</option>
									<option value='MANAGER'>Manager</option>
									<option value='RECEPTION'>Receptionist</option>
									<option value='CUSTOMER'>Customer</option>
								</select>
							</label>
							<label className='text-sm text-gray-300'>
								Status
								<select required value={editForm.status} onChange={(event) => setEditForm({ ...editForm, status: event.target.value })} className='mt-1 w-full rounded border border-gray-600 bg-gray-700 p-2 text-white'>
									<option value='ACTIVE'>Active</option>
									<option value='INACTIVE'>Inactive</option>
								</select>
							</label>
							<div className='flex items-end gap-3'>
								<button type='submit' disabled={isSaving} className='rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-500 disabled:opacity-50'>
									{isSaving ? 'Saving...' : 'Save changes'}
								</button>
								<button type='button' onClick={() => setEditingUser(null)} disabled={isSaving} className='rounded bg-gray-600 px-4 py-2 font-medium text-white hover:bg-gray-500 disabled:opacity-50'>Cancel</button>
							</div>
						</form>
					</div>
				</div>,
				document.body
			)}

			{confirmDeleteUser && createPortal(
				<div className='fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-[50px]' onClick={(event) => { if (event.target === event.currentTarget && !isDeleting) setConfirmDeleteUser(null); }}>
					<div className='w-full max-w-md rounded-xl border border-red-700 bg-gray-800 p-6 shadow-2xl' role='alertdialog' aria-modal='true' aria-labelledby='delete-user-title' aria-describedby='delete-user-description'>
						<h3 id='delete-user-title' className='text-lg font-semibold text-gray-100'>Delete user?</h3>
						{actionError && <p className='mt-3 rounded bg-red-900/40 p-3 text-sm text-red-200' role='alert'>{actionError}</p>}
						<p id='delete-user-description' className='mt-2 text-sm text-gray-300'>
							Are you sure you want to delete {confirmDeleteUser.name ?? `${confirmDeleteUser.first_name ?? ''} ${confirmDeleteUser.last_name ?? ''}`.trim()}? This action cannot be undone.
						</p>
						<div className='mt-4 flex gap-3'>
							<button type='button' onClick={handleDeleteUser} disabled={isDeleting} className='rounded bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-500 disabled:opacity-50'>
								{isDeleting ? 'Deleting...' : 'Confirm delete'}
							</button>
							<button type='button' onClick={() => setConfirmDeleteUser(null)} disabled={isDeleting} className='rounded bg-gray-600 px-4 py-2 font-medium text-white hover:bg-gray-500 disabled:opacity-50'>Cancel</button>
						</div>
					</div>
				</div>,
				document.body
			)}

			<div className='overflow-x-auto'>
				<table className='min-w-full divide-y divide-gray-700'>
					<thead>
						<tr>
							<th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								Name
							</th>
							<th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								Email
							</th>
							<th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								Role
							</th>
							<th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								Status
							</th>
							<th className='px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider'>
								Actions
							</th>
						</tr>
					</thead>

					<tbody className='divide-y divide-gray-700 mb-8'>
						{filteredUsers.map((user) => (
							<motion.tr
								key={user.id}
								initial={{ opacity: 0 }}
								animate={{ opacity: 1 }}
								transition={{ duration: 0.3 }}
							>
								<td className='px-6 py-4 whitespace-nowrap'>
									<div className='flex items-center'>
										<div className='flex-shrink-0 h-10 w-10'>
											<div className='h-10 w-10 rounded-full bg-gradient-to-r from-purple-400 to-blue-500 flex items-center justify-center text-white font-semibold'>
												{(user.first_name ?? user.name ?? '?').charAt(0)}
											</div>
										</div>
										<div className='ml-4'>
											<div className='text-sm font-medium text-gray-100'>{user.name ?? `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim()}</div>
										</div>
									</div>
								</td>

								<td className='px-6 py-4 whitespace-nowrap'>
									<div className='text-sm text-gray-300'>{user.email}</div>
								</td>
								<td className='px-6 py-4 whitespace-nowrap'>
									<span className='px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-800 text-blue-100'>
										{user.role}
									</span>
								</td>

								<td className='px-6 py-4 whitespace-nowrap'>
									<span
										className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
											user.status === "ACTIVE"
												? "bg-green-800 text-green-100"
												: "bg-red-800 text-red-100"
										}`}
									>
										{user.status}
									</span>
								</td>

								<td className='px-6 py-4 whitespace-nowrap text-sm text-gray-300'>
									{user.role !== "CUSTOMER" && (
										<>
											<button type='button' className='text-indigo-400 hover:text-indigo-300 mr-2' onClick={() => openEditForm(user)}>Edit</button>
											<button type='button' className='text-red-400 hover:text-red-300' onClick={() => { setConfirmDeleteUser(user); setActionError(""); }}>Delete</button>
										</>
									)}
								</td>
							</motion.tr>
						))}
					</tbody>
				</table>
			</div>
		</motion.div>
		</>
	);
};
export default UsersTable;