# Quality Catch

Production quality tracking app for the bakery lines: each record holds the date, shift, engineer, product, stage (Dough / After Baking / After Filling) and 12 weight readings in grams. Built to be fast for repeated entry on a phone.

## What it needs

- Node.js 20+ and npm
- A Supabase project (database + auth + edge functions)

## Run it locally

```bash
npm install
cp .env.example .env      # then fill in the two values
npm run dev
```

The app reads two build-time variables:

| Variable | Where to find it |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API → anon / publishable key |

## Database

`database-schema.sql` and `database-data.sql` (delivered alongside this project) create the full database and load the current data. Apply the schema first, then the data.

## Edge functions

Four functions live in `supabase/functions`. Deploy them with the Supabase CLI (`supabase functions deploy <name>`) and set these secrets on the project:

| Secret | Used by | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | analyze-deviations | AI deviation analysis. Any OpenAI-compatible provider works; also set `OPENAI_BASE_URL` and `OPENAI_MODEL` if you are not using OpenAI directly. |
| `RESEND_API_KEY` | notify-password-reset | Sends the reset notice email through Resend. |
| `RESEND_FROM` | notify-password-reset | From-address. Must be on a domain verified in your Resend account. |
| `NOTIFY_EMAIL` | notify-password-reset | Where reset notices go. Defaults to the developer address. |

`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are provided by Supabase automatically.

## Build

```bash
npm run build      # output in dist/
```

## Stack

Vite, React 18, TypeScript, Tailwind, shadcn/ui, Supabase.
