# KOLEVO

KOLEVO academic workspace application.

## AI provider configuration

AI requests are routed server-side. Students use the same KOLEVO AI interface; provider selection and fallback are automatic.

Configure these variables in Vercel Project Settings → Environment Variables:

- `GROQ_API_KEY` — recommended primary provider for normal chat and writing requests.
- `GEMINI_API_KEY` — fallback provider and preferred provider for research requests that use Google Search or URL context.
- `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` — optional additional fallback provider.

Optional model overrides:

- `GROQ_MODEL` (default: `openai/gpt-oss-20b`)
- `GEMINI_MODEL` (default: `gemini-3.5-flash-lite`)
- `CLOUDFLARE_AI_MODEL` (default: `@cf/google/gemma-4-26b-a4b-it`)

All keys must remain server-side. Do not add them to browser JavaScript or commit them to Git.

The gateway streams responses and switches providers only when a provider fails before sending answer text. Research requests prefer Gemini because the existing Google Search and URL-context features are Gemini-specific. Ordinary prompts do not automatically trigger web search.

Free provider quotas are finite. Multiple providers improve resilience but do not guarantee unlimited usage or 50 simultaneous successful generations. Vercel and Supabase free-plan limits also apply.

## SWEP additions in this update

- Practical Attendance Tracker: records attended/missed dates and calculates attendance percentage.
- Equipment and Tools Register: stores tool name, purpose, usage notes and safety precautions, with edit/delete support.
- These records are saved inside the existing SWEP workspace JSON data and sync through the existing `user_workspaces` endpoint. No SQL migration is required.
