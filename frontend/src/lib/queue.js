import { useEffect, useState } from 'react'

// Live queue for one doctor over Server-Sent Events.
// The backend sends a "queue" event with { nowServing, waitingTokenNumbers, avgConsultMinutes, updatedAt }
// right away and again after every change. EventSource reconnects on its own if the connection drops.
export function useQueueStream(doctorId) {
  const [snapshot, setSnapshot] = useState(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    if (!doctorId) return undefined
    const source = new EventSource(`/api/doctors/${doctorId}/queue/stream`)
    source.addEventListener('queue', (event) => {
      setSnapshot(JSON.parse(event.data))
      setConnected(true)
    })
    source.onerror = () => setConnected(false)
    return () => source.close()
  }, [doctorId])

  return { snapshot, connected }
}

// One-off read of a doctor's queue: open the stream, take the first snapshot, close it.
// Used for the doctor cards, so a clinic page does not hold one open connection per doctor
// (browsers allow only about six connections per site).
export function fetchQueueSnapshot(doctorId, timeoutMs = 5000) {
  return new Promise((resolve) => {
    const source = new EventSource(`/api/doctors/${doctorId}/queue/stream`)
    const timer = setTimeout(() => {
      source.close()
      resolve(null)
    }, timeoutMs)
    source.addEventListener('queue', (event) => {
      clearTimeout(timer)
      source.close()
      resolve(JSON.parse(event.data))
    })
  })
}

// Where a token stands in a snapshot: people ahead and estimated minutes.
export function positionIn(snapshot, tokenNumber) {
  if (!snapshot) return null
  const ahead = snapshot.waitingTokenNumbers.filter((n) => n < tokenNumber).length + (snapshot.nowServing ? 1 : 0)
  return {
    isServing: snapshot.nowServing === tokenNumber,
    isWaiting: snapshot.waitingTokenNumbers.includes(tokenNumber),
    peopleAhead: ahead,
    estimatedMinutes: ahead * snapshot.avgConsultMinutes,
  }
}

export function waitLabel(minutes) {
  if (minutes <= 0) return 'No wait'
  if (minutes < 60) return `~${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `~${h} h ${m} min` : `~${h} h`
}
