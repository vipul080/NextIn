import { useCallback, useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { CheckCircle2, DoorOpen, LogOut, Megaphone, RotateCcw, SkipForward, Users } from 'lucide-react'
import { api, clearStaff, getStaff } from '../lib/api.js'
import { useQueueStream, waitLabel } from '../lib/queue.js'
import { Avatar, Button, Card, LiveDot, Notice, Spinner } from '../components/ui.jsx'

// Reception screen: pick a doctor, see the live queue, call / complete / skip / requeue.
// Every action goes through the protected staff endpoints with the JWT from login.
export default function StaffDashboard() {
  const staff = getStaff()
  const navigate = useNavigate()
  const [clinics, setClinics] = useState([])
  const [clinicId, setClinicId] = useState(staff?.clinicId ?? null)
  const [doctors, setDoctors] = useState([])
  const [doctorId, setDoctorId] = useState(null)

  const logout = useCallback(() => {
    clearStaff()
    navigate('/staff/login')
  }, [navigate])

  // Admins have no clinic of their own, so they pick one.
  useEffect(() => {
    if (staff && !staff.clinicId) {
      api('/clinics').then((list) => {
        setClinics(list)
        setClinicId((current) => current ?? list[0]?.id ?? null)
      })
    }
  }, [staff?.clinicId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!clinicId) return
    api(`/clinics/${clinicId}/doctors`).then((list) => {
      setDoctors(list)
      setDoctorId(list[0]?.id ?? null)
    })
  }, [clinicId])

  if (!staff) return <Navigate to="/staff/login" replace />

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-teal-600">Reception</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">Hello, {staff.name}</h1>
          <p className="text-slate-500">{staff.role.charAt(0) + staff.role.slice(1).toLowerCase()}</p>
        </div>
        <div className="flex items-center gap-3">
          {!staff.clinicId && clinics.length > 0 && (
            <select
              value={clinicId ?? ''}
              onChange={(e) => setClinicId(Number(e.target.value))}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium"
            >
              {clinics.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          )}
          <Button variant="secondary" onClick={logout}>
            <LogOut className="h-4 w-4" /> Log out
          </Button>
        </div>
      </div>

      <div className="mt-8 flex gap-2 overflow-x-auto pb-2">
        {doctors.map((d) => (
          <button
            key={d.id}
            onClick={() => setDoctorId(d.id)}
            className={`flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${
              d.id === doctorId ? 'bg-teal-600 text-white shadow-lg shadow-teal-600/20' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-teal-300'
            }`}
          >
            <Avatar name={d.name} id={d.id} className="h-9 w-9 text-xs" />
            <span>
              <span className="block text-sm font-bold">{d.name}</span>
              <span className={`block text-xs ${d.id === doctorId ? 'text-teal-100' : 'text-slate-500'}`}>{d.speciality}</span>
            </span>
          </button>
        ))}
      </div>

      {doctorId ? <DoctorQueue key={doctorId} doctor={doctors.find((d) => d.id === doctorId)} onUnauthorized={logout} /> : (
        <div className="mt-6"><Notice>No doctors in this clinic yet.</Notice></div>
      )}
    </section>
  )
}

