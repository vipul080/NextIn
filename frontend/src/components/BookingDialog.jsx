import { useState } from 'react'
import { useNavigate } from 'react-router'
import { X, Ticket } from 'lucide-react'
import { api, rememberToken } from '../lib/api.js'
import { Avatar, Button, Field, Notice, Spinner } from './ui.jsx'

// Asks for name and phone, books a token through POST /api/doctors/{id}/tokens,
// remembers it in this browser, and opens the live token page.
export default function BookingDialog({ doctor, onClose }) {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setMessage('')
    try {
      const token = await api(`/doctors/${doctor.id}/tokens`, {
        method: 'POST',
        body: { patientName: name.trim(), patientPhone: phone.trim() },
      })
      rememberToken(token, phone.trim())
      navigate(`/token/${token.id}`)
    } catch (error) {
      setErrors(error.details ?? {})
      setMessage(Object.keys(error.details ?? {}).length ? '' : error.message)
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-md animate-fade-up rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Avatar name={doctor.name} id={doctor.id} />
            <div>
              <p className="text-sm text-slate-500">Book a token with</p>
              <p className="text-lg font-bold text-slate-900">{doctor.name}</p>
              <p className="text-sm text-teal-700">{doctor.speciality}</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field
            label="Patient name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Ramesh Kumar"
            autoFocus
            error={errors.patientName}
          />
          <Field
            label="Phone number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
            inputMode="tel"
            error={errors.patientPhone}
          />
          <p className="text-xs text-slate-500">You'll need this number to find or cancel your token later.</p>
          {message && <Notice tone="error">{message}</Notice>}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? <Spinner /> : <Ticket className="h-5 w-5" />}
            {busy ? 'Booking…' : 'Get my token'}
          </Button>
        </form>
      </div>
    </div>
  )
}
