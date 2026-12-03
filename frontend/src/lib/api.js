// Small fetch wrapper for the NextIn backend. All paths are relative (/api/...),
// so in development Vite forwards them to Spring Boot.

const STAFF_KEY = 'nextin.staff'
const MY_TOKENS_KEY = 'nextin.myTokens'

function readJson(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage blocked (private mode): the app still works, it just won't remember
  }
}

// --- Staff session (the JWT from /api/auth/login) ---

export function getStaff() {
  return readJson(STAFF_KEY, null)
}

export function saveStaff(login) {
  writeJson(STAFF_KEY, login)
}

export function clearStaff() {
  try {
    localStorage.removeItem(STAFF_KEY)
  } catch {
    // ignore
  }
}

// --- Tokens this browser booked (so the patient can come back to them) ---

export function getMyTokens() {
  const today = new Date().toLocaleDateString('en-CA') // local YYYY-MM-DD, not UTC
  return readJson(MY_TOKENS_KEY, []).filter((t) => t.queueDate >= today)
}

export function rememberToken(token, patientPhone) {
  const others = getMyTokens().filter((t) => t.id !== token.id)
  writeJson(MY_TOKENS_KEY, [
    {
      id: token.id,
      doctorId: token.doctorId,
      doctorName: token.doctorName,
      tokenNumber: token.tokenNumber,
      queueDate: token.queueDate,
      patientPhone,
    },
    ...others,
  ])
}

export function findMyToken(id) {
  return getMyTokens().find((t) => String(t.id) === String(id)) ?? null
}

// --- Requests ---

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message)
    this.status = status
    this.details = details ?? {}
  }
}

export async function api(path, { method = 'GET', body, auth = false } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth) {
    const staff = getStaff()
    if (staff?.accessToken) headers.Authorization = `Bearer ${staff.accessToken}`
  }

  let response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Cannot reach the server. Is the backend running?', 0)
  }

  const text = await response.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }

  if (!response.ok) {
    throw new ApiError(data?.error || `Request failed (${response.status})`, response.status, data?.errors)
  }
  return data
}
