import React, { useEffect, useState, useContext } from 'react'
import { motion } from "framer-motion";
import { Unlock } from "lucide-react";
import { AuthContext } from '../../context/AuthContext';
import { isTokenExpired } from '../../context/AuthUtil'
import LoadingRing from '../common/LoadingRing';

const AllLockedBeds = () => {
	const [isLoading, setIsLoading] = useState(true);
	const [lockedBeds, setLockedBeds] = useState([]);
	const [error, setError] = useState("");
	const [unlockTarget, setUnlockTarget] = useState(null);
	const [isUnlocking, setIsUnlocking] = useState(false);
	const [beds, setBeds] = useState({});
	const [rooms, setRooms] = useState({});
	const { logout } = useContext(AuthContext);

	const getToken = () => {
		const token = sessionStorage.getItem('token');
		if (!token) return null;
		if (isTokenExpired(token)) {
			logout();
			return null;
		}
		return JSON.parse(token);
	};

	const fetchLockedBeds = async () => {
		try {
			const token = getToken();
			if (!token) return;
			const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/locked`, {
				method: "GET",
				headers: {
					"Authorization": `Bearer ${token}`,
					"Content-Type": "application/json",
				},
			});
			if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
			const result = await response.json();
            // display only locked beds where since and until are not in the past
			const today = new Date();
			today.setHours(0, 0, 0, 0);

			const activeLockedBeds = Array.isArray(result)
				? result.filter((bed) => {
						if (!bed.until) return false;
						const untilDate = new Date(bed.until);
						if (Number.isNaN(untilDate.getTime())) return false;
						untilDate.setHours(0, 0, 0, 0);
						return untilDate >= today;
					})
				: [];

			setLockedBeds(activeLockedBeds);
			setError("");
		} catch (err) {
			console.error("Error fetching locked beds:", err);
			setError("Failed to load locked beds.");
		} finally {
			setIsLoading(false);
		}
	};

	const fetchById = async (path, setter) => {
		try {
			const token = getToken();
			if (!token) return;
			const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}${path}`, {
				headers: {
					"Authorization": `Bearer ${token}`,
					"Content-Type": "application/json",
				},
			});
			const list = await response.json();
			setter(Object.fromEntries(list.map((x) => [x.id, x])));
		} catch (err) {
			console.error(`Error fetching ${path}:`, err);
		}
	};

	useEffect(() => {
		fetchLockedBeds();
		fetchById('/hotel/bed', setBeds);
		fetchById('/hotel/room', setRooms);
	}, []);

	const roomOf = (item) => rooms[beds[item.bedId]?.room_id];

	const lockedId = (item) => item.id ?? item.id;

	const handleUnlock = async () => {
		if (!unlockTarget) return;
		try {
			const token = getToken();
			if (!token) return;
			setIsUnlocking(true);
			const response = await fetch(
				`${import.meta.env.VITE_API_BASE_URL}/api/unlock/${lockedId(unlockTarget)}`, {
					method: "POST",
					headers: {
						"Authorization": `Bearer ${token}`,
						"Content-Type": "application/json",
					},
				});
			if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
			setLockedBeds((prev) => prev.filter((b) => lockedId(b) !== lockedId(unlockTarget)));
			setUnlockTarget(null);
			setError("");
		} catch (err) {
			console.error("Error unlocking bed:", err);
			setError("Failed to unlock bed. Please try again.");
			setUnlockTarget(null);
		} finally {
			setIsUnlocking(false);
		}
	};

	if (isLoading) return <LoadingRing />;

	const th = 'px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider';
	const td = 'px-6 py-4 whitespace-nowrap text-sm text-gray-300';

	return (
		<motion.div
			className='bg-gray-800 bg-opacity-50 backdrop-blur-md shadow-lg rounded-xl p-6 border border-gray-700 mb-8'
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: 0.2 }}
		>
			<h2 className='text-xl font-semibold text-gray-100 text-center mb-4'>Locked Beds</h2>
			{error && <p className='text-sm text-red-400 text-center mb-4'>{error}</p>}
			<div className='overflow-x-auto'>
				<table className='min-w-full divide-y divide-gray-700'>
					<thead>
						<tr>
							<th className={th}>Id</th>
							<th className={th}>Bed ID</th>
							<th className={th}>Room Number</th>
							<th className={th}>Room Category</th>
							<th className={th}>Since</th>
							<th className={th}>Until</th>
							<th className={th}>Reason</th>
							<th className={th}>Actions</th>
						</tr>
					</thead>
					<tbody className='divide-y divide-gray-700'>
						{lockedBeds.length > 0 ? (
							lockedBeds.map((item) => (
								<tr key={`${lockedId(item)}-${item.id}`} className='bg-yellow-500/20'>
									<td className={td}>{lockedId(item)}</td>
									<td className={td}>{item.bedId ?? "-"}</td>
									<td className={td}>{roomOf(item)?.room_num ?? "-"}</td>
									<td className={td}>{roomOf(item)?.room_category ?? "-"}</td>
									<td className={td}>{item.since}</td>
									<td className={td}>{item.until}</td>
									<td className={td}>{item.reason}</td>
									<td className={td}>
										<button
											className='flex items-center gap-1 text-green-400 hover:text-green-300'
											onClick={() => setUnlockTarget(item)}
										>
											<Unlock size={18} /> Unlock
										</button>
									</td>
								</tr>
							))
						) : (
							<tr>
								<td colSpan="8" className="text-center p-4 text-gray-300">No locked beds</td>
							</tr>
						)}
					</tbody>
				</table>
			</div>

			{unlockTarget && (
				<div
					className='fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4'
					onClick={() => setUnlockTarget(null)}
				>
					<motion.div
						className='w-full max-w-sm rounded-xl border border-gray-700 bg-gray-800 p-6 shadow-2xl'
						initial={{ opacity: 0, scale: 0.95 }}
						animate={{ opacity: 1, scale: 1 }}
						onClick={(e) => e.stopPropagation()}
					>
						<h3 className='flex items-center gap-2 text-lg font-semibold text-gray-100 mb-2'>
							<Unlock size={18} className='text-green-400' /> Unlock bed
						</h3>
						<p className='text-sm text-gray-300'>
							Unlock bed {unlockTarget.bed_num ?? lockedId(unlockTarget)}? It will become available again.
						</p>
						<div className='mt-6 flex justify-end gap-2'>
							<button
								onClick={() => setUnlockTarget(null)}
								className='rounded-lg bg-gray-600 px-4 py-2 text-white hover:bg-gray-500'
							>
								Cancel
							</button>
							<button
								onClick={handleUnlock}
								disabled={isUnlocking}
								className='rounded-lg bg-green-500 px-4 py-2 font-medium text-white hover:bg-green-400 disabled:opacity-50'
							>
								{isUnlocking ? "Unlocking..." : "Unlock"}
							</button>
						</div>
					</motion.div>
				</div>
			)}
		</motion.div>
	);
}

export default AllLockedBeds
