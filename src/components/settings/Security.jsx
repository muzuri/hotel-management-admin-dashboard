import { Lock } from "lucide-react";
import SettingSection from "./SettingSection";
import ToggleSwitch from "./ToggleSwitch";
import { useState } from "react";

const Security = () => {
	const [twoFactor, setTwoFactor] = useState(false);
	const [isPasswordFormOpen, setIsPasswordFormOpen] = useState(false);
	const [passwords, setPasswords] = useState({
		old_password: "",
		new_password: "",
		confirm_password: "",
	});
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");

	const handlePasswordChange = async (event) => {
		event.preventDefault();
		setError("");
		setSuccess("");

		if (passwords.new_password !== passwords.confirm_password) {
			setError("New password and confirmation do not match.");
			return;
		}

		const rawToken = sessionStorage.getItem("token");
		if (!rawToken) {
			setError("You must be signed in to change your password.");
			return;
		}

		let token = rawToken;
		try {
			token = JSON.parse(rawToken);
		} catch {
			token = rawToken;
		}

		setIsSubmitting(true);
		try {
			const response = await fetch(
				`${import.meta.env.VITE_API_BASE_URL}/hotel/user/update/password`,
				{
					method: "PUT",
					headers: {
						Authorization: `Bearer ${token}`,
						"Content-Type": "application/json",
					},
					body: JSON.stringify(passwords),
				},
			);
			const responseText = await response.text();
			let result = {};
			if (responseText) {
				try {
					result = JSON.parse(responseText);
				} catch {
					result = { message: responseText };
				}
			}
			if (!response.ok) {
				throw new Error(result.message || result.error || "Could not change password.");
			}

			setSuccess(result.message || "Password changed successfully.");
			setPasswords({ old_password: "", new_password: "", confirm_password: "" });
		} catch (submitError) {
			setError(submitError.message || "Could not change password. Please try again.");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<SettingSection icon={Lock} title={"Security"}>
			<ToggleSwitch
				label={"Two-Factor Authentication"}
				isOn={twoFactor}
				onToggle={() => setTwoFactor(!twoFactor)}
			/>
			<div className='mt-5'>
				<button
					type='button'
					aria-expanded={isPasswordFormOpen}
					aria-controls='change-password-form'
					onClick={() => setIsPasswordFormOpen((isOpen) => !isOpen)}
					className='rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white transition-colors hover:bg-indigo-500'
				>
					{isPasswordFormOpen ? "Cancel" : "Change password"}
				</button>
			</div>
			{isPasswordFormOpen && (
				<form
					id='change-password-form'
					className='mt-6 space-y-4 border-t border-gray-700 pt-5'
					onSubmit={handlePasswordChange}
				>
				<h3 className='text-base font-medium text-gray-100'>Change password</h3>
				<div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
					<label className='block text-sm text-gray-300 sm:col-span-2' htmlFor='old-password'>
						Current password
						<input
							id='old-password'
							type='password'
							autoComplete='current-password'
							required
							value={passwords.old_password}
							onChange={(event) => setPasswords({ ...passwords, old_password: event.target.value })}
							className='mt-1 block w-full rounded-lg border border-gray-600 bg-gray-900 px-3 py-2 text-gray-100 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/30'
						/>
					</label>
					<label className='block text-sm text-gray-300' htmlFor='new-password'>
						New password
						<input
							id='new-password'
							type='password'
							autoComplete='new-password'
							required
							value={passwords.new_password}
							onChange={(event) => setPasswords({ ...passwords, new_password: event.target.value })}
							className='mt-1 block w-full rounded-lg border border-gray-600 bg-gray-900 px-3 py-2 text-gray-100 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/30'
						/>
					</label>
					<label className='block text-sm text-gray-300' htmlFor='confirm-password'>
						Confirm new password
						<input
							id='confirm-password'
							type='password'
							autoComplete='new-password'
							required
							value={passwords.confirm_password}
							onChange={(event) => setPasswords({ ...passwords, confirm_password: event.target.value })}
							className='mt-1 block w-full rounded-lg border border-gray-600 bg-gray-900 px-3 py-2 text-gray-100 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/30'
						/>
					</label>
				</div>
				{error && <p className='text-sm text-red-300' role='alert'>{error}</p>}
				{success && <p className='text-sm text-green-300' role='status'>{success}</p>}
				<button
					type='submit'
					disabled={isSubmitting}
					className='rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white transition-colors hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60'
				>
					{isSubmitting ? "Updating..." : "Update password"}
				</button>
				</form>
			)}
		</SettingSection>
	);
};
export default Security;