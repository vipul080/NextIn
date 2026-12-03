import { Loader2 } from 'lucide-react'

// Small shared building blocks, so pages stay consistent.

export function Button({ variant = 'primary', size = 'md', className = '', children, ...props }) {
  const variants = {
    primary: 'bg-teal-600 text-white hover:bg-teal-700 shadow-lg shadow-teal-600/20',
    secondary: 'bg-white text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50',
    ghost: 'text-slate-600 hover:bg-slate-100',
    danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-lg shadow-rose-600/20',
    light: 'bg-white/15 text-white ring-1 ring-white/30 backdrop-blur hover:bg-white/25',
  }
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-6 py-3.5 text-base',
  }
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Card({ className = '', children }) {
  return <div className={`rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200/70 ${className}`}>{children}</div>
}

export function Spinner({ className = 'h-5 w-5' }) {
  return <Loader2 className={`animate-spin ${className}`} />
}

export function Field({ label, error, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      <input
        className={`w-full rounded-xl border bg-white px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${
          error ? 'border-rose-300 focus:ring-rose-100' : 'border-slate-200 focus:border-teal-500 focus:ring-teal-100'
        }`}
        {...props}
      />
      {error && <span className="mt-1 block text-sm text-rose-600">{error}</span>}
    </label>
  )
}

export function Notice({ tone = 'info', children }) {
  const tones = {
    info: 'bg-teal-50 text-teal-900 ring-teal-200',
    warn: 'bg-amber-50 text-amber-900 ring-amber-200',
    error: 'bg-rose-50 text-rose-900 ring-rose-200',
  }
  return <div className={`rounded-2xl px-4 py-3 text-sm ring-1 ${tones[tone]}`}>{children}</div>
}

export function LiveDot({ on = true }) {
  return (
    <span className="relative inline-flex h-2.5 w-2.5">
      {on && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />}
      <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${on ? 'bg-emerald-500' : 'bg-slate-300'}`} />
    </span>
  )
}

const avatarColors = [
  'from-teal-500 to-emerald-500',
  'from-sky-500 to-indigo-500',
  'from-rose-400 to-orange-400',
  'from-violet-500 to-fuchsia-500',
  'from-amber-400 to-lime-500',
]

// Initials instead of stock faces, so no real person looks like one of the clinic's doctors.
export function Avatar({ name = '?', id = 0, className = 'h-12 w-12 text-base' }) {
  const initials = name
    .replace(/^dr\.?\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br font-bold text-white ${avatarColors[id % avatarColors.length]} ${className}`}
    >
      {initials || '?'}
    </span>
  )
}