function DoctorQueue({ doctor, onUnauthorized }) {
  const { snapshot, connected } = useQueueStream(doctor.id)
  const [queue, setQueue] = useState(null)
  const [skipped, setSkipped] = useState([])
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState(null)

  const handle = useCallback(
    (error) => {
      if (error.status === 401) onUnauthorized()
      else setMessage({ tone: error.status === 409 ? 'warn' : 'error', text: error.message })
    },
    [onUnauthorized],
  )

  // The live stream says WHEN the queue changed (numbers only, no names);
  // the staff queue endpoint gives the full list with patient names.
  useEffect(() => {
    api(`/doctors/${doctor.id}/queue`, { auth: true }).then(setQueue).catch(handle)
  }, [doctor.id, snapshot?.updatedAt, handle])

  async function act(label, path, after) {
    setBusy(label)
    setMessage(null)
    try {
      const result = await api(path, { method: 'POST', auth: true })
      after?.(result)
    } catch (e) {
      handle(e)
    } finally {
      setBusy('')
    }
  }

  const current = queue?.find((t) => t.status === 'IN_CONSULTATION')
  const waiting = queue?.filter((t) => t.status === 'WAITING') ?? []

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <Card className="p-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">With the doctor</h2>
          <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-500">
            <LiveDot on={connected} /> {connected ? 'Live' : 'Connecting…'}
          </span>
        </div>

        {current ? (
          <div className="mt-6 animate-fade-up">
            <div className="flex items-center gap-5">
              <span className="inline-flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-teal-500 to-emerald-500 text-5xl font-extrabold text-white shadow-xl shadow-teal-500/30">
                {current.tokenNumber}
              </span>
              <div>
                <p className="text-2xl font-extrabold text-slate-900">{current.patientName}</p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-emerald-600"><DoorOpen className="h-4 w-4" /> In consultation</p>
              </div>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => act('complete', `/tokens/${current.id}/complete`)} disabled={!!busy}>
                {busy === 'complete' ? <Spinner /> : <CheckCircle2 className="h-5 w-5" />} Complete
              </Button>
              <Button
                size="lg"
                variant="secondary"
                onClick={() => act('skip', `/tokens/${current.id}/skip`, (t) => setSkipped((s) => [t, ...s]))}
                disabled={!!busy}
              >
                <SkipForward className="h-5 w-5" /> Not here, skip
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl bg-slate-50 p-8 text-center">
            <p className="text-slate-500">{waiting.length ? 'The doctor is free.' : 'Nobody is waiting right now.'}</p>
            <Button
              size="lg"
              className="mt-5"
              onClick={() => act('call', `/doctors/${doctor.id}/queue/call-next`)}
              disabled={!!busy || waiting.length === 0}
            >
              {busy === 'call' ? <Spinner /> : <Megaphone className="h-5 w-5" />} Call next patient
            </Button>
          </div>
        )}

        {message && <div className="mt-6"><Notice tone={message.tone}>{message.text}</Notice></div>}
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Waiting</h2>
          <span className="inline-flex items-center gap-1.5 text-sm text-slate-500">
            <Users className="h-4 w-4" /> {waiting.length} · {waitLabel(waiting.length * doctor.avgConsultMinutes)}
          </span>
        </div>
        {!queue && <div className="mt-4 flex items-center gap-2 text-slate-500"><Spinner className="h-4 w-4" /> Loading…</div>}
        <ul className="mt-4 divide-y divide-slate-100">
          {waiting.map((t) => (
            <li key={t.id} className="flex items-center gap-3 py-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 font-bold text-slate-700">{t.tokenNumber}</span>
              <span className="flex-1 font-medium text-slate-800">{t.patientName}</span>
              <button
                onClick={() => act(`skip-${t.id}`, `/tokens/${t.id}/skip`, (r) => setSkipped((s) => [r, ...s]))}
                className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                disabled={!!busy}
              >
                Skip
              </button>
            </li>
          ))}
        </ul>
        {queue && waiting.length === 0 && <p className="mt-2 text-sm text-slate-400">Queue is empty.</p>}

        {skipped.length > 0 && (
          <div className="mt-6 border-t border-slate-100 pt-4">
            <h3 className="text-sm font-bold text-slate-500">Skipped (arrived late? put them back)</h3>
            <ul className="mt-2 space-y-2">
              {skipped.map((t) => (
                <li key={t.id} className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-slate-700">#{t.tokenNumber} {t.patientName}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => act(`requeue-${t.id}`, `/tokens/${t.id}/requeue`, () => setSkipped((s) => s.filter((x) => x.id !== t.id)))}
                    disabled={!!busy}
                  >
                    <RotateCcw className="h-4 w-4" /> Requeue
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </div>
  )
}
