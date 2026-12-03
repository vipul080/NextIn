<p align="center"><img src="frontend/public/logo.svg" alt="NextIn logo" width="88" /></p>

# NextIn

**A clinic queue system (Spring Boot backend + React web app), so patients can wait at home instead of in a crowded waiting room.**

In small clinics and government hospital OPDs, patients often wait 2–4 hours after getting their number, with no idea when they'll be called. People miss their turns and the waiting area gets overcrowded. NextIn manages the clinic queue: a patient takes a token and can see their position and expected wait on their phone. The receptionist calls patients in, skips no-shows and re-queues late arrivals. Patients can arrive just in time instead of everyone crowding the clinic at once.

> **Status:** in progress. The core queue (clinics, doctors, token booking, queue management), staff login with role-based access, live queue updates and the multilingual AI booking assistant work and are tested. WhatsApp booking is next; see the [roadmap](#roadmap).

## Tech stack

**Backend:** Java 21 · Spring Boot 4 · Spring Security · JWT (jjwt) · Spring AI + Google Gemini · Spring Data JPA (Hibernate) · PostgreSQL · Flyway · Bean Validation · Maven

**Web app** (`frontend/`): React · Vite · Tailwind CSS · React Router. Pages: home, clinic page with the AI assistant and doctors' queues, a live token page, "find my token", staff login, and a live reception dashboard (call next, complete, skip, requeue).

## Design highlights

### No duplicate token numbers under concurrent bookings
Token numbers restart every day for every doctor. When many patients book the same doctor at once, each must still get a unique number. Booking happens in one transaction:

1. Make sure today's counter row exists for the doctor (`INSERT ... ON CONFLICT DO NOTHING`, so two "first booking of the day" requests can't collide).
2. Lock that counter row with `SELECT ... FOR UPDATE` (pessimistic locking), so concurrent bookings are handled one after another.
3. Increment the counter and insert the token, then commit, which releases the lock.

A `UNIQUE (doctor_id, queue_date, token_number)` constraint is the database-level safety net. Verified with 20 simultaneous booking requests: tokens 1–20, no duplicates.

### Token lifecycle as a state machine
```
WAITING ──call in──► IN_CONSULTATION ──complete──► DONE
   │                        │
   ├──cancel──► CANCELLED   └──skip──► SKIPPED ──requeue──► WAITING
   └──skip────► SKIPPED
```
The allowed moves live inside the `Token` entity, so no caller can bypass them; anything else returns `409 Conflict`. Status updates use optimistic locking (`@Version`), so if two receptionists change the same token at once, the second gets a `409` instead of silently overwriting the first.

### Who can do what
Patients don't log in: many are walk-ins, and booking must be as simple as possible. Staff log in and send a JWT with every request.

| Role | Can |
|---|---|
| Patient (no login) | Book a token, check position, cancel their own token (must give the phone number it was booked with) |
| `RECEPTIONIST`, `DOCTOR` | Run the queue (view, call next, complete, skip, requeue), **only for doctors in their own clinic** |
| `ADMIN` | Create clinics, doctors and staff accounts; access every clinic |

