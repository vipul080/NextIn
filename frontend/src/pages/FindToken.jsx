import { useState } from 'react'
import { Link } from 'react-router'
import { ChevronRight, Search, Ticket } from 'lucide-react'
import { api, getMyTokens, rememberToken } from '../lib/api.js'
import { Button, Card, Field, Notice, Spinner } from '../components/ui.jsx'

export default function FindToken() {
  const [phone, setPhone] = useState('')
  const [results, setResults] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const mine = getMyTokens()

  async function search(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const tokens = await api(`/tokens?phone=${encodeURIComponent(phone.trim())}`)
      // Remember them on this device, so their pages get live updates.
      tokens.forEach((t) => rememberToken(t, phone.trim()))
      setResults(tokens)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <p className="text-sm font-bold uppercase tracking-widest text-teal-600">My token</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Find your token</h1>
      <p className="mt-3 text-slate-600">Enter the phone number you booked with to see today's tokens.</p>

      <Card className="mt-8">
        <form onSubmit={search} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Field label="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile number" inputMode="tel" />
          </div>
          <Button type="submit" size="lg" disabled={busy || !phone.trim()}>
            {busy ? <Spinner /> : <Search className="h-5 w-5" />} Search
          </Button>
        </form>
        {error && <div className="mt-4"><Notice tone="error">{error}</Notice></div>}
        {results && results.length === 0 && <div className="mt-4"><Notice>No tokens today for this number.</Notice></div>}
      </Card>

      <TokenList title={results ? 'Today' : 'Booked on this device'} tokens={results ?? mine} />
    </section>
  )
}

function TokenList({ title, tokens }) {
  if (!tokens.length) return null
  return (
    <div className="mt-10">
      <h2 className="text-sm font-bold uppercase tracking-widest text-slate-400">{title}</h2>
      <div className="mt-3 space-y-3">
        {tokens.map((t) => (
          <Link
            key={t.id}
            to={`/token/${t.id}`}
            className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 transition hover:ring-teal-300"
          >
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-500 text-xl font-extrabold text-white">
              {t.tokenNumber}
            </span>
            <div className="flex-1">
              <p className="font-bold text-slate-900">{t.doctorName}</p>
              <p className="text-sm text-slate-500">
                <Ticket className="mr-1 inline h-3.5 w-3.5" />
                {t.status ? t.status.replace('_', ' ').toLowerCase() : 'booked'} · {t.queueDate}
              </p>
            </div>
            <ChevronRight className="h-5 w-5 text-slate-300" />
          </Link>
        ))}
      </div>
    </div>
  )
}
