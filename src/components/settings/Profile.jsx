import { useEffect, useState } from "react";
import { Mail, ShieldCheck, User } from "lucide-react";
import SettingSection from "./SettingSection";

const Profile = () => {
	const [profile, setProfile] = useState(null);
	const [error, setError] = useState("");

	useEffect(() => {
		const storedProfile = sessionStorage.getItem("user");
		if (!storedProfile) {
			setError("Account profile details are unavailable.");
			return;
		}

		try {
			const parsedProfile = JSON.parse(storedProfile);
			if (!parsedProfile || typeof parsedProfile !== "object") {
				throw new Error("Stored profile is invalid.");
			}
			setProfile(parsedProfile);
		} catch (parseError) {
			console.error("Could not read the account profile:", parseError);
			setError("Could not load account profile details.");
		}
	}, []);

	const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ");
	const initials = [profile?.first_name, profile?.last_name]
		.filter(Boolean)
		.map((name) => name.charAt(0).toUpperCase())
		.join("");

	return (
		<SettingSection icon={User} title={"Account Profile"}>
			{error ? (
				<p className='rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200' role='alert'>
					{error}
				</p>
			) : profile ? (
				<div className='flex flex-col gap-6 sm:flex-row sm:items-start'>
					<div
						className='flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-2xl font-semibold text-indigo-200'
						aria-label={`${fullName || "Account"} profile initials`}
					>
						{initials || <User size={28} aria-hidden='true' />}
					</div>
					<div className='grid flex-1 grid-cols-1 gap-5 sm:grid-cols-2'>
						<div>
							<p className='text-xs font-medium uppercase tracking-wide text-gray-400'>Full name</p>
							<p className='mt-1 text-sm font-medium text-gray-100'>{fullName || "Not provided"}</p>
						</div>
						<div>
							<p className='text-xs font-medium uppercase tracking-wide text-gray-400'>Email</p>
							<p className='mt-1 flex items-center gap-2 text-sm font-medium text-gray-100'>
								<Mail size={15} className='text-gray-400' aria-hidden='true' />
								{profile.email || "Not provided"}
							</p>
						</div>
						<div>
							<p className='text-xs font-medium uppercase tracking-wide text-gray-400'>Role</p>
							<p className='mt-1 flex items-center gap-2 text-sm font-medium text-gray-100'>
								<ShieldCheck size={15} className='text-gray-400' aria-hidden='true' />
								{profile.role || "Not provided"}
							</p>
						</div>
					</div>
				</div>
			) : (
				<p className='text-sm text-gray-400'>Loading account profile...</p>
			)}
		</SettingSection>
	);
};
export default Profile;