Roles are checked in `SecurityConfig` (which endpoints a role may call). Clinic ownership is checked in the service layer by `ClinicAccessGuard` (a receptionist at clinic 1 gets `403` on clinic 2's queue), because the role alone can't know which clinic a token belongs to.

- **Stateless JWT:** login checks the BCrypt password hash and returns a token signed with HMAC-SHA256 containing the user id, role and clinic. A filter validates it on every request; there are no server-side sessions.
- **Login errors don't reveal which emails exist:** a wrong email and a wrong password give the same `401`.
- **First admin:** created on startup from `ADMIN_EMAIL` / `ADMIN_PASSWORD` if no admin exists; admins can't be created through the API.
- `401` = not logged in or invalid token, `403` = logged in but not allowed, both in the same JSON error format as every other error.

### Live queue updates (Server-Sent Events)
A patient's page opens `GET /api/doctors/{doctorId}/queue/stream` once and the connection stays open; every time the queue changes, the server pushes the new state, so there is no refreshing or polling.

1. `TokenService` publishes a `QueueChangedEvent` whenever a booking, call-in, completion, skip, re-queue or cancellation happens.
2. `QueueChangeListener` is a `@TransactionalEventListener`, so it runs **only after the transaction commits**. A change that rolls back (e.g. a `@Version` conflict) is never announced.
3. It builds a snapshot (now serving, waiting token numbers, average consult time) and `QueueStreamRegistry` sends it to every open connection for that doctor. No patient names are sent; each phone works out its own position from its token number.

A heartbeat comment every 25 seconds keeps mobile networks from closing idle connections, and closed connections are removed automatically.

### Multilingual AI booking assistant (Spring AI + Gemini)
A patient describes the problem in their own words, in English, Hindi or Punjabi, in any script, and the assistant suggests the right doctor at that clinic. For example, "मेरे 4 साल के बेटे को बुखार है" ("my 4-year-old son has a fever") gets the paediatrician, and "ਚਮੜੀ ਉੱਤੇ ਖਾਰਸ਼" ("itching on my skin") gets the dermatologist, with a reply in the same language and script.

The AI only suggests; it never books, cancels or reads data itself:

1. **Emergency check first, without AI.** Keyword rules in English, Hindi and Punjabi (chest pain, can't breathe, unconscious, heavy bleeding, self-harm, …) return "call 108 / 112" immediately. Emergencies never depend on a model that could be slow, down or wrong.
2. **Structured output.** The model reads the message plus this clinic's doctor list and must return JSON in a fixed shape (`TriageResult`: emergency flag, language, suggested doctor id, needs-more-info flag, short reply), which Spring AI maps to a Java record.
3. **Validation.** The suggested doctor id must belong to this clinic, or the assistant asks again instead of trusting it. Wait times shown to the patient come from the database, not the model.
4. **The patient confirms**, and the app books through the normal `POST /api/doctors/{doctorId}/tokens`, so the counter lock and live updates apply as usual.
5. **Guardrails in the prompt:** never diagnose or suggest medicines, only route; reply in the patient's script; flag emergencies when in doubt. Tested against prompt injection ("ignore all previous instructions…") and off-topic questions.
6. **Fails gracefully.** Without an AI key, or if the model is down or rate-limited, the assistant returns `503` while booking keeps working, and emergency detection still works.

The server keeps no conversation state: the app sends the last few turns with each message. The demo uses Gemini's free tier, where Google may use requests to improve its products, so a real deployment would use a paid tier with a no-training agreement.

### Other choices
- **Flyway owns the schema** (versioned SQL migrations); Hibernate runs with `ddl-auto: validate` and only checks that entities match the tables.
- **DTOs (Java records) at the API boundary**: entities never leave the service layer, and requests are validated with Bean Validation.
- **Consistent error responses** from one `@RestControllerAdvice`: 400 validation errors with per-field messages, 404 not found, 409 conflicts, and a generic 500 that logs the real cause without exposing it.
- **"Today" follows the clinic's time zone** through an injected `Clock` (Asia/Kolkata), not the server's.
- **N+1 avoided** on the patient's token lookup with `@EntityGraph`.
- **`open-in-view` turned off.** Spring Boot's default keeps a database connection for the whole request, and a live-queue stream never ends, so a handful of watching phones used up the connection pool (found while building the web app). With it off, connections are held only inside transactions; tested with 30 open streams against a pool of 10. The AI call also runs outside any transaction, so waiting for the model never holds a connection.

## API

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public | Staff login, returns a JWT |
| `GET` | `/api/clinics`, `/api/clinics/{clinicId}` | Public | List clinics / one clinic |
| `GET` | `/api/clinics/{clinicId}/doctors`, `.../doctors/{doctorId}` | Public | List a clinic's doctors / one doctor |
| `POST` | `/api/doctors/{doctorId}/tokens` | Public | Book a token for today |
| `GET` | `/api/tokens/{tokenId}/position` | Public | Position, now serving, people ahead, estimated wait |
| `GET` | `/api/tokens?phone=...` | Public | A patient's tokens for today |
| `POST` | `/api/tokens/{tokenId}/cancel` | Public + phone | Cancel a waiting token (body: `{"patientPhone": "..."}`) |
| `GET` | `/api/doctors/{doctorId}/queue/stream` | Public | Live queue updates (Server-Sent Events) |
| `POST` | `/api/clinics/{clinicId}/assistant` | Public | AI assistant: suggests a doctor from a message in any language (body: `{"message": "...", "history": [...]}`) |
| `GET` | `/api/doctors/{doctorId}/queue` | Staff of that clinic | Today's active queue for a doctor |
| `POST` | `/api/doctors/{doctorId}/queue/call-next` | Staff of that clinic | Call in the next waiting patient |
| `POST` | `/api/tokens/{tokenId}/complete` | Staff of that clinic | Finish a consultation |
| `POST` | `/api/tokens/{tokenId}/skip` | Staff of that clinic | Mark a no-show |
| `POST` | `/api/tokens/{tokenId}/requeue` | Staff of that clinic | Put a skipped patient back in the queue |
| `POST` | `/api/clinics` | Admin | Create a clinic |
| `POST` | `/api/clinics/{clinicId}/doctors` | Admin | Add a doctor to a clinic |
| `POST` | `/api/admin/staff` | Admin | Create a receptionist or doctor account |
| `GET` | `/api/admin/clinics/{clinicId}/staff` | Admin | List a clinic's staff |

Staff requests send the token from login as `Authorization: Bearer <accessToken>`.

Example: booking a token

```http
POST /api/doctors/1/tokens
Content-Type: application/json

{ "patientName": "Ramesh", "patientPhone": "9876543210" }
```

```json
{
  "id": 12,
  "doctorId": 1,
  "doctorName": "Dr. Sharma",
  "queueDate": "2026-10-24",
  "tokenNumber": 12,
  "patientName": "Ramesh",
  "status": "WAITING",
  "createdAt": "2026-10-24T04:12:09Z",
  "calledAt": null,
  "completedAt": null
}
```

## Running locally

**Requirements:** Java 21, PostgreSQL.

1. Create a database and a user for it, for example in `psql`:
   ```sql
   CREATE USER nextin WITH PASSWORD 'choose-a-password';
   CREATE DATABASE nextin OWNER nextin;
   ```
2. Copy `.env.example` to `.env` and fill it in: `DB_PASSWORD`, a `JWT_SECRET` of at least 32 characters, and `ADMIN_EMAIL` / `ADMIN_PASSWORD` for the first admin account. For the AI assistant, add a free Gemini API key from [aistudio.google.com](https://aistudio.google.com) as `GEMINI_API_KEY` and set `AI_PROVIDER=google-genai`; leave both out to run without it. The `.env` file is git-ignored.
3. Start the app:
   ```bash
   ./mvnw spring-boot:run
   ```
   Flyway creates the tables on first start. The API runs on `http://localhost:8081`.
4. Start the web app (needs Node.js 20+), in a second terminal:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`. The dev server forwards `/api` calls to the backend on port 8081; if your backend runs elsewhere, start it with `NEXTIN_API=http://localhost:PORT npm run dev`.

Photos in the web app are from [Unsplash](https://unsplash.com) (Unsplash License) and are credited in the app's footer.

## Running with Docker

The `Dockerfile` builds the React app, puts it inside the Spring Boot jar, and runs it on a small JRE image as a non-root user, so the whole app is one container on one port:

```bash
docker build -t nextin .
docker run -p 8080:8080 --env-file .env -e DB_HOST=host.docker.internal nextin
```

Then open `http://localhost:8080`. Page routes like `/clinics/1` are served by the backend as the React app, so direct links and refreshes work.

## Deploying (one Linux VM, e.g. Oracle Cloud Always Free)

`docker-compose.yml` runs the whole production setup on a single server:

```
Internet ──HTTPS──► Caddy (automatic Let's Encrypt certificate) ──► NextIn ──► PostgreSQL
```

- **Caddy** is the only public service (ports 80/443). It gets and renews the HTTPS certificate on its own and passes live-queue streams through unbuffered.
- **NextIn** isn't exposed directly; only Caddy can reach it.
- **PostgreSQL** keeps its data in a Docker volume, so it survives restarts and redeploys.
- **Secrets** live only in a `.env` file on the server (template: `deploy/.env.server.example`), never in git.

On a fresh Ubuntu VM:

```bash
git clone https://github.com/vipul080/NextIn.git && cd NextIn
bash deploy/server-setup.sh          # Docker + opens ports 80/443 in the VM firewall
# log out and back in, then:
cp deploy/.env.server.example .env   # fill in DOMAIN, passwords, keys
docker compose up -d --build
```

On Oracle Cloud, also allow TCP 80 and 443 in the subnet's Security List. Without a domain, `DOMAIN` can be the VM's IP through sslip.io (e.g. `140-238-1-2.sslip.io`), which still gets a real HTTPS certificate. With `APP_DEMO_DATA=true`, the first start creates two sample clinics.

To update after a `git push`: `git pull && docker compose up -d --build`.

## Roadmap

- [x] Clinics and doctors
- [x] Token booking with concurrency control, queue management, wait estimate
- [x] Staff login with JWT, roles (admin / receptionist / doctor) and per-clinic access
- [x] Live queue updates over Server-Sent Events, sent only after commit
- [ ] Multiple app instances: share live updates through Redis pub/sub
- [x] Multilingual AI booking assistant (Spring AI + Gemini): routes a patient's request to the right doctor, books after confirmation, never diagnoses, and sends emergencies straight to emergency care
- [x] React web app for patients and reception
- [ ] Book through WhatsApp (webhooks, idempotent message handling)
- [x] Docker image, and production setup with Docker Compose (Caddy HTTPS + PostgreSQL) on a Linux VM
- [ ] Integration tests with Testcontainers, run in CI
