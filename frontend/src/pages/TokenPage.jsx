import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, BellRing, CheckCircle2, Clock, DoorOpen, Users, XCircle } from 'lucide-react'
import { api, findMyToken } from '../lib/api.js'
import { positionIn, useQueueStream, waitLabel } from '../lib/queue.js'
import { Button, Card, Field, LiveDot, Notice, Spinner } from '../components/ui.jsx'

export default function TokenPage() {
  const { tokenId } = useParams()
  const saved = findMyToken(tokenId)
  const [token, setToken] = useState(null)
  const [error, setError] = useState('')
  const doctorId = saved?.doctorId
  const { snapshot, connected } = useQueueStream(doctorId)

  // Load the token, and reload it whenever the live queue changes, so a status like DONE or SKIPPED shows up.
  useEffect(() => {
    api(`/tokens/${tokenId}/position`).then(setToken).catch((e) => setError(e.message))
  }, [tokenId, snapshot?.updatedAt])

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Notice tone="error">{error}</Notice>
      </div>
    )
  }
  if (!token) {
    return (
      <div className="flex items-center justify-center gap-2 py-32 text-slate-500">
        <Spinner /> Loading your token…
      </div>
    )
  }

  // Prefer the live snapshot; fall back to the position endpoint until the stream connects.
  const live = positionIn(snapshot, token.tokenNumber)
  const status = token.status
  const peopleAhead = live && status === 'WAITING' ? live.peopleAhead : token.peopleAhead
  const minutes = live && status === 'WAITING' ? live.estimatedMinutes : token.estimatedWaitMinutes
  const nowServing = snapshot ? snapshot.nowServing : token.nowServing
  const total = Math.max(peopleAhead + 1, 1)
  const progress = status === 'WAITING' ? Math.round((1 / total) * 100) : 100

  return (
    <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <Link to="/find" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-teal-700">
        <ArrowLeft className="h-4 w-4" /> My tokens
      </Link>

      <div className="mt-4 overflow-hidden rounded-[2rem] bg-white shadow-xl shadow-teal-900/5 ring-1 ring-slate-200/70">
        <div className="relative bg-gradient-to-br from-teal-600 via-teal-600 to-emerald-500 px-8 pb-10 pt-7 text-white">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-teal-50">{saved?.doctorName ?? 'Your doctor'}</span>
            {doctorId && (
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 font-semibold">
                <LiveDot on={connected} /> {connected ? 'Live' : 'Connecting…'}
              </span>
            )}
          </div>
          <p className="mt-6 text-sm font-medium text-teal-50">Your token</p>
          <p className="text-8xl font-extrabold leading-none tracking-tight">{token.tokenNumber}</p>
          <StatusBadge status={status} />
        </div>

        <div className="p-8">
          {status === 'WAITING' && (
            <>
              {peopleAhead <= 1 && (
                <div className="mb-6 flex animate-fade-up items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-900 ring-1 ring-emerald-200">
                  <BellRing className="h-6 w-6 shrink-0 text-emerald-600" />
                  <p className="font-semibold">{peopleAhead === 0 ? "You're next! Please come to the clinic now." : 'Almost your turn. Time to leave for the clinic.'}</p>
                </div>
              )}
              <div className="grid grid-cols-3 gap-3 text-center">
                <Stat label="Now serving" value={nowServing ? `#${nowServing}` : '—'} highlight />
                <Stat label="Ahead of you" value={peopleAhead} icon={Users} />
                <Stat label="Est. wait" value={waitLabel(minutes)} icon={Clock} />
              </div>
              <div className="mt-6">
                <div className="flex justify-between text-xs font-medium text-slate-500">
                  <span>Joined the queue</span>
                  <span>Your turn</span>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-400 transition-all duration-700" style={{ width: `${progress}%` }} />
                </div>
              </div>
              {!doctorId && (
                <p className="mt-4 text-xs text-slate-500">
                  Live updates work on the device you booked from. <Link to="/find" className="font-semibold text-teal-700">Find your token by phone</Link> to turn them on here.
                </p>
              )}
              <CancelToken tokenId={token.tokenId} savedPhone={saved?.patientPhone} onCancelled={setToken} />
            </>
          )}

          {status === 'IN_CONSULTATION' && (
            <Big icon={DoorOpen} tone="emerald" title="It's your turn!" text="Please go in to see the doctor now." />
          )}
          {status === 'DONE' && <Big icon={CheckCircle2} tone="teal" title="Consultation complete" text="Get well soon. Thank you for using NextIn." />}
          {status === 'SKIPPED' && (
            <Big icon={XCircle} tone="amber" title="You were skipped" text="Your number was called while you were away. Please speak to the reception; they can put you back in the queue." />
          )}
          {status === 'CANCELLED' && <Big icon={XCircle} tone="slate" title="Token cancelled" text="This token is no longer in the queue." />}
        </div>
      </div>
    </section>
  )
}

