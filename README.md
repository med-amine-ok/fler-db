# FlerDB

Contacts, sponsoring and logistics for the external relations department of the Vision & Innovation Club.

React 19, TypeScript, Vite, Tailwind CSS and Supabase (Postgres, Google sign-in).

## Setup

Needs Node.js 20.19 or later.

```bash
npm install
npm run dev
```

Create a `.env` file first (it is ignored by git):

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
```

Use the publishable key only. Never put the service role key in this app: everything in it is public.

| Command | Purpose |
|---|---|
| `npm run dev` | Local server |
| `npm run build` | Type check and production build |
| `npm run lint` | Lint |
| `npm test` | Database, access and API tests, in a temporary local Postgres with invented data |

## Access

Access is managed in the app, under **Access & Seasons** (admins only). No email is written in the code.

| Role | Can do |
|---|---|
| Member | Read their seasons. Add, edit and delete their own contacts |
| Secretary | The same, plus the Secretary page |
| Admin | Everything in their seasons, plus members, seasons and copies |

The database enforces these rules with Row Level Security. The interface only hides what a person cannot use.

## Seasons

Every event, contact and activity belongs to one season. A person sees only the seasons an admin gave them. A read-only season can be viewed but not changed. Copied contacts are separate records.

A person's score counts each of their contacts once, at its current method: call 6, email 3, LinkedIn 4, social media 4, outing 10.

## Database

| Table | Contents |
|---|---|
| `profiles` | Name and phone of people who signed in |
| `events`, `companies`, `logistics` | The work, per season |
| `activities` | One line per contact action |
| `seasons`, `members`, `member_seasons` | Seasons, allowed emails, and who sees what |
| `score_adjustments`, `access_log` | Points carried over from before, and access history |

`supabase/deploy/` holds the scripts for the live project: see [DEPLOY.md](DEPLOY.md). `supabase/migrations/` holds the older changes. The original tables were created in the dashboard, so the repo alone cannot rebuild the database from nothing.
