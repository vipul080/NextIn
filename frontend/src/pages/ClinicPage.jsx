import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, Clock, MapPin, Phone, RefreshCw, Users } from 'lucide-react'
import { api } from '../lib/api.js'
import { fetchQueueSnapshot, waitLabel } from '../lib/queue.js'
import { photos } from '../lib/photos.js'
import { Avatar, Button, Notice, Spinner } from '../components/ui.jsx'
import AssistantChat from '../components/AssistantChat.jsx'
import BookingDialog from '../components/BookingDialog.jsx'

export default function ClinicPage() {
  const { clinicId } = useParams()
  const [clinic, setClinic] = useState(null)
  const [doctors, setDoctors] = useState(null)
  const [queues, setQueues] = useState({})
  const [error, setError] = useState('')
  const [booking, setBooking] = useState(null)

  useEffect(() => {
    Promise.all([api(`/clinics/${clinicId}`), api(`/clinics/${clinicId}/doctors`)])
      .then(([c, d]) => {
        setClinic(c)
        setDoctors(d)
      })
      .catch((e) => setError(e.message))
  }, [clinicId])

  // Read each doctor's queue once (and on refresh); the token page is where updates are live.
  const loadQueues = useCallback(async () => {
    if (!doctors) return
    const entries = await Promise.all(doctors.map(async (d) => [d.id, await fetchQueueSnapshot(d.id)]))
    setQueues(Object.fromEntries(entries))
  }, [doctors])

  useEffect(() => {
    loadQueues()
    const timer = setInterval(loadQueues, 30000)
    return () => clearInterval(timer)
  }, [loadQueues])

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <Notice tone="error">{error}</Notice>
      </div>
    )
  }
  if (!clinic || !doctors) {
    return (
      <div className="flex items-center justify-center gap-2 py-32 text-slate-500">
        <Spinner /> Loading clinic…
      </div>
    )
  }

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <img src={photos.waitingRoom.src} alt={photos.waitingRoom.alt} className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/90 via-teal-950/75 to-teal-900/40" />
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <Link to="/clinics" className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-100 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> All clinics
          </Link>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{clinic.name}</h1>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-slate-200">
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {clinic.address}, {clinic.city}</span>
            <span className="inline-flex items-center gap-1.5"><Phone className="h-4 w-4" /> {clinic.phone}</span>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_1.15fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <AssistantChat clinicId={clinicId} onBook={setBooking} />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Doctors today</h2>
            <Button variant="ghost" size="sm" onClick={loadQueues}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </Button>
          </div>
          {doctors.length === 0 && <div className="mt-4"><Notice>No doctors at this clinic yet.</Notice></div>}
          <div className="mt-4 space-y-4">
            {doctors.map((doctor) => {
              const q = queues[doctor.id]
              const waiting = q ? q.waitingTokenNumbers.length + (q.nowServing ? 1 : 0) : null
              return (
                <div key={doctor.id} className="flex flex-col gap-4 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200/70 sm:flex-row sm:items-center">
                  <Avatar name={doctor.name} id={doctor.id} className="h-14 w-14 text-lg" />
                  <div className="flex-1">
                    <p className="text-lg font-bold text-slate-900">{doctor.name}</p>
                    <p className="text-sm text-teal-700">{doctor.speciality}</p>
                    <div className="mt-2 flex flex-wrap gap-4 text-sm text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-4 w-4" /> {waiting === null ? '…' : `${waiting} in queue`}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-4 w-4" />
                        {waiting === null ? '…' : waitLabel(waiting * doctor.avgConsultMinutes)}
                      </span>
                      {q?.nowServing && <span className="font-medium text-emerald-600">Now serving #{q.nowServing}</span>}
                    </div>
                  </div>
                  <Button onClick={() => setBooking(doctor)}>Book token</Button>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {booking && <BookingDialog doctor={booking} onClose={() => setBooking(null)} />}
    </>
  )
}
