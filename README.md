# QuickDesk — AI-Assisted Internal Helpdesk

## What is it ?

QuickDesk is a small internal helpdesk tool where employees submit support tickets and a team of agents triages and resolves them, assisted (not replaced) by an LLM. On submission, an AI suggests a category and priority for triage. When an agent opens a ticket, the AI drafts a reply grounded in a small internal knowledge base via RAG, with citations to the source articles — the agent edits and sends it, or writes their own from scratch. Every AI suggestion an agent overrides is logged for auditability, and a metrics page surfaces ticket volume, resolution time, and how often agents disagree with the AI.

## Stack

- **Frontend**: Next.js (App Router), TypeScript, Tailwind
- **Backend**: NestJS, TypeScript
- **Database**: PostgreSQL via Prisma ORM
- **LLM**: Groq (`llama-3.3-70b-versatile`), free tier
- **RAG**: Custom pipeline using LangChain's `RecursiveCharacterTextSplitter` and `MemoryVectorStore`, with a hand-written local embeddings adapter (see Decisions below)
- **Real-time**: Server-Sent Events (SSE) via NestJS's built-in `@Sse()` support
- **Auth**: JWT, passwords hashed with bcrypt

## How to run it locally

**Prerequisites**: Node.js 20+, Docker (or a local Postgres install), a free Groq API key from [console.groq.com](https://console.groq.com).

**1. Clone and install:**
```bash
git clone https://github.com/shahid-anwar/quickdesk.git
cd quickdesk
cd backend && npm install
cd ../frontend && npm install
```

**2. Start Postgres:**
```bash
docker run --name quickdesk-db -e POSTGRES_PASSWORD=devpassword -e POSTGRES_DB=quickdesk -p 5432:5432 -d postgres
```

**3. Configure environment variables:**

`backend/.env` (copy from `backend/.env.example` and fill in real values):

**4. Run migrations and seed data:**
```bash
cd backend
npx prisma migrate dev
npx prisma db seed
```
The seed script creates one agent user (`agent@quickdesk.com` / `password123`), one employee user (`employee@quickdesk.com` / `password123`), and loads the 5 knowledge base articles.

**5. Start both apps:**
```bash
# terminal 1
cd backend && npm run start:dev

# terminal 2
cd frontend && npm run dev
```

Backend runs on `http://localhost:3000`, frontend on `http://localhost:3001` (Next.js auto-shifts off 3000 since the backend already occupies it).

**6. Log in** at `http://localhost:3001/login` with either seeded account.

## Architecture

┌─────────────────┐ ┌──────────────────────────────────┐
│ Next.js App │◀──SSE──│ NestJS Backend │
│ │ │ │
│ /login │──REST──▶│ AuthModule (JWT, bcrypt) │
│ / (employee) │ │ TicketsModule │
│ /agent │ │ RagModule (KB → chunks → vectors) │
│ /agent/[id] │ │ GroqModule (LLM calls) │
│ /agent/metrics │ │ EventsModule (SSE broadcast) │
└─────────────────┘ │ MetricsModule │
└───────────────┬────────────────────┘
│ Prisma ORM
▼
┌───────────────────┐
│ PostgreSQL │
│ User / Ticket / │
│ OverrideLog │
└───────────────────┘

RAG flow (on ticket creation / draft-reply request):
KB markdown files → chunked (500 chars, 50 overlap)
→ embedded locally (Xenova/all-MiniLM-L6-v2, in-process)
→ stored in an in-memory vector store (built once at boot)
→ similarity search (k=3) against ticket text
→ retrieved chunks + prompt → Groq → grounded draft reply + citations

## API Endpoints

| Method | Path | Purpose | Auth Required |
|---|---|---|---|
| POST | `/auth/register` | Create a user account | Public |
| POST | `/auth/login` | Log in, get JWT | Public |
| POST | `/tickets` | Submit a ticket (triggers AI category/priority suggestion) | Employee or Agent |
| GET | `/tickets/my` | List the current user's own tickets | Employee or Agent |
| GET | `/tickets` | List all tickets, with `status`/`category`/`priority`/`search` query filters | Agent only |
| GET | `/tickets/:id` | Get one ticket's full detail (ownership-checked for employees) | Employee (own tickets only) or Agent |
| PATCH | `/tickets/:id/category` | Override the ticket's category, logs to audit trail | Agent only |
| PATCH | `/tickets/:id/priority` | Override the ticket's priority, logs to audit trail | Agent only |
| GET | `/tickets/:id/draft-reply` | Get (or generate) the AI-drafted reply with citations; `?force=true` regenerates | Agent only |
| PATCH | `/tickets/:id/reply` | Send the final reply, resolves the ticket | Agent only |
| GET | `/metrics` | Ticket counts by status/category, median resolution time, override % | Agent only |
| GET | `/events/stream` | SSE stream of `ticket.created` / `ticket.resolved` events | Public (see Decisions, item e) |

## Decisions and Tradeoffs

**a) Why this frontend framework (React vs Next.js)?**
Next.js, mainly for the App Router's file-based routing (useful for the `/agent`, `/agent/[id]`, `/agent/metrics` structure without hand-wiring a router) and because `NEXT_PUBLIC_`-prefixed env vars gave a clean way to configure the API URL per environment. Since this is a fully client-rendered app behind auth (no SEO need, no server components doing real work), a plain Vite+React app would have worked about as well — Next.js's server-side capabilities are mostly unused here.

