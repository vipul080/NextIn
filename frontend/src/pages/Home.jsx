import { Link } from 'react-router'
import { ArrowRight, BellRing, Languages, MapPin, Radio, ShieldCheck, Smartphone, Ticket } from 'lucide-react'
import { photos } from '../lib/photos.js'
import { LiveDot } from '../components/ui.jsx'
import ClinicGrid from '../components/ClinicGrid.jsx'

const steps = [
  { icon: Ticket, title: 'Take a token', text: 'Pick a doctor, or describe your problem and let the assistant suggest one.' },
  { icon: Smartphone, title: 'Wait at home', text: 'Your token page updates live: who is inside now, how many are ahead, how long.' },
  { icon: BellRing, title: 'Arrive just in time', text: 'Leave when your turn is close. No crowded waiting room, no missed turns.' },
]

const features = [
  { icon: Radio, title: 'Live, not refresh', text: 'Updates are pushed the moment the receptionist calls the next patient.' },
  { icon: Languages, title: 'In your language', text: 'Describe the problem in English, हिंदी or ਪੰਜਾਬੀ, in any script.' },
  { icon: ShieldCheck, title: 'Safety first', text: 'Emergency words skip the queue and show 108 / 112 straight away.' },
]

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <img src={photos.corridor.src} alt={photos.corridor.alt} className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-slate-950/90 via-teal-950/80 to-teal-800/50" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 md:py-28 lg:grid-cols-[1.2fr_1fr]">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-sm font-medium text-teal-100 ring-1 ring-white/20 backdrop-blur">
              <LiveDot /> Live clinic queues
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Wait at home
              <br />
              <span className="bg-gradient-to-r from-emerald-300 to-teal-200 bg-clip-text text-transparent">not in the waiting room</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-slate-200">
              Take a token for your doctor, watch the queue move on your phone, and walk in when it's your turn.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/clinics"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 font-semibold text-teal-800 shadow-xl transition hover:bg-teal-50"
              >
                Find a clinic <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                to="/find"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-6 py-3.5 font-semibold text-white ring-1 ring-white/30 backdrop-blur transition hover:bg-white/20"
              >
                I already have a token
              </Link>
            </div>
          </div>

          {/* Floating "token" preview */}
          <div className="hidden justify-center lg:flex">
            <div className="w-80 animate-float rounded-3xl bg-white/95 p-6 shadow-2xl ring-1 ring-white/40 backdrop-blur">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-500">Dr. Sharma · General</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
                  <LiveDot /> Live
                </span>
              </div>
              <p className="mt-5 text-sm text-slate-500">Your token</p>
              <p className="text-7xl font-extrabold tracking-tight text-slate-900">17</p>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl bg-teal-50 p-3">
                  <p className="text-xs text-teal-700">Now</p>
                  <p className="text-xl font-bold text-teal-900">#14</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Ahead</p>
                  <p className="text-xl font-bold text-slate-900">3</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Wait</p>
                  <p className="text-xl font-bold text-slate-900">30m</p>
                </div>
              </div>
              <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-teal-500 to-emerald-400" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <p className="text-sm font-bold uppercase tracking-widest text-teal-600">How it works</p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Three steps. No crowd.</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="relative rounded-3xl bg-white p-7 shadow-sm ring-1 ring-slate-200/70">
              <span className="absolute right-6 top-5 text-5xl font-extrabold text-slate-100">{i + 1}</span>
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-lg shadow-teal-500/30">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-5 text-lg font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Feature split with photo */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div className="relative">
            <img src={photos.atHome.src} alt={photos.atHome.alt} className="aspect-[4/3] w-full rounded-3xl object-cover shadow-xl" />
            <div className="absolute -bottom-6 -right-2 rounded-2xl bg-white px-5 py-4 shadow-xl ring-1 ring-slate-200 sm:-right-6">
              <p className="text-xs font-semibold text-emerald-600">YOUR TURN IS CLOSE</p>
              <p className="mt-1 font-bold text-slate-900">1 person ahead · leave now</p>
            </div>
          </div>
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-teal-600">Built for real OPDs</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Your place in line, on your phone.
            </h2>
            <div className="mt-8 space-y-6">
              {features.map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex gap-4">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-bold text-slate-900">{title}</h3>
                    <p className="mt-1 text-slate-600">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Clinics */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-teal-600">Clinics</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Choose your clinic</h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm text-slate-500">
            <MapPin className="h-4 w-4" /> More clinics joining soon
          </span>
        </div>
        <div className="mt-8">
          <ClinicGrid />
        </div>
      </section>
    </>
  )
}
