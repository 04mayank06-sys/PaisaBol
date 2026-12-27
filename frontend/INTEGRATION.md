# PaisaBol — Frontend ↔ Backend / AI-Engine Integration Notes

This document is the single source of truth for wiring the React frontend to the
Node/Python backend and, through it, to the existing AI engine in
`ai-engine/` (`process_user_voice(audio_path, transactions, monthly_budget)`).

---

## 1. How the frontend is organised

```
src/
  services/
    config.ts        ← env vars, endpoint table, supported audio mime types
    http.ts          ← fetch wrapper (auth header, timeout, error normalisation)
    api.ts           ← THE ONLY INTEGRATION SURFACE (live-first + demo fallback)
    mock/            ← demo-only data + stand-in for the Python AI engine
  hooks/
    useVoiceRecorder.ts   MediaRecorder + level meter + local transcript
    useAudioPlayer.ts     play / pause / replay / seek for AI speech
    useAppStore.tsx       auth, language, finance store, toasts
    useAssistant.ts       chat history, clarifications, confirm/discard
  components/
    assistant/            chat surface, voice recorder, intent UIs
    dashboard|transactions|budget|auth|layout|charts|ui
```

**Components never call `fetch` directly** — they import from `@/services/api`.
When the real contract changes, only `services/api.ts` + `services/config.ts`
should need edits.

---

## 2. Switching to the live backend

```bash
# .env (Vite)
VITE_API_BASE_URL=http://localhost:8000
# optional
VITE_API_TIMEOUT_MS=30000
```

Behaviour without the variable (current default): the app boots in **demo mode**
using `services/mock/*`. Nothing is faked in components — the demo layer is
isolated behind the same API functions.

`api.probeBackend()` runs once on boot and sets the badge in the top bar:

| State | Meaning |
|---|---|
| `live` | `VITE_API_BASE_URL` set and `/api/v1/health` answered |
| `demo` | no base URL, or the backend is unreachable / endpoint missing |
| `unknown` | probing |

Fallback rules in `withFallback()`: network error, `404`, `501`, `503` → fall
back to demo. `400/401/413/415/422/429/500` → surfaced to the user (real errors
must not be masked).

---

## 3. Endpoints the frontend already calls

| Purpose | Method & path | Notes |
|---|---|---|
| Health probe | `GET /api/v1/health` | 404 is tolerated (server still considered live) |
| Sign in | `POST /api/v1/auth/login` | `{ email, password }` → `{ access_token, user }` |
| Sign up | `POST /api/v1/auth/register` | `{ name, email, password }` |
| Current user | `GET /api/v1/auth/me` | Bearer token |
| Sign out | `POST /api/v1/auth/logout` | |
| **Voice request** | `POST /api/v1/assistant/voice` | multipart, see §4 |
| **Text request** | `POST /api/v1/assistant/text` | JSON, see §5 |
| **AI audio** | `GET /api/v1/assistant/audio/{id}` | streamed file |
| List transactions | `GET /api/v1/transactions?limit=&month=&type=&search=` | |
| Create transaction | `POST /api/v1/transactions` | |
| **Bulk create (AI confirm)** | `POST /api/v1/transactions/bulk` | `{ transactions: [...] }` |
| Delete transaction | `DELETE /api/v1/transactions/{id}` | |
| Dashboard aggregate | `GET /api/v1/dashboard/summary` | |
| Budget | `GET /api/v1/budget`, `PUT /api/v1/budget` | `{ monthly_budget }` |

Auth: `Authorization: Bearer <token>` from `localStorage["paisabol.auth_token"]`.

---

## 4. Voice upload — `POST /api/v1/assistant/voice`

`multipart/form-data`:

| Field | Value |
|---|---|
| `audio` | recording blob, filename `recording.<ext>` |
| `language` | `en` \| `hi` \| `hinglish` (UI selector) |
| `context_message_id` | present when replying to a clarification |
| `client_transcript` | local Web Speech transcript (fallback hint, optional) |
| `pending_draft` | JSON of the partial draft being clarified (optional) |

MediaRecorder produces, in order of browser support:
`audio/webm;codecs=opus` → `audio/webm` → `audio/mp4` → `audio/ogg;codecs=opus`
→ `audio/wav`. The list lives in `SUPPORTED_AUDIO_MIME` (`services/config.ts`);
**confirm which container the backend/AI engine accepts** and trim it there.

## 5. Text request — `POST /api/v1/assistant/text`

```json
{ "text": "…", "language": "hinglish", "context_message_id": "…", "pending_draft": { } }
```

## 6. Expected response envelope

Field names below mirror the Python AI engine (`snake_case`). The normaliser in
`api.ts` accepts the listed aliases, so small naming differences won't break the UI.

```jsonc
{
  "success": true,
  "intent": "expense_recording | financial_question | general_conversation | unclear",
  "transcription": "…",              // aliases: transcript, user_text
  "response": "…",                   // aliases: reply, message, answer
  "language": "hinglish",
  "transactions": [                  // extracted, NOT yet persisted
    { "amount": 500, "category": "Groceries", "description": "Sabzi",
      "type": "expense", "date": "2026-01-01", "confidence": 0.92 }
  ],
  "financial_data": {                // financial_question
    "period": "January 2026", "total_expense": 0, "total_income": 0,
    "monthly_budget": 0, "remaining_budget": 0, "budget_used_percent": 0,
    "transaction_count": 0, "category_breakdown": [ { "category": "…", "amount": 0, "count": 0, "percentage": 0 } ],
    "insights": [ "…" ]
  },
  "clarification": {                 // missing info
    "required": true, "question": "…", "missing_fields": ["amount"], "draft": { }
  },
  "audio_url": "/api/v1/assistant/audio/abc",   // or
  "audio_base64": "…", "audio_mime": "audio/mpeg",
  "message_id": "…", "latency_ms": 1200
}
```

Relative `audio_url` values are resolved against `window.location.origin`; if the
backend serves audio from another host, return an absolute URL.

---

## 7. Pending confirmations (backend owner)

- [ ] multipart field name for the recording (`audio`?) and max upload size
- [ ] accepted audio container/codec (webm-opus vs mp4 vs wav)
- [ ] does the backend prefer `client_transcript`/`pending_draft`, or ignore them?
- [ ] audio delivery: streamed file URL vs base64 in the JSON body
- [ ] bulk transaction endpoint path & whether it returns created rows with ids
- [ ] whether `dashboard/summary` is month-scoped or all-time (frontend prefers
      `month_*` when present, else `total_*`)
- [ ] auth token header format (currently `Bearer`)
- [ ] CORS origins for the deployed frontend

Until these are confirmed, the frontend stays in demo mode and **never invents
financial numbers** — all dashboard values come from `dashboard/summary` (or the
demo dataset).

---

## 8. Deliberate product rules encoded in the UI

1. AI-extracted transactions are shown as **drafts** with editable
   amount/category/description/type. "Confirm & save" is the only path that
   writes to the backend; the card switches to "saved" only on a `2xx`.
2. A failing confirmation keeps the draft on screen and shows a toast — nothing
   is ever displayed as saved without backend confirmation.
3. Clarification answers are re-sent with `context_message_id` + `pending_draft`
   so the AI engine can merge the draft.
4. Recording errors are specific (permission denied, no mic, mic busy, too short,
   insecure context, unsupported browser) with a recovery hint.
5. No Sarvam key ever reaches the browser; the frontend only talks to our backend.
