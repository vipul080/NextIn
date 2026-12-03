import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Bot, Clock, PhoneCall, Send, Sparkles, Users } from 'lucide-react'
import { api } from '../lib/api.js'
import { waitLabel } from '../lib/queue.js'
import { Avatar, Button, Notice, Spinner } from './ui.jsx'

const EXAMPLES = [
  'I have had fever and cough for 3 days',
  'मेरे बच्चे को बुखार है',
  'ਮੇਰੀ ਚਮੜੀ ਉੱਤੇ ਖਾਰਸ਼ ਹੈ',
  'mere ghutne mein dard hai',
]

// Chat with the AI booking assistant (POST /api/clinics/{id}/assistant).
// The assistant only suggests a doctor; booking happens when the patient taps "Book".
export default function AssistantChat({ clinicId, onBook }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [unavailable, setUnavailable] = useState('')
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, busy])

  async function send(text) {
    const message = text.trim()
    if (!message || busy) return
    // The server keeps no chat state, so send the last few turns along with the new message.
    const history = messages
      .slice(-6)
      .map((m) => ({ from: m.from, text: m.text }))
    setMessages((prev) => [...prev, { from: 'patient', text: message }])
    setInput('')
    setBusy(true)
    try {
      const reply = await api(`/clinics/${clinicId}/assistant`, { method: 'POST', body: { message, history } })
      setMessages((prev) => [...prev, { from: 'assistant', text: reply.reply, type: reply.type, suggestion: reply.suggestion }])
    } catch (error) {
      if (error.status === 503) setUnavailable(error.message)
      else setMessages((prev) => [...prev, { from: 'assistant', text: error.message, type: 'ERROR' }])
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-teal-900/5 ring-1 ring-slate-200/70">
      <div className="bg-gradient-to-br from-teal-600 to-emerald-500 px-6 py-5 text-white">
        <div className="flex items-center gap-2 text-sm font-semibold text-teal-50">
          <Sparkles className="h-4 w-4" /> AI booking assistant
        </div>
        <h2 className="mt-1 text-xl font-bold">Not sure which doctor? Just tell us.</h2>
        <p className="mt-1 text-sm text-teal-50/90">In English, हिंदी or ਪੰਜਾਬੀ. It suggests a doctor; it never diagnoses.</p>
      </div>

      <div className="max-h-[26rem] min-h-56 space-y-3 overflow-y-auto px-5 py-5">
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-slate-500">Try one of these:</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  onClick={() => send(example)}
                  className="rounded-full bg-teal-50 px-3.5 py-1.5 text-sm text-teal-800 ring-1 ring-teal-100 transition hover:bg-teal-100"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) =>
          m.from === 'patient' ? (
            <div key={i} className="flex justify-end">
              <p className="max-w-[85%] animate-fade-up rounded-2xl rounded-br-md bg-teal-600 px-4 py-2.5 text-white">{m.text}</p>
            </div>
          ) : (
            <AssistantBubble key={i} message={m} onBook={onBook} />
          ),
        )}

        {busy && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Spinner className="h-4 w-4" /> Thinking…
          </div>
        )}
        {unavailable && <Notice tone="warn">{unavailable}</Notice>}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          send(input)
        }}
        className="flex gap-2 border-t border-slate-100 p-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={500}
          placeholder="Describe the problem…"
          className="flex-1 rounded-xl bg-slate-50 px-4 py-3 text-slate-900 outline-none ring-1 ring-slate-200 focus:bg-white focus:ring-2 focus:ring-teal-400"
        />
        <Button type="submit" disabled={busy || !input.trim()} aria-label="Send">
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  )
}

function AssistantBubble({ message, onBook }) {
  if (message.type === 'EMERGENCY') {
    return (
      <div className="animate-fade-up rounded-2xl bg-rose-50 p-4 ring-1 ring-rose-200">
        <div className="flex items-center gap-2 font-bold text-rose-700">
          <AlertTriangle className="h-5 w-5" /> This may be an emergency
        </div>
        <p className="mt-2 whitespace-pre-line text-sm text-rose-900">{message.text}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href="tel:108" className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700">
            <PhoneCall className="h-4 w-4" /> Call 108
          </a>
          <a href="tel:112" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-rose-700 ring-1 ring-rose-200">
            Call 112
          </a>
        </div>
      </div>
    )
  }

  const s = message.suggestion
  return (
    <div className="flex animate-fade-up gap-2.5">
      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
        <Bot className="h-4 w-4" />
      </span>
      <div className="max-w-[88%] space-y-2">
        <p className={`rounded-2xl rounded-tl-md px-4 py-2.5 ${message.type === 'ERROR' ? 'bg-rose-50 text-rose-800' : 'bg-slate-100 text-slate-800'}`}>
          {message.text}
        </p>
        {s && (
          <div className="rounded-2xl p-4 ring-1 ring-teal-200 bg-gradient-to-br from-teal-50 to-white">
            <div className="flex items-center gap-3">
              <Avatar name={s.doctorName} id={s.doctorId} className="h-11 w-11 text-sm" />
              <div className="min-w-0">
                <p className="font-bold text-slate-900">{s.doctorName}</p>
                <p className="truncate text-sm text-teal-700">{s.speciality}</p>
              </div>
            </div>
            <div className="mt-3 flex gap-4 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4" /> {s.peopleWaiting} waiting</span>
              <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" /> {waitLabel(s.estimatedWaitMinutes)}</span>
            </div>
            <Button className="mt-3 w-full" onClick={() => onBook({ id: s.doctorId, name: s.doctorName, speciality: s.speciality })}>
              Book a token with {s.doctorName}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
