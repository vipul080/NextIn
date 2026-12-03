import ClinicGrid from '../components/ClinicGrid.jsx'

export default function Clinics() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <p className="text-sm font-bold uppercase tracking-widest text-teal-600">Clinics</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Choose your clinic</h1>
      <p className="mt-3 max-w-2xl text-slate-600">See each doctor's live queue, or tell our assistant what's wrong and it will suggest the right doctor.</p>
      <div className="mt-10">
        <ClinicGrid />
      </div>
    </section>
  )
}