**b) How did you structure the RAG pipeline? Chunk size, embedding model, retriever, prompt?**
- **Chunking**: `RecursiveCharacterTextSplitter`, 500 characters with 50 character overlap. KB articles are short (100-300 words), so most become 1-3 chunks — enough granularity to retrieve a relevant portion of an article without losing surrounding context.
- **Embedding model**: `Xenova/all-MiniLM-L6-v2`, run locally in-process via `@xenova/transformers` (no external API call). Chose this specifically to avoid adding a second paid/rate-limited API dependency alongside Groq — for a fixed 5-10 article KB, embedding quality differences between local and cloud models are not the bottleneck.
- **Vector store**: LangChain's in-memory `MemoryVectorStore`, rebuilt once at application startup by re-embedding the KB.
- **Retriever**: plain cosine-similarity top-k (k=3), not MMR — at this KB size, maximizing relevance mattered more than result diversity.
- **Prompt**: retrieved chunks are numbered and labeled with their source article, then passed to Groq with an explicit instruction to answer only from that context and to say so plainly if the context doesn't contain enough information to answer confidently.

**c) How did you handle the case where the LLM returns a category that does not match your allowed list?**
Two layers. First, the suggestion prompt requests structured JSON output (Groq's `json_object` response format) with the exact allowed values listed. Second, and more importantly, the response is passed through a case-insensitive normalizer that matches it against the actual enum (`IT`/`HR`/`Finance`/`Admin`/`Other`) — anything that doesn't match, including a parse failure or an invented category, falls back to `Other` (and `Medium` priority) rather than ever reaching the database unvalidated. The same defense-in-depth pattern exists on the human side: the override endpoints use `class-validator`'s `@IsIn()` to reject an invalid category/priority from an agent with a 400, before it ever reaches the service layer.

**d) Where did you store the JWT on the client, and why?**
`localStorage`. This is the less secure option compared to an httpOnly cookie (vulnerable to XSS reading the token, vs. cookies being inaccessible to JS entirely), but implementing httpOnly cookies properly would require CSRF protection and cookie-parsing middleware — meaningful added complexity for a one-week internal-tool assessment. Given QuickDesk is scoped as an internal company tool sitting behind existing network boundaries, not a public-facing app, this felt like a reasonable, disclosed tradeoff rather than the objectively "best" choice for every context.

**e) How did you enforce role-based access on the backend? What stops an employee from hitting an agent-only endpoint by guessing the URL?**
Two globally-registered guards (`APP_GUARD` providers, applied to every route by default): `JwtAuthGuard` verifies the token first (routes opt out via an explicit `@Public()` decorator, so protection is the default rather than something to remember to add), then `RolesGuard` checks the authenticated user's role against whatever `@Roles(...)` a route declares. This was directly tested during development — an employee token against an agent-only route correctly returns 403, confirmed via manual curl tests before moving on to each new feature. Beyond role checks, ticket detail access also has a resource-ownership check inside the service layer itself: an employee with a perfectly valid token can still be blocked (403) from viewing another employee's ticket by ID, since `RolesGuard` alone only knows the user's role, not which specific resources they should be able to reach.

