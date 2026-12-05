import { useContext, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { AuthContext } from '../../context/AuthContext'

const Login = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const { login } = useContext(AuthContext)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result = await login(email, password)
      if (!result.success) {
        setError(result.message)
      }
    } catch {
      setError('We couldn’t connect to the server. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="relative z-10 flex min-h-0 w-full flex-1 items-center justify-center overflow-y-auto bg-[#f4f3ef] p-4 sm:p-8">
      <motion.div
        className="grid w-full max-w-6xl overflow-hidden rounded-[2rem] bg-white shadow-[0_30px_90px_-35px_rgba(15,23,42,0.28)] lg:min-h-[min(680px,calc(100vh-4rem))] lg:grid-cols-[1.05fr_0.95fr]"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
      >
        <section className="relative hidden flex-col justify-between overflow-hidden bg-[#111746] p-12 text-white lg:flex xl:p-16">
          <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-white/10" />
          <div className="absolute -bottom-48 -left-32 h-[28rem] w-[28rem] rounded-full bg-[#ff8300]/10 blur-2xl" />

          <div className="relative z-10 w-fit rounded-xl bg-white p-2 shadow-lg shadow-black/10">
            <img
              src="/xenon_logo.jpg"
              alt="Xenon Hostels UG — Affordable & Comfortable"
              className="h-auto w-64 max-w-full"
            />
          </div>

          <div className="relative z-10 max-w-lg py-12">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium tracking-wide text-white/80">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff8300]" />
              Affordable &amp; Comfortable
            </span>
            <h1 className="font-serif text-5xl leading-[1.12] tracking-tight xl:text-6xl">
              Your stay,
              <br />
              <span className="text-[#ff9a32]">beautifully</span>
              <br />
              managed.
            </h1>
            <p className="mt-6 max-w-sm text-base leading-7 text-white/65">
              A thoughtful, all-in-one space to manage Xenon Hostels.
            </p>

            <div className="mt-12 flex items-center gap-4 border-t border-white/15 pt-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[#ff9a32]">
                <ShieldCheck size={19} />
              </div>
              <div>
                <p className="text-sm font-medium">A secure space for your team</p>
                <p className="mt-1 text-xs text-white/50">Xenon Hostels UG management portal</p>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-xs tracking-wide text-white/40">
            THE DETAILS MAKE THE DIFFERENCE
          </p>
        </section>

        <section className="flex items-center justify-center px-6 py-12 sm:px-12 lg:px-14 xl:px-20">
          <div className="w-full max-w-md">
            <div className="mb-10 w-fit rounded-lg bg-white p-1.5 shadow-sm lg:hidden">
              <img
                src="/xenon_logo.jpg"
                alt="Xenon Hostels UG — Affordable & Comfortable"
                className="h-auto w-52 max-w-full"
              />
            </div>

            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#2939e8]">
              Welcome back
            </p>
            <h2 className="font-serif text-4xl tracking-tight text-[#172a29] sm:text-[2.75rem]">
              Sign in to your account
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              Enter your details to access your management dashboard.
            </p>

            {error && (
              <div
                className="mt-7 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800"
                role="alert"
                aria-live="polite"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    size={18}
                    aria-hidden="true"
                  />
                  <input
                    id="email"
                    className="w-full rounded-xl border border-slate-200 bg-[#fbfbfa] py-3.5 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#2939e8] focus:ring-4 focus:ring-[#2939e8]/10 disabled:opacity-60"
                    type="email"
                    placeholder="you@xenonhostel.com"
                    autoComplete="username"
                    required
                    value={email}
                    disabled={loading}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <LockKeyhole
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    size={18}
                    aria-hidden="true"
                  />
                  <input
                    id="password"
                    className="w-full rounded-xl border border-slate-200 bg-[#fbfbfa] py-3.5 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#2939e8] focus:ring-4 focus:ring-[#2939e8]/10 disabled:opacity-60"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    value={password}
                    disabled={loading}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#2939e8]/30"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#2939e8] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#2939e8]/20 transition hover:bg-[#202fca] focus:outline-none focus:ring-4 focus:ring-[#2939e8]/25 disabled:cursor-not-allowed disabled:opacity-70"
                disabled={loading}
              >
                {loading ? 'Signing in…' : 'Sign in'}
                {!loading && (
                  <ArrowRight
                    size={17}
                    className="transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                )}
              </button>
            </form>

            <p className="mt-8 text-center text-xs leading-5 text-slate-400">
              Authorized team members only. Contact your administrator if you need access.
            </p>
          </div>
        </section>
      </motion.div>
    </main>
  )
}

export default Login
