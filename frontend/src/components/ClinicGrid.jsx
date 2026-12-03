import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, MapPin, Phone } from 'lucide-react'
import { api } from '../lib/api.js'
import { clinicPhotos } from '../lib/photos.js'
import { Notice, Spinner } from './ui.jsx'

export default function ClinicGrid() {
  const [clinics, setClinics] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('/clinics').then(setClinics).catch((e) => setError(e.message))
  }, [])

  if (error) return <Notice tone="error">{error}</Notice>
  if (!clinics) {
    return (
      <div className="flex items-center gap-2 text-slate-500">
        <Spinner /> Loading clinics…
      </div>
    )
  }
  if (clinics.length === 0) return <Notice>No clinics yet. An admin can add one through the API.</Notice>

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {clinics.map((clinic, i) => {
        const photo = clinicPhotos[i % clinicPhotos.length]
        return (
          <Link
            key={clinic.id}
            to={`/clinics/${clinic.id}`}
            className="group overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200/70 transition hover:-translate-y-1 hover:shadow-xl"
          >
            <div className="relative h-44 overflow-hidden">
              <img src={photo.src} alt={photo.alt} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent" />
              <span className="absolute bottom-3 left-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-slate-800">
                <MapPin className="h-3.5 w-3.5 text-teal-600" /> {clinic.city}
              </span>
            </div>
            <div className="p-5">
              <h3 className="text-lg font-bold text-slate-900">{clinic.name}</h3>
              <p className="mt-1 text-sm text-slate-500">{clinic.address}</p>
              <div className="mt-4 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-sm text-slate-500">
                  <Phone className="h-4 w-4" /> {clinic.phone}
                </span>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700">
                  Book <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </span>
              </div>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
