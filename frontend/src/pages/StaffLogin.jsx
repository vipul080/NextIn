import { useState } from 'react'
import { useNavigate } from 'react-router'
import { LogIn } from 'lucide-react'
import { api, saveStaff } from '../lib/api.js'
import { photos } from '../lib/photos.js'
import { Button, Field, Notice, Spinner } from '../components/ui.jsx'
import Logo from '../components/Logo.jsx'

export default function StaffLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function login(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const session = await api('/auth/login', { method: 'POST', body: { email: email.trim(), password } })
      saveStaff(session)
      navigate('/staff')
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <section className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <img src={photos.stethoscope.src} alt={photos.stethoscope.alt} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-br from-teal-900/80 to-slate-900/60" />
        <div className="relative flex h-full flex-col justify-end p-12 text-white">
          <Logo light />
          <h2 className="mt-6 text-3xl font-extrabold">Run your clinic's queue in one screen.</h2>
          <p className="mt-3 max-w-md text-teal-50/90">Call the next patient, mark no-shows, and every waiting patient's phone updates instantly.</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-4 py-16">
        <form onSubmit={login} className="w-full max-w-sm animate-fade-up space-y-5">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Staff login</h1>
            <p className="mt-2 text-slate-500">For receptionists, doctors and clinic admins.</p>
          </div>
          <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" autoFocus />
          <Field label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" size="lg" className="w-full" disabled={busy || !email || !password}>
            {busy ? <Spinner /> : <LogIn className="h-5 w-5" />} Log in
          </Button>
        </form>
      </div>
    </section>
  )
}