One disclosed exception: the SSE endpoint (`/events/stream`) is marked `@Public()` rather than requiring a Bearer token, because the browser's native `EventSource` API cannot set custom headers — a real spec limitation, not an oversight. It currently broadcasts ticket-preview events to any connected client, authenticated or not. A more complete implementation would pass a short-lived token as a query parameter and verify it manually inside the SSE controller.

**f) Why Socket.io / WebSockets / SSE for real-time? What is the failure mode if the socket disconnects mid-session?**
SSE. The app only needs one-directional server→client push (new ticket appearing, ticket flipping to Resolved) — nothing flows client→server over the real-time channel itself, since ticket creation and replies already go through normal REST calls. SSE is the simplest tool that fits: plain HTTP, no separate protocol upgrade, and the browser's native `EventSource` API reconnects automatically on a dropped connection with no reconnection logic needed on my end. The failure mode on disconnect is a brief gap where live events are missed until `EventSource` auto-reconnects (typically within seconds) — during that gap, a user simply doesn't see a live update until either the reconnect fires or they manually refresh; no data is lost since the underlying ticket state is always correct in Postgres, only the real-time notification of the change could be delayed.

**g) What is the worst failure mode in your system today, and what would you do to address it?**
Two candidates, both disclosed rather than hidden:
1. **SSE events are broadcast via an in-memory RxJS `Subject`**, which only works correctly with a single backend instance. If QuickDesk were ever deployed with multiple backend replicas behind a load balancer, a client connected to instance A would never see an event emitted from instance B — real-time updates would silently and unpredictably stop working for some users. The fix would be routing events through Redis pub/sub (or similar) so every instance broadcasts to every connected client regardless of which instance handled the originating request.
2. **RAG retrieval has no relevance threshold.** `similaritySearch` always returns its top-k closest chunks regardless of how genuinely relevant they are, so a completely out-of-scope ticket (tested with a parking-request ticket against a KB with no parking content) still retrieves *something*. Hallucination prevention currently relies entirely on the LLM's own judgment via the prompt instruction to say so when context doesn't answer the question — which worked correctly in testing, but isn't a structural guarantee. The more robust fix is checking `similaritySearchWithScore` and discarding chunks below a similarity cutoff before they ever reach the prompt.

**h) Where did AI tools help you most? Where did they hurt or mislead you?**
AI assistance was most valuable for scaffolding boilerplate I already understood conceptually (NestJS module/controller/service structure, Prisma schema syntax, DTO validation decorators) and for catching real bugs quickly during iteration — for example, diagnosing a `Cannot find module` error that turned out to be a Prisma custom-output-path mismatch between `src/` and the compiled `dist/` directory, and a `@langchain/community`/`@langchain/core` peer-dependency version conflict that required pinning specific versions and writing a custom embeddings adapter instead. It was least reliable, and required the most manual verification, around anything involving exact package version compatibility in a fast-moving ecosystem (the LangChain conflict above) — those needed real testing and, in one case, a live web search for current package compatibility rather than trusting a first suggestion outright. I made a point of running every endpoint through manual curl tests for both the success and failure paths (wrong role, wrong owner, invalid input) before moving to the next feature, specifically so I'd genuinely understand each piece rather than just have it compile.

## What I would do with more time

- Add a similarity-score threshold to RAG retrieval to structurally reject irrelevant chunks, rather than relying solely on prompt-level instruction
- Move SSE event broadcasting to Redis pub/sub so it works correctly across multiple backend instances
- Add query-token verification to the SSE endpoint instead of leaving it fully public
- Enforce on the backend that a resolved ticket's category/priority can no longer be overridden (currently only prevented in the UI)
- Persist AI citations retroactively for tickets generated before that column was added (currently `[]` for old rows)
- Write tests covering auth, the RAG endpoint, and role enforcement, per the stretch goals

## Known issues / limitations

- SSE real-time updates only function correctly with a single backend instance (see Decisions, item g)
- RAG retrieval has no relevance/similarity cutoff — see Decisions, item g
- The `/events/stream` endpoint does not verify identity at the connection layer
- "Regenerate" on the draft reply overwrites the previously stored draft; there's no history of earlier AI drafts if an agent regenerates multiple times
- Attachment handling is filename-only, per the assessment's own scope (no real file storage)