function StatusBadge({ status }) {
  const labels = {
    WAITING: 'Waiting',
    IN_CONSULTATION: 'With the doctor',
    DONE: 'Done',
    SKIPPED: 'Skipped',
    CANCELLED: 'Cancelled',
  }
  return (
    <span className="mt-4 inline-flex rounded-full bg-white/20 px-3 py-1 text-sm font-semibold ring-1 ring-white/30">
      {labels[status] ?? status}
    </span>
  )
}

function Stat({ label, value, icon: Icon, highlight }) {
  return (
    <div className={`rounded-2xl p-4 ${highlight ? 'bg-teal-50 ring-1 ring-teal-100' : 'bg-slate-50'}`}>
      <p className={`flex items-center justify-center gap-1 text-xs font-medium ${highlight ? 'text-teal-700' : 'text-slate-500'}`}>
        {Icon && <Icon className="h-3.5 w-3.5" />} {label}
      </p>
      <p className={`mt-1 text-2xl font-extrabold ${highlight ? 'text-teal-900' : 'text-slate-900'}`}>{value}</p>
    </div>
  )
}

function Big({ icon: Icon, tone, title, text }) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-700',
    teal: 'bg-teal-50 text-teal-700',
    amber: 'bg-amber-50 text-amber-700',
    slate: 'bg-slate-100 text-slate-600',
  }
  return (
    <div className="flex animate-fade-up flex-col items-center py-4 text-center">
      <span className={`inline-flex h-16 w-16 items-center justify-center rounded-3xl ${tones[tone]}`}>
        <Icon className="h-8 w-8" />
      </span>
      <h2 className="mt-4 text-2xl font-extrabold text-slate-900">{title}</h2>
      <p className="mt-2 max-w-sm text-slate-600">{text}</p>
    </div>
  )
}

function CancelToken({ tokenId, savedPhone, onCancelled }) {
  const [open, setOpen] = useState(false)
  const [phone, setPhone] = useState(savedPhone ?? '')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function cancel() {
    setBusy(true)
    setMessage('')
    try {
      await api(`/tokens/${tokenId}/cancel`, { method: 'POST', body: { patientPhone: phone.trim() } })
      onCancelled((t) => ({ ...t, status: 'CANCELLED' }))
    } catch (e) {
      setMessage(e.message)
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="mt-8 text-sm font-medium text-slate-400 hover:text-rose-600">
        Can't come? Cancel this token
      </button>
    )
  }
  return (
    <Card className="mt-8 bg-slate-50 shadow-none">
      <p className="font-semibold text-slate-900">Cancel this token?</p>
      <p className="mt-1 text-sm text-slate-500">Confirm with the phone number you booked with.</p>
      <div className="mt-4 space-y-3">
        <Field label="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" />
        {message && <Notice tone="error">{message}</Notice>}
        <div className="flex gap-2">
          <Button variant="danger" onClick={cancel} disabled={busy || !phone.trim()}>
            {busy && <Spinner className="h-4 w-4" />} Cancel token
          </Button>
          <Button variant="ghost" onClick={() => setOpen(false)}>Keep it</Button>
        </div>
      </div>
    </Card>
  )
}
