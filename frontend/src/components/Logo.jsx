// The NextIn mark: two people waiting in line, then the "next in" chevron.
export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="nextin-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0d9488" />
          <stop offset="1" stopColor="#10b981" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#nextin-mark)" />
      <circle cx="13" cy="32" r="4" fill="#fff" opacity="0.4" />
      <circle cx="24.5" cy="32" r="5.2" fill="#fff" opacity="0.7" />
      <path d="M36 19.5 L49 32 L36 44.5" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function Logo({ light = false, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className={`text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Next<span className={light ? 'text-emerald-300' : 'text-teal-600'}>In</span>
      </span>
    </span>
  )
}
