import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { Menu, X } from 'lucide-react'
import Logo from './Logo.jsx'
import { getStaff } from '../lib/api.js'
import { photos } from '../lib/photos.js'

function NavItem({ to, children, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        `rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
          isActive ? 'bg-teal-50 text-teal-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
        }`
      }
    >
      {children}
    </NavLink>
  )
}

export default function Layout() {
  const [open, setOpen] = useState(false)
  const staff = getStaff()
  const close = () => setOpen(false)

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" onClick={close} aria-label="NextIn home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            <NavItem to="/clinics">Clinics</NavItem>
            <NavItem to="/find">My token</NavItem>
            <NavItem to={staff ? '/staff' : '/staff/login'}>{staff ? 'Reception' : 'Staff login'}</NavItem>
          </nav>
          <button className="rounded-xl p-2 text-slate-700 md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
        {open && (
          <nav className="flex flex-col gap-1 border-t border-slate-200 bg-white px-4 py-3 md:hidden">
            <NavItem to="/clinics" onClick={close}>Clinics</NavItem>
            <NavItem to="/find" onClick={close}>My token</NavItem>
            <NavItem to={staff ? '/staff' : '/staff/login'} onClick={close}>{staff ? 'Reception' : 'Staff login'}</NavItem>
          </nav>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-3 text-sm text-slate-500">
              Book a clinic token, wait at home, and get called when it's your turn. Built for OPDs where patients
              wait for hours.
            </p>
          </div>
          <div className="text-xs text-slate-400">
            <p className="font-semibold text-slate-500">Photos from Unsplash</p>
            <ul className="mt-2 space-y-1">
              {Object.values(photos).map((p) => (
                <li key={p.page}>
                  <a href={p.page} target="_blank" rel="noreferrer" className="hover:text-teal-600">
                    {p.alt} · {p.credit}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </footer>
    </div>
  )
}